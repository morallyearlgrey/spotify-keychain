import { z } from "zod";
const displayColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a six-digit hex color, like #dfa05d.").transform((value) => value.toLowerCase());
const displayColorPair = z.object({ primary: displayColor, secondary: displayColor });
export const displayColorsSchema = z.object({
  now_playing: displayColorPair,
  playlist: displayColorPair,
  jam: displayColorPair,
});
export const spotifyLink = z
  .string()
  .trim()
  .max(1000)
  .refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return (
        url.protocol === "https:" &&
        ["open.spotify.com", "spotify.link"].includes(url.hostname) &&
        !url.username &&
        !url.password &&
        !url.port
      );
    } catch {
      return false;
    }
  }, "Use a complete HTTPS invitation link from open.spotify.com or spotify.link.");
export const settingsSchema = z
  .object({
    mode: z.enum(["now_playing", "cassette", "playlist", "jam"]),
    playlist_url: spotifyLink,
    playlist_title: z.string().trim().max(100),
    playlist_code_mode: z.enum(["share", "collaborate"]).optional(),
    playlist_invite_url: spotifyLink.optional(),
    playlist_custom_cover: z
      .string()
      .max(250000, "Choose a smaller cover image.")
      .startsWith("data:image/jpeg;base64,", "Choose a JPEG cover image.")
      .nullable()
      .optional(),
    jam_url: spotifyLink,
    brightness: z.number().int().min(0).max(255),
    display_colors: displayColorsSchema.optional(),
  })
  .superRefine((v, ctx) => {
    if (
      v.mode === "playlist" &&
      !v.playlist_url &&
      !(v.playlist_code_mode === "collaborate" && v.playlist_invite_url)
    )
      ctx.addIssue({
        code: "custom",
        path: ["playlist_url"],
        message: "Choose a playlist or enter its link.",
      });
    if (v.mode === "jam" && !v.jam_url)
      ctx.addIssue({
        code: "custom",
        path: ["jam_url"],
        message: "Add your Jam invitation first.",
      });
  });
export function displayedProgress(
  p: {
    progress_ms: number;
    duration_ms: number;
    is_playing: boolean;
    fetched_at: number;
  },
  now = Date.now(),
) {
  return Math.max(
    0,
    Math.min(
      p.duration_ms,
      p.progress_ms + (p.is_playing ? Math.max(0, now - p.fetched_at) : 0),
    ),
  );
}
export function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
