import { authenticated, failure, HttpError, json } from "@/lib/server/supabase";
import { playlistLibrary, PLAYLIST_LIBRARY_MAX_OFFSET } from "@/lib/server/playlist";

export async function GET(request: Request) {
  try {
    const { user } = await authenticated();
    const param = new URL(request.url).searchParams.get("offset") ?? "0";
    if (!/^\d{1,6}$/.test(param)) {
      throw new HttpError(400, "Invalid playlist page.");
    }
    return json(await playlistLibrary(user.id, Math.min(Number(param), PLAYLIST_LIBRARY_MAX_OFFSET)));
  } catch (error) {
    return failure(error);
  }
}
