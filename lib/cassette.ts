export const CASSETTE_FALLBACK_COLOR = "#b8cfc0";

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
