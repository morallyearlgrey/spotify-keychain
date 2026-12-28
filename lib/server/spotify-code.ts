import "server-only";
import sharp from "sharp";
import { HttpError } from "./supabase";
import { codeBackground, playlistCodeUrl } from "../playlist-assets";

// Both previews and the physical LCD use the same image, including quiet zones.
const CODE_WIDTH = 232;
const cache = new Map<string, { expires: number; image: Promise<Buffer> }>();
export { codeBackground, codeBarColor } from "../playlist-assets";

export function spotifyCodeUrl(id: string, background: string): string {
  const url = playlistCodeUrl(id, background);
  if (!url) throw new HttpError(400, "This playlist ID is not valid.");
  return url;
}

async function fetchCode(
  id: string,
  background: string,
): Promise<Buffer> {
  const response = await fetch(spotifyCodeUrl(id, background), {
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok)
    throw new HttpError(
      502,
      "Spotify's code image is unavailable. Please try again shortly.",
    );
  if (!(response.headers.get("content-type") || "").startsWith("image/"))
    throw new HttpError(502, "Spotify did not return a code image.");
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.byteLength > 2000000)
    throw new HttpError(502, "The Spotify Code image is too large.");
  const metadata = await sharp(bytes, { limitInputPixels: 2000000 }).metadata();
  if (
    !metadata.width ||
    !metadata.height ||
    Math.abs(metadata.width / metadata.height - 4) > 0.02
  )
    throw new HttpError(502, "Spotify returned an unexpected code shape.");
  // Do not crop, trim, draw substitute bars, remove the logo, or recolor the
  // fetched image. The official generator supplies the requested background.
  return sharp(bytes, { limitInputPixels: 2000000 })
    .resize(CODE_WIDTH, CODE_WIDTH / 4, {
      fit: "contain",
      background: codeBackground(background),
      kernel: "nearest",
    })
    .jpeg({ quality: 95, chromaSubsampling: "4:4:4", progressive: false })
    .toBuffer();
}

export async function spotifyCodeJpeg(
  id: string,
  background: string,
): Promise<Buffer> {
  const color = codeBackground(background);
  const key = id + ":" + color;
  const existing = cache.get(key);
  if (existing && existing.expires > Date.now()) return existing.image;
  const image = fetchCode(id, color);
  cache.set(key, { expires: Date.now() + 300000, image });
  if (cache.size > 32) cache.delete(cache.keys().next().value!);
  try {
    return await image;
  } catch (error) {
    if (cache.get(key)?.image === image) cache.delete(key);
    throw error;
  }
}

export function imageResponse(bytes: Buffer) {
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store",
    },
  });
}
