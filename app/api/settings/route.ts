import {
  admin,
  authenticated,
  failure,
  json,
  sameOrigin,
} from "@/lib/server/supabase";
import { settingsSchema } from "@/lib/validation";
import { deviceQr } from "@/lib/server/qr";
import { resolvePlaylistMetadata } from "@/lib/server/playlist";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { user } = await authenticated();
    const parsed = settingsSchema.safeParse(await request.json());
    if (!parsed.success)
      return json(
        { error: parsed.error.issues[0]?.message || "Check the settings." },
        400,
      );
    const v = parsed.data;
    try {
      if (v.jam_url) deviceQr(v.jam_url);
    } catch {
      return json(
        {
          error:
            "This link is too long for the LCD. Copy Spotify's shorter invitation link.",
        },
        400,
      );
    }
    const db = admin();
    const { data: current, error: currentError } = await db.from("display_settings")
      .select("playlist_url,playlist_id,playlist_artwork_url")
      .eq("user_id", user.id).single();
    if (currentError || !current) throw currentError || new Error("Settings unavailable");
    let metadata = {};
    let warning: string | undefined;
    if (!v.playlist_url) {
      metadata = { playlist_id: "", playlist_artwork_url: null };
    } else if (v.playlist_url !== current.playlist_url || (v.mode === "playlist" && !current.playlist_id)) {
      const playlist = await resolvePlaylistMetadata(user.id, v.playlist_url, v.playlist_title);
      metadata = { playlist_id: playlist.id, playlist_artwork_url: playlist.artwork_url,
        playlist_title: v.playlist_title || playlist.title };
      warning = playlist.warning;
    }
    const { data, error } = await db
      .from("display_settings")
      .update({ ...v, ...metadata })
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error) throw error;
    return json({ settings: data, ...(warning ? { warning } : {}) });
  } catch (e) {
    return failure(e);
  }
}
