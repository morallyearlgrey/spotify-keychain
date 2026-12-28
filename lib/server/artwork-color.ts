import "server-only";
import sharp from "sharp";
import { paletteFromCover, type CassettePalette } from "../cassette";
import { spotifyArtworkUrl } from "../playlist-assets";

const palettes = new Map<string, Promise<CassettePalette | null>>();

async function readPalette(artwork: string): Promise<CassettePalette | null> {
  const url = spotifyArtworkUrl(artwork);
  if (!url) return null;
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(2500),
  });
  if (!response.ok || !response.body) return null;
  const max = 5_000_000;
  if (Number(response.headers.get("content-length")) > max)
    return null;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > max) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const pixels = await sharp(Buffer.concat(chunks), { limitInputPixels: 16_000_000 })
    .resize(32, 32, { fit: "inside" })
    .toColourspace("srgb")
    .removeAlpha()
    .raw()
    .toBuffer();
  return paletteFromCover(pixels);
}

export function artworkPalette(artwork: string): Promise<CassettePalette | null> {
  const existing = palettes.get(artwork);
  if (existing) return existing;
  if (palettes.size >= 64) palettes.delete(palettes.keys().next().value!);
  const palette = readPalette(artwork).catch(() => null);
  palettes.set(artwork, palette);
  // Briefly cache failures so an unavailable image doesn't get retried every poll.
  void palette.then((value) => {
    if (value) return;
    setTimeout(() => {
      if (palettes.get(artwork) === palette) palettes.delete(artwork);
    }, 60_000).unref();
  });
  return palette;
}
