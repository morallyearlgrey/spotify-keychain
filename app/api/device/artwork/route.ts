import sharp from "sharp";
import { admin, failure, json } from "@/lib/server/supabase";
import { deviceIdentity } from "@/lib/server/device";
import { getDisplayColors } from "@/lib/display-theme";
export async function GET(request: Request) {
  try {
    const d = await deviceIdentity(request);
    const { data: settings } = await admin().from("display_settings").select("display_colors,version")
      .eq("user_id", d.user_id).single();
    const requestedVersion = new URL(request.url).searchParams.get("v");
    if (requestedVersion && requestedVersion !== String(settings?.version))
      return json({ error: "Display settings changed. Refresh state." }, 409);
    const background = getDisplayColors(settings, "now_playing").primary;
    const { data } = await admin()
      .from("playback_snapshots")
      .select("payload")
      .eq("user_id", d.user_id)
      .maybeSingle();
    const p = data?.payload;
    if (
      !p?.artwork ||
      p.track_id !== new URL(request.url).searchParams.get("track_id")
    )
      return json({ error: "Artwork changed. Refresh state." }, 404);
    const url = new URL(p.artwork);
    if (url.protocol !== "https:" || url.hostname !== "i.scdn.co")
      return json({ error: "Artwork host is not supported." }, 400);
    const r = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) return json({ error: "Artwork unavailable." }, 502);
    const bytes = await r.arrayBuffer();
    if (bytes.byteLength > 5000000)
      return json({ error: "Artwork too large." }, 413);
    const image = await sharp(Buffer.from(bytes))
      .resize(184, 184, { fit: "contain", background })
      .jpeg({ quality: 80, progressive: false })
      .toBuffer();
    return new Response(new Uint8Array(image), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    return failure(e);
  }
}
