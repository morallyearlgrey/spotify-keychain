import { failure, HttpError } from "@/lib/server/supabase";
import { deviceIdentity } from "@/lib/server/device";
import { storedPlaylist } from "@/lib/server/playlist";
import { getDisplayColors } from "@/lib/display-theme";
import { imageResponse, spotifyCodeJpeg } from "@/lib/server/spotify-code";

export async function GET(request: Request) {
  try {
    const device = await deviceIdentity(request);
    const settings = await storedPlaylist(device.user_id);
    const version = new URL(request.url).searchParams.get("v");
    if (version !== null && version !== String(settings.version))
      throw new HttpError(409, "Playlist changed. Refresh the display state.");
    const colors = getDisplayColors(settings, "playlist");
    return imageResponse(
      await spotifyCodeJpeg(settings.playlist_id, colors.primary, 232),
    );
  } catch (error) {
    return failure(error);
  }
}
