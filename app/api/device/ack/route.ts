import { admin, failure, json } from "@/lib/server/supabase";
import { deviceIdentity } from "@/lib/server/device";
export async function POST(request: Request) {
  try {
    const d = await deviceIdentity(request);
    const body = await request.json();
    if (!Number.isSafeInteger(body.version) || body.version < 0)
      return json({ error: "Invalid version." }, 400);
    const db = admin();
    const { data: s } = await db
      .from("display_settings")
      .select("version")
      .eq("user_id", d.user_id)
      .single();
    if (!s || body.version > s.version || body.version < d.applied_version)
      return json({ error: "Version outside expected range." }, 409);
    const { error } = await db
      .from("keychain_state")
      .update({
        applied_version: body.version,
        last_seen: new Date().toISOString(),
        firmware_version: String(body.firmware || "").slice(0, 32),
      })
      .eq("id", d.id);
    if (error) throw error;
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
