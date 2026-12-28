import { admin, failure, json } from "@/lib/server/supabase";
import { deviceIdentity } from "@/lib/server/device";
import { playback } from "@/lib/server/spotify";
import { deviceQr } from "@/lib/server/qr";
import { isPlaybackMode } from "@/lib/types";
import { getDisplayColors } from "@/lib/display-theme";
import {
  PLAYLIST_INVITE_QR_MODULE_LIMIT,
  playlistCodeMode,
  playlistDisplayTitle,
  playlistIdFromUrl,
} from "@/lib/playlist-assets";
export async function GET(request: Request) {
  try {
    const device = await deviceIdentity(request);
    const db = admin();
    const [{ data: settings }, { data: profile }, { data: connection }] =
      await Promise.all([
        db
          .from("display_settings")
          .select("version,mode,brightness,display_colors,playlist_url,playlist_id,playlist_title,playlist_code_mode,playlist_invite_url,playlist_artwork_url,playlist_has_custom_cover,jam_url")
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
    const colors = getDisplayColors(settings, settings.mode);
    const playlistActive = settings.mode === "playlist" && Boolean(settings.playlist_url);
    const id = settings.playlist_id || playlistIdFromUrl(settings.playlist_url);
    const hasPlaylistCover = Boolean(
      settings.playlist_has_custom_cover || settings.playlist_artwork_url || !settings.playlist_id,
    );
    let codeMode = playlistCodeMode(settings.playlist_code_mode, settings.playlist_invite_url);
    let qr = null;
    try {
      if (settings.mode === "jam" && settings.jam_url) {
        qr = deviceQr(settings.jam_url);
      } else if (playlistActive && codeMode === "collaborate") {
        qr = deviceQr(settings.playlist_invite_url, PLAYLIST_INVITE_QR_MODULE_LIMIT);
      } else if (playlistActive && id) {
        // Very old sketches use QR codes for public playlist sharing.
        qr = deviceQr("https://open.spotify.com/playlist/" + id);
      }
    } catch {
      // Saved legacy invitations may be too large. The playlist Code still works.
      if (playlistActive) codeMode = "share";
    }
    const spotifyName = profile?.spotify_name?.trim();
    return json({
      version: settings.version,
      mode: settings.mode,
      brightness: settings.brightness,
      playlist_code_mode: playlistActive ? codeMode : undefined,
      connected: !!connection,
      primary_color: colors.primary,
      secondary_color: colors.secondary,
      stale,
      title:
        settings.mode === "playlist"
          ? playlistDisplayTitle(settings.playlist_title, codeMode)
          : settings.mode === "jam"
            ? "join " + (spotifyName ? spotifyName + "'s" : "your") + " jam!"
            : settings.mode === "cassette"
              ? "Cassette mix"
              : "Now playing on Spotify",
      qr,
      playback: current,
      message,
      playlist_artwork_path: playlistActive && hasPlaylistCover
        ? "/api/device/playlist-artwork?v=" + settings.version
        : null,
      spotify_code_path: playlistActive && codeMode === "share"
        ? "/api/device/playlist-code?v=" + settings.version
        : null,
      artwork_path: current?.artwork
        ? "/api/device/artwork?track_id=" + encodeURIComponent(current.track_id) + "&v=" + settings.version
        : null,
    });
  } catch (e) {
    return failure(e);
  }
}
