import sharp from "sharp";
import { admin, failure, HttpError } from "@/lib/server/supabase";
import { deviceIdentity } from "@/lib/server/device";
import {
  playlistMetadataById,
  spotifyArtworkUrl,
  storedPlaylist,
} from "@/lib/server/playlist";
import { getDisplayColors } from "@/lib/display-theme";
import { imageResponse } from "@/lib/server/spotify-code";

async function download(value: string) {
  const url = spotifyArtworkUrl(value);
  if (!url) return null;
  let response: Response;
  try {
    response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    // A stale cover URL can fail before returning an HTTP response. Permit the
    // caller's single metadata refresh in that case too.
    return null;
  }
  if (!response.ok) return null;
  if (!(response.headers.get("content-type") || "").startsWith("image/"))
    return null;
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.byteLength > 5000000)
    throw new HttpError(413, "This playlist cover is too large.");
  return bytes;
}

export async function GET(request: Request) {
  try {
    const device = await deviceIdentity(request);
    const settings = await storedPlaylist(device.user_id, { includeCustomCover: true });
    const version = new URL(request.url).searchParams.get("v");
    if (version !== null && version !== String(settings.version))
      throw new HttpError(409, "Playlist changed. Refresh the display state.");
    if (settings.playlist_cover_jpeg)
      return imageResponse(Buffer.from(settings.playlist_cover_jpeg, "base64"));
    let bytes = settings.playlist_artwork_url
      ? await download(settings.playlist_artwork_url)
      : null;
    // Spotify cover URLs can expire. Refresh only after a missing/failed image,
    // and do not let this old request overwrite a newly selected playlist.
    if (!bytes) {
      if (settings.metadata_checked)
        throw new HttpError(
          404,
          "Spotify has no available cover for this playlist. Its Code is still available.",
        );
      const metadata = await playlistMetadataById(
        device.user_id,
        settings.playlist_id,
        settings.playlist_title,
      );
      if (!metadata.artwork_url)
        throw new HttpError(
          404,
          "Spotify has no available cover for this playlist.",
        );
      bytes = await download(metadata.artwork_url);
      if (!bytes)
        throw new HttpError(502, "The playlist cover is unavailable.");
      const { data, error } = await admin()
        .from("display_settings")
        .update({ playlist_artwork_url: metadata.artwork_url })
        .eq("user_id", device.user_id)
        .eq("playlist_id", settings.playlist_id)
        .select("user_id")
        .maybeSingle();
      if (error || !data)
        throw new HttpError(
          409,
          "Playlist changed. Refresh the display state.",
        );
    }
    const image = await sharp(bytes, { limitInputPixels: 16000000 })
      .autoOrient()
      .resize(184, 184, {
        fit: "contain",
        background: getDisplayColors(settings, "playlist").primary,
      })
      .jpeg({ quality: 85, progressive: false })
      .toBuffer();
    return imageResponse(image);
  } catch (error) {
    return failure(error);
  }
}
