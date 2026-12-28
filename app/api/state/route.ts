import {
  admin,
  authenticated,
  failure,
  HttpError,
  json,
} from "@/lib/server/supabase";
import { DISPLAY_SETTINGS_FIELDS } from "@/lib/server/playlist";
import { DEFAULT_SETTINGS } from "@/lib/types";
export async function GET() {
  try {
    const { user } = await authenticated();
    const db = admin();
    const [profile, settings, device, token, snapshot] = await Promise.all([
      db.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      db
        .from("display_settings")
        .select(DISPLAY_SETTINGS_FIELDS)
        .eq("user_id", user.id)
        .maybeSingle(),
      db
        .from("keychain_state")
        .select("last_seen,applied_version")
        .eq("user_id", user.id)
        .maybeSingle(),
      db
        .from("spotify_connections")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle(),
      db
        .from("playback_snapshots")
        .select("payload")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);
    if ([profile, settings, device, token, snapshot].some((r) => r.error))
      throw new HttpError(
        503,
        "Database setup is incomplete. Apply the project migration first.",
      );
    return json({
      profile: profile.data,
      settings: settings.data || DEFAULT_SETTINGS,
      playback: snapshot.data?.payload || null,
      connected: !!token.data,
      device: device.data
        ? {
            ...device.data,
            has_credential: true,
            desired_version: settings.data?.version || 0,
          }
        : null,
    });
  } catch (e) {
    if (e instanceof HttpError && e.status === 401)
      return json({
        profile: null,
        settings: DEFAULT_SETTINGS,
        playback: null,
        device: null,
        connected: false,
      });
    return failure(e);
  }
}
