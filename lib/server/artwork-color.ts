import "server-only";
import sharp from "sharp";
import { CASSETTE_FALLBACK_COLOR, coverColor } from "../cassette";

const colors = new Map<string, Promise<string>>();

async function readColor(artwork: string): Promise<string> {
  const url = new URL(artwork);
  if (url.protocol !== "https:" || url.hostname !== "i.scdn.co" || url.port)
    return CASSETTE_FALLBACK_COLOR;
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(2500),
  });
  if (!response.ok || !response.body) return CASSETTE_FALLBACK_COLOR;
  const max = 5_000_000;
  if (Number(response.headers.get("content-length")) > max)
    return CASSETTE_FALLBACK_COLOR;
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
        return CASSETTE_FALLBACK_COLOR;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const pixels = await sharp(Buffer.concat(chunks), { limitInputPixels: 16_000_000 })
    .resize(32, 32, { fit: "inside" }).removeAlpha().png().toBuffer();
  const { dominant } = await sharp(pixels).stats();
  return coverColor(dominant.r, dominant.g, dominant.b);
}

export function artworkColor(artwork: string | null): Promise<string> {
  if (!artwork) return Promise.resolve(CASSETTE_FALLBACK_COLOR);
  const existing = colors.get(artwork);
  if (existing) return existing;
  if (colors.size >= 64) colors.delete(colors.keys().next().value!);
  const color = readColor(artwork).catch(() => CASSETTE_FALLBACK_COLOR).then((value) => {
    if (value === CASSETTE_FALLBACK_COLOR) colors.delete(artwork);
    return value;
  });
  colors.set(artwork, color);
  return color;
}
