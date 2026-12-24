import {
  authenticated,
  failure,
  HttpError,
  json,
  sameOrigin,
} from "@/lib/server/supabase";
import {
  playlistMetadataById,
  resolvePlaylistMetadata,
} from "@/lib/server/playlist";

export async function GET(request: Request) {
  try {
    const { user } = await authenticated();
    const id = new URL(request.url).searchParams.get("id") || "";
    return json(await playlistMetadataById(user.id, id));
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { user } = await authenticated();
    let body;
    try {
      body = await request.json();
    } catch {
      throw new HttpError(400, "Provide a Spotify playlist invitation link.");
    }
    if (
      typeof body?.url !== "string" ||
      body.url.length > 1000 ||
      !body.url.trim()
    )
      throw new HttpError(400, "Provide a Spotify playlist invitation link.");
    if (
      body.title !== undefined &&
      (typeof body.title !== "string" || body.title.length > 100)
    )
      throw new HttpError(
        400,
        "Use a playlist name of 100 characters or fewer.",
      );
    return json(
      await resolvePlaylistMetadata(user.id, body.url.trim(), body.title || ""),
    );
  } catch (error) {
    return failure(error);
  }
}
