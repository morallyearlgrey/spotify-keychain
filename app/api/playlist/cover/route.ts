import { admin, authenticated, failure, HttpError } from "@/lib/server/supabase";
import { imageResponse } from "@/lib/server/spotify-code";

export async function GET(request: Request) {
  try {
    const { user } = await authenticated();
    const { data, error } = await admin()
      .from("display_settings")
      .select("version,playlist_cover_jpeg")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw error;
    const version = new URL(request.url).searchParams.get("v");
    if (!data?.playlist_cover_jpeg)
      throw new HttpError(404, "No custom playlist cover is saved.");
    if (version !== null && version !== String(data.version))
      throw new HttpError(409, "The playlist settings changed. Refresh the preview.");
    return imageResponse(Buffer.from(data.playlist_cover_jpeg, "base64"));
  } catch (error) {
    return failure(error);
  }
}
