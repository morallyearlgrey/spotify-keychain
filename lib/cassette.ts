export const CASSETTE_FALLBACK_COLOR = "#b8cfc0";
export const CASSETTE_FALLBACK_STRIPES = ["#dfa05d", "#ac5045", "#658761"] as const;

export type CassettePalette = {
  background_color: string;
  cassette_stripes: [string, string, string];
};

type Rgb = [number, number, number];

function hexColor(rgb: Rgb): string {
  return "#" + rgb.map((channel) =>
    Math.round(channel).toString(16).padStart(2, "0"),
  ).join("");
}

// Count nearby colors together so fine texture and JPEG noise do not dominate.
export function paletteFromCover(pixels: Uint8Array): CassettePalette | null {
  const groups = new Map<number, { sum: Rgb; count: number }>();
  for (let i = 0; i + 2 < pixels.length; i += 3) {
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const group = groups.get(key) ?? { sum: [0, 0, 0], count: 0 };
    group.sum[0] += r;
    group.sum[1] += g;
    group.sum[2] += b;
    group.count++;
    groups.set(key, group);
  }
  const swatches = [...groups.values()].map(({ sum, count }) => ({
    rgb: sum.map((channel) => channel / count) as Rgb,
    count,
  })).sort((a, b) => b.count - a.count);
  const main = swatches[0];
  if (!main) return null;

  const stripes: Rgb[] = [];
  const minimum = Math.max(2, pixels.length / 3 * 0.025);
  const accentOrder = swatches.filter(({ count }) => count >= minimum)
    .sort((a, b) => {
      const score = ({ rgb, count }: typeof a) =>
        Math.sqrt(count) * (1 + (Math.max(...rgb) - Math.min(...rgb)) / 128);
      return score(b) - score(a);
    });
  for (const { rgb } of accentOrder) {
    if (stripes.every((other) => Math.hypot(
      rgb[0] - other[0], rgb[1] - other[1], rgb[2] - other[2],
    ) >= 73)) stripes.push(rgb);
    if (stripes.length === 3) break;
  }

  // A monochrome cover gets three tones of the same color.
  const lead = stripes[0] ?? main.rgb;
  const dark = lead.map((channel) => 14 + channel * 0.24) as Rgb;
  const mid = lead.map((channel) => 58 + channel * 0.55) as Rgb;
  const light = lead.map((channel) => 177 + channel * 0.3) as Rgb;
  if (stripes.length < 2) return {
    background_color: coverColor(...main.rgb),
    cassette_stripes: [hexColor(light), hexColor(mid), hexColor(dark)],
  };
  const [first, second, third] = stripes;
  const average = (first[0] + first[1] + first[2] + second[0] + second[1] + second[2]) / 6;
  return {
    background_color: coverColor(...main.rgb),
    cassette_stripes: [hexColor(first), hexColor(second), hexColor(third ?? (average > 128 ? dark : light))],
  };
}

export function cassetteBackground(value: unknown): string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
    ? value.toLowerCase()
    : CASSETTE_FALLBACK_COLOR;
}

// A small cream blend keeps the cover's hue while softening the LCD backdrop.
export function coverColor(r: number, g: number, b: number): string {
  const paper = [246, 239, 220];
  return "#" + [r, g, b].map((v, i) =>
    Math.round(Math.max(0, Math.min(255, v)) * 0.78 + paper[i] * 0.22)
      .toString(16).padStart(2, "0"),
  ).join("");
}

export function cassetteInk(background: string): string {
  const color = cassetteBackground(background);
  const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 145
    ? "#26352f" : "#f7f2e6";
}

export function cassetteLabel(title: string, artist: string): string {
  const name = title.trim(), by = artist.trim();
  return name ? (by ? `${name} by ${by}` : name) : "Open Spotify and play a song";
}

// The same glyph advances as the embedded PocketHand font on the LCD.
// Kalam Regular, copyright Indian Type Foundry, SIL OFL 1.1.
// See public/fonts/Kalam-OFL.txt.
const ADVANCES: number[] = [6, 6, 5, 11, 9, 14, 11, 2, 8, 8, 6, 10, 4, 7, 4, 6, 8, 5, 9, 9, 9, 9, 9, 7, 10, 8, 4, 5, 9, 10, 9, 8, 15, 10, 10, 10, 10, 9, 8, 10, 11, 5, 7, 9, 9, 13, 11, 10, 9, 10, 9, 9, 9, 10, 9, 13, 10, 9, 10, 7, 10, 7, 7, 10, 3, 8, 8, 7, 8, 7, 6, 8, 9, 4, 4, 8, 4, 13, 9, 7, 8, 8, 5, 7, 6, 8, 7, 11, 7, 8, 7, 7, 6, 9, 10];

export function labelLines(value: string, width = 176): string[] {
  const text = Array.from(value.replace(/\s+/g, " ").trim())
    .map((c) => c >= " " && c <= "~" ? c : "?").join("").slice(0, 384);
  const lines: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = start, pixels = 0, space = -1;
    while (end < text.length) {
      const advance = ADVANCES[text.charCodeAt(end) - 32] ?? 8;
      if (pixels + advance > width && end > start) break;
      pixels += advance;
      if (text[end] === " ") space = end;
      end++;
    }
    if (end < text.length && space > start) end = space;
    lines.push(text.slice(start, end).trim());
    start = end;
    while (text[start] === " ") start++;
  }
  return lines.length ? lines : [""];
}
