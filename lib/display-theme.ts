import type { Mode, Settings } from "./types";

export const COLOR_MODES = ["now_playing", "playlist", "jam"] as const;
export type ColorMode = (typeof COLOR_MODES)[number];
export type DisplayColors = { primary: string; secondary: string };
export type DisplayColorMap = Record<ColorMode, DisplayColors>;
export const DEFAULT_DISPLAY_COLORS: DisplayColorMap = {
  now_playing: { primary: "#101714", secondary: "#1ed760" },
  playlist: { primary: "#101714", secondary: "#1ed760" },
  jam: { primary: "#101714", secondary: "#1ed760" },
};
export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export function getDisplayColors(
  settings: Pick<Settings, "display_colors"> | null | undefined,
  mode: Mode,
): DisplayColors {
  const key: ColorMode = mode === "playlist" || mode === "jam" ? mode : "now_playing";
  const value = settings?.display_colors?.[key];
  const fallback = DEFAULT_DISPLAY_COLORS[key];
  return {
    primary: value && HEX_COLOR.test(value.primary) ? value.primary.toLowerCase() : fallback.primary,
    secondary: value && HEX_COLOR.test(value.secondary) ? value.secondary.toLowerCase() : fallback.secondary,
  };
}

/** Choose readable text and official black/white Spotify Code bars. */
export function contrastInk(background: string): "#ffffff" | "#111111" {
  const hex = HEX_COLOR.test(background) ? background.slice(1) : "101714";
  const channels = [0, 2, 4].map((offset) => {
    const c = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722 > 0.179
    ? "#111111" : "#ffffff";
}
