import type { PlaylistCodeMode } from "./types";

const HEX = /^#[0-9a-f]{6}$/i;
const PLAYLIST_ID = /^[A-Za-z0-9]{22}$/;

export function spotifyPlaylistLink(value: string): URL | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      ["open.spotify.com", "spotify.link"].includes(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port
      ? url
      : null;
  } catch {
    return null;
  }
}

export function playlistIdFromUrl(value: string): string | null {
  const url = spotifyPlaylistLink(value);
  if (!url || url.hostname !== "open.spotify.com") return null;
  return (
    url.pathname.match(
      /^\/(?:intl-[a-z]{2}\/)?playlist\/([A-Za-z0-9]{22})\/?$/,
    )?.[1] || null
  );
}

// Spotify can change its invite parameters. Only reject links that definitely
// look like an ordinary share and allow shortened links to be checked by ID.
export function isPlainPlaylistShareLink(value: string): boolean {
  const url = spotifyPlaylistLink(value);
  if (!url || !playlistIdFromUrl(value)) return false;
  const knownShareKeys = new Set(["si", "nd", "dlsi", "context", "go", "sp_cid"]);
  for (const [key, parameter] of url.searchParams) {
    if (parameter && !knownShareKeys.has(key) && !key.startsWith("utm_")) return false;
  }
  return true;
}

export function spotifyArtworkUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port)
      return null;
    if (
      !url.hostname.endsWith(".scdn.co") &&
      !url.hostname.endsWith(".spotifycdn.com")
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}

export function codeBackground(value: unknown): string {
  const color =
    typeof value === "string" && !value.startsWith("#") ? "#" + value : value;
  return typeof color === "string" && HEX.test(color)
    ? color.toLowerCase()
    : "#101714";
}

export function codeBarColor(background: string): "white" | "black" {
  const value = codeBackground(background);
  const rgb = [1, 3, 5].map(
    (at) => parseInt(value.slice(at, at + 2), 16) / 255,
  );
  const linear = rgb.map((n) =>
    n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4),
  );
  const luminance =
    0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  return luminance > 0.179 ? "black" : "white";
}

export function playlistCodeUrl(id: string, background: string): string | null {
  if (!PLAYLIST_ID.test(id)) return null;
  const color = codeBackground(background);
  // This is the image service used by Spotify's own generator, verified in
  // https://www.spotifycodes.com/js/app.min.23e05782.js . Request its supported
  // 640px size, then preserve the complete rectangle and logo when resizing.
  return `https://scannables.scdn.co/uri/plain/jpeg/${color.slice(1)}/${codeBarColor(color)}/640/spotify:playlist:${id}`;
}


// A collaborator link must fit at two LCD pixels per QR module, including margins.
export const PLAYLIST_INVITE_QR_MODULE_LIMIT = 87;

export function playlistCodeMode(
  requested: PlaylistCodeMode | undefined,
  inviteUrl: string | undefined,
): PlaylistCodeMode {
  return requested === "collaborate" && inviteUrl?.trim() ? "collaborate" : "share";
}

export function playlistDisplayTitle(name: string, mode: PlaylistCodeMode): string {
  const title = name.trim() || "this playlist";
  return mode === "collaborate"
    ? "add songs to " + title + "!"
    : "open " + title + " on Spotify";
}
