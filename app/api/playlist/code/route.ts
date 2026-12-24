import { authenticated, failure, HttpError } from "@/lib/server/supabase";
import { imageResponse, spotifyCodeJpeg } from "@/lib/server/spotify-code";

export async function GET(request: Request) {
  try {
    await authenticated();
    const query = new URL(request.url).searchParams;
    const id = query.get("id") || "";
    const background = query.get("background") || "#101714";
    if (!/^#?[0-9a-f]{6}$/i.test(background))
      throw new HttpError(400, "Choose a six-digit hex background color.");
    return imageResponse(await spotifyCodeJpeg(id, background));
  } catch (error) {
    return failure(error);
  }
}
