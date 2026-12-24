import { admin, failure, json } from "@/lib/server/supabase";
import { deviceIdentity } from "@/lib/server/device";
import { playback } from "@/lib/server/spotify";
import { deviceQr } from "@/lib/server/qr";
import { isPlaybackMode } from "@/lib/types";
import { getDisplayColors } from "@/lib/display-theme";
export async function GET(request: Request) {
  try {
    const device = await deviceIdentity(request);
    const db = admin();
    const [{ data: settings }, { data: profile }, { data: connection }] =
      await Promise.all([
        db
          .from("display_settings")
          .select("*")
          .eq("user_id", device.user_id)
          .single(),
        db
          .from("profiles")
          .select("spotify_name")
          .eq("id", device.user_id)
          .single(),
        db
          .from("spotify_connections")
          .select("user_id")
          .eq("user_id", device.user_id)
          .maybeSingle(),
      ]);
    if (!settings) return json({ error: "Device settings unavailable." }, 503);
    await db
      .from("keychain_state")
      .update({ last_seen: new Date().toISOString() })
      .eq("id", device.id);
    let current = null,
      message = "";
    let stale = false;
    if (isPlaybackMode(settings.mode) && connection) {
      try {
        current = await playback(device.user_id);
      } catch {
        message = "Spotify updates paused";
        const { data: cached } = await db.from("playback_snapshots").select("payload")
          .eq("user_id", device.user_id).maybeSingle();
        current = cached?.payload ?? null;
        stale = true;
      }
    }
    const link =
      settings.mode === "playlist"
        ? settings.playlist_url
        : settings.mode === "jam"
          ? settings.jam_url
          : "";
    const colors = getDisplayColors(settings, settings.mode);
    let qr = null;
    // Keep the old QR field for older firmware. The new playlist renderer uses
    // the genuine Spotify Code image; long collaboration tokens stay intact.
    try { qr = link ? deviceQr(link) : null; } catch { /* A Spotify Code needs only the playlist URI. */ }
    const spotifyName = profile?.spotify_name?.trim();
    return json({
      version: settings.version,
      mode: settings.mode,
      brightness: settings.brightness,
      connected: !!connection,
      primary_color: colors.primary,
      secondary_color: colors.secondary,
      stale,
      title:
        settings.mode === "playlist"
          ? "add songs to " + (settings.playlist_title || "this playlist") + "!"
          : settings.mode === "jam"
            ? "join " + (spotifyName ? spotifyName + "'s" : "your") + " jam!"
            : settings.mode === "cassette"
              ? "Cassette mix"
              : "Now playing on Spotify",
      qr,
      playback: current,
      message,
      playlist_artwork_path: settings.mode === "playlist" && link ? "/api/device/playlist-artwork?v=" + settings.version : null,
      spotify_code_path: settings.mode === "playlist" && link ? "/api/device/playlist-code?v=" + settings.version : null,
      artwork_path: current?.artwork
        ? "/api/device/artwork?track_id=" + encodeURIComponent(current.track_id) + "&v=" + settings.version
        : null,
    });
  } catch (e) {
    return failure(e);
  }
}
