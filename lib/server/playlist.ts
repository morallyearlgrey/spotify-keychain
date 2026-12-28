import "server-only";
import { admin, HttpError } from "./supabase";
import { spotify } from "./spotify";
import {
  playlistIdFromUrl,
  spotifyArtworkUrl,
  spotifyPlaylistLink,
} from "../playlist-assets";

export { playlistIdFromUrl, spotifyArtworkUrl } from "../playlist-assets";

export const DISPLAY_SETTINGS_FIELDS =
  "user_id,mode,playlist_url,playlist_title,jam_url,playlist_updated_at,jam_updated_at,brightness,version,updated_at,display_colors,playlist_id,playlist_artwork_url,playlist_code_mode,playlist_invite_url,playlist_has_custom_cover";

const STORED_PLAYLIST_FIELDS =
  "playlist_id,playlist_artwork_url,playlist_title,playlist_url,display_colors,version,playlist_code_mode,playlist_invite_url,playlist_has_custom_cover";

type StoredPlaylist = {
  playlist_id: string;
  playlist_artwork_url: string | null;
  playlist_title: string;
  playlist_url: string;
  display_colors: import("../display-theme").DisplayColorMap;
  version: number;
  playlist_code_mode: import("../types").PlaylistCodeMode;
  playlist_invite_url: string;
  playlist_has_custom_cover: boolean;
  playlist_cover_jpeg?: string | null;
  metadata_checked: boolean;
};

type SpotifyPlaylistImage = {
  url?: unknown;
  width?: number | null;
  height?: number | null;
};

function chooseArtwork(value: unknown): string | null {
  if (!Array.isArray(value)) return null;
  const images = value.filter(
    (image): image is SpotifyPlaylistImage => !!image && typeof image === "object",
  );
  return (
    images
      .filter(({ width, height }) => typeof width === "number" && width > 0 && width === height)
      .map(({ url }) => spotifyArtworkUrl(url))
      .find(Boolean) ??
    images.map(({ url }) => spotifyArtworkUrl(url)).find(Boolean) ??
    null
  );
}

export const PLAYLIST_LIBRARY_PAGE_SIZE = 20;
export const PLAYLIST_LIBRARY_MAX_OFFSET = 100000;

export async function playlistLibrary(userId: string, offset: number) {
  const result = await spotify(
    userId,
    "/me/playlists?" + new URLSearchParams({
      limit: String(PLAYLIST_LIBRARY_PAGE_SIZE),
      offset: String(offset),
    }),
  );
  const entries: unknown[] = Array.isArray(result?.items) ? result.items : [];
  const items = entries.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const { id, name, images } = entry as Record<string, unknown>;
    if (typeof id !== "string" || !/^[A-Za-z0-9]{22}$/.test(id)) return [];
    return [{
      id,
      title: typeof name === "string" ? name.trim().slice(0, 100) || "Untitled playlist" : "Untitled playlist",
      artwork_url: chooseArtwork(images),
      url: "https://open.spotify.com/playlist/" + id,
    }];
  });
  const next = offset + PLAYLIST_LIBRARY_PAGE_SIZE;
  return {
    items,
    next_offset: result?.next && next <= PLAYLIST_LIBRARY_MAX_OFFSET ? next : null,
  };
}

export type PlaylistMetadata = {
  id: string;
  title: string;
  artwork_url: string | null;
  spotify_uri: string;
  warning?: string;
};

function safePlaylistLink(value: string): URL {
  const url = spotifyPlaylistLink(value);
  if (!url)
    throw new HttpError(
      400,
      "Use an HTTPS playlist link from open.spotify.com or spotify.link.",
    );
  return url;
}

