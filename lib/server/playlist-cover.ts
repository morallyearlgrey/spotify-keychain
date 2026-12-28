import "server-only";
import sharp from "sharp";
import { HttpError } from "./supabase";

const COVER_PIXELS = 184;
const MAX_COVER_DATA_LENGTH = 250_000;

/** Use only for user uploads. Covers supplied by Spotify keep their source framing. */
export async function normalizeCustomPlaylistCover(dataUrl: string): Promise<string> {
  if (dataUrl.length > MAX_COVER_DATA_LENGTH)
    throw new HttpError(413, "The uploaded cover is too large.");

  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) throw new HttpError(400, "Choose a valid cover image.");

  try {
    const image = sharp(Buffer.from(match[1], "base64"), { limitInputPixels: 16_000_000 });
    if ((await image.metadata()).format !== "jpeg")
      throw new Error("Unexpected image format.");
    const cover = await image
      .autoOrient()
      .resize(COVER_PIXELS, COVER_PIXELS, { fit: "cover", position: "centre" })
      .jpeg({ quality: 88, progressive: false })
      .toBuffer();
    return cover.toString("base64");
  } catch {
    throw new HttpError(400, "The cover could not be read. Try another image.");
  }
}
