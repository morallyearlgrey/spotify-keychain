import "server-only";
import { admin, HttpError } from "./supabase";
import { spotify } from "./spotify";
import {
  playlistIdFromUrl,
  spotifyArtworkUrl,
  spotifyPlaylistLink,
} from "../playlist-assets";

export { playlistIdFromUrl, spotifyArtworkUrl } from "../playlist-assets";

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
  const images = Array.isArray(data.images) ? data.images : [];
  const artwork =
    images
      .map((image: { url?: unknown }) => spotifyArtworkUrl(image.url))
      .find(Boolean) || null;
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

export async function storedPlaylist(userId: string) {
  const { data, error } = await admin()
    .from("display_settings")
    .select(
      "playlist_id,playlist_artwork_url,playlist_title,playlist_url,display_colors,version",
    )
    .eq("user_id", userId)
    .maybeSingle();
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
      .select(
        "playlist_id,playlist_artwork_url,playlist_title,playlist_url,display_colors,version",
      )
      .maybeSingle();
    if (updateError || !hydrated)
      throw new HttpError(
        409,
        "The playlist changed while loading. Refresh the keychain and try again.",
      );
    return { ...hydrated, metadata_checked: true };
  }
  return { ...data, metadata_checked: false };
}