export async function resolvePlaylistId(value: string): Promise<string> {
  let url = safePlaylistLink(value);
  for (let hop = 0; hop <= 5; hop++) {
    const id = playlistIdFromUrl(url.href);
    if (id) return id;
    if (url.hostname !== "spotify.link" || hop === 5) break;
    // No Spotify token, browser cookies, or caller headers accompany a share
    // link redirect. Every hop is checked before another request is sent.
    const response = await fetch(url, {
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const location = response.headers.get("location");
    if (![301, 302, 303, 307, 308].includes(response.status) || !location)
      break;
    url = safePlaylistLink(new URL(location, url).href);
  }
  throw new HttpError(
    400,
    "Could not find the playlist in this invitation. Paste its full open.spotify.com/playlist link, including the invitation parameters.",
  );
}

export async function playlistMetadataById(
  userId: string,
  id: string,
  titleFallback = "",
): Promise<PlaylistMetadata> {
  if (!/^[A-Za-z0-9]{22}$/.test(id))
    throw new HttpError(400, "This playlist ID is not valid.");
  let data;
  try {
    data = await spotify(
      userId,
      "/playlists/" + id + "?fields=name,images,uri",
    );
  } catch (error) {
    if (!titleFallback.trim()) throw error;
    return {
      id,
      title: titleFallback.trim().slice(0, 100),
      artwork_url: null,
      spotify_uri: "spotify:playlist:" + id,
      warning:
        "Spotify could not load this playlist's cover. Its Code can still open the playlist; check that the invitation is current.",
    };
  }
  if (!data)
    throw new HttpError(
      404,
      "This playlist is unavailable to your Spotify account.",
    );
  const title = String(data.name || titleFallback || "Shared playlist")
    .trim()
    .slice(0, 100);
  const artwork = chooseArtwork(data.images);
  return {
    id,
    title,
    artwork_url: artwork,
    spotify_uri: "spotify:playlist:" + id,
    ...(artwork
      ? {}
      : {
          warning:
            "Spotify did not return a cover for this playlist. Its Spotify Code is still available.",
        }),
  };
}

export async function resolvePlaylistMetadata(
  userId: string,
  value: string,
  titleFallback = "",
): Promise<PlaylistMetadata> {
  return playlistMetadataById(
    userId,
    await resolvePlaylistId(value),
    titleFallback,
  );
}

export async function storedPlaylist(
  userId: string,
  { includeCustomCover = false } = {},
): Promise<StoredPlaylist> {
  const fields = includeCustomCover
    ? STORED_PLAYLIST_FIELDS + ",playlist_cover_jpeg"
    : STORED_PLAYLIST_FIELDS;
  const { data, error } = await admin()
    .from("display_settings")
    .select(fields)
    .eq("user_id", userId)
    .maybeSingle()
    .overrideTypes<Omit<StoredPlaylist, "metadata_checked">, { merge: false }>();
  if (error)
    throw new HttpError(
      503,
      "Playlist display storage is not ready. Apply the latest migration first.",
    );
  if (!data)
    throw new HttpError(
      404,
      "Save your playlist invitation again to load its cover and Spotify Code.",
    );
  if (!/^[A-Za-z0-9]{22}$/.test(data.playlist_id || "")) {
    if (!data.playlist_url)
      throw new HttpError(
        404,
        "Save a playlist invitation to load its cover and Spotify Code.",
      );
    // Older saved invitations predate the metadata columns. Hydrate them only
    // on an asset request, without changing the original invitation or colors.
    const metadata = await resolvePlaylistMetadata(
      userId,
      data.playlist_url,
      data.playlist_title || "",
    );
    const { data: hydrated, error: updateError } = await admin()
      .from("display_settings")
      .update({
        playlist_id: metadata.id,
        playlist_artwork_url: metadata.artwork_url,
        playlist_title: metadata.title,
      })
      .eq("user_id", userId)
      .eq("playlist_url", data.playlist_url)
      .eq("version", data.version)
      .select(fields)
      .maybeSingle()
      .overrideTypes<Omit<StoredPlaylist, "metadata_checked">, { merge: false }>();
    if (updateError || !hydrated)
      throw new HttpError(
        409,
        "The playlist changed while loading. Refresh the keychain and try again.",
      );
    return { ...hydrated, metadata_checked: true };
  }
  return { ...data, metadata_checked: false };
}
