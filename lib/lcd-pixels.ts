import { displayedProgress } from "./validation";
import type { Playback } from "./types";

// The LCD stores 5 bits of red, 6 of green and 5 of blue.
export function rgb565(hex: string): number {
  const rgb = parseInt(hex.slice(1), 16);
  return ((rgb >> 8) & 0xf800) | ((rgb >> 5) & 0x7e0) | ((rgb >> 3) & 0x1f);
}

export function lcdColor(color: number): string {
  return (
    "#" +
    channels565(color)
      .map((value, index) =>
        Math.round((value * 255) / (index === 1 ? 63 : 31))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

function channels565(color: number) {
  return [(color >> 11) & 31, (color >> 5) & 63, color & 31];
}

export function mix565(from: number, to: number, percent: number): number {
  const target = channels565(to);
  const [r, g, b] = channels565(from).map((value, i) =>
    Math.floor((value * (100 - percent) + target[i] * percent) / 100),
  );
  return (r << 11) | (g << 5) | b;
}

export function lcdLuminance(color: number): number {
  const [r, g, b] = channels565(color).map((value, i) => {
    const c = value / (i === 1 ? 63 : 31);
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

export function lcdPalette(primary: string, secondary: string) {
  const background = rgb565(primary);
  const luminance = lcdLuminance(background);
  const ink = luminance > 0.179 ? 0 : 0xffff;
  const softInk = rgb565(ink === 0xffff ? "#d2d6d2" : "#303430");
  const softLuminance = lcdLuminance(softInk);
  const contrast =
    (Math.max(luminance, softLuminance) + 0.05) /
    (Math.min(luminance, softLuminance) + 0.05);
  return {
    bg: lcdColor(background),
    accent: lcdColor(rgb565(secondary)),
    fg: lcdColor(ink),
    muted: lcdColor(contrast >= 4.5 ? softInk : ink),
  };
}

export type LcdPalette = ReturnType<typeof lcdPalette>;

export function lcdAscii(value: string): string {
  return Array.from(value, (character) =>
    (character.codePointAt(0) ?? 0) < 128 ? character : "?",
  ).join("");
}

export function lcdTruncate(value: string, columns: number): string {
  const ascii = lcdAscii(value);
  return ascii.length <= columns ? ascii : ascii.slice(0, columns - 1) + ".";
}

// Fixed 6×8 glyph cells and the same word-boundary rule as wrappedTitle().
export function lcdTitle(value: string, preferred: 1 | 2) {
  let rest = lcdAscii(value).replace(/[\n\r]/g, " ").trim();
  const size = preferred === 2 && rest.length <= 36 ? 2 : 1;
  const columns = 36 / size;
  const maxRows = size === 2 ? 2 : 3;
  const rows: string[] = [];
  while (rest && rows.length < maxRows) {
    let split = Math.min(rest.length, columns);
    if (split < rest.length) {
      const space = rest.lastIndexOf(" ", split);
      if (space > columns / 2) split = space;
    }
    const row = rest.slice(0, split);
    rest = rest.slice(split).trim();
    rows.push(rows.length === maxRows - 1 && rest ? row.slice(0, columns - 1) + "." : row);
  }
  return { rows, size };
}

export function lcdProgress(playback: Playback, now: number): number {
  // Device extrapolation is capped at 45 seconds after the latest snapshot.
  const time = now || playback.fetched_at;
  return displayedProgress(playback, Math.min(time, playback.fetched_at + 45000));
}
