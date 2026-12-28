import "server-only";
import { admin, HttpError } from "./supabase";
import { seal, unseal } from "./secrets";
import type { Playback } from "../types";
import { artworkPalette } from "./artwork-color";
import { CASSETTE_FALLBACK_COLOR } from "../cassette";
import { after } from "next/server";
import { playbackCacheMs } from "../playback-timing";
export async function accessToken(userId: string) {
  const db = admin();
  const { data: token } = await db
    .from("spotify_connections")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (!token)
    throw new HttpError(409, "Reconnect Spotify to resume playback updates.");
  if (token.retry_after && new Date(token.retry_after).getTime() > Date.now())
    throw new HttpError(
      429,
      "Spotify updates are temporarily paused. Try again later.",
    );
  if (new Date(token.expires_at).getTime() > Date.now() + 60000)
    return unseal(token.access_token);
  const id = process.env.SPOTIFY_CLIENT_ID,
    secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret)
    throw new HttpError(503, "Spotify token refresh is not configured.");
  const { data: lease, error: leaseError } = await db.rpc(
    "acquire_spotify_refresh",
    { p_user_id: userId },
  );
  if (leaseError || !lease)
    throw new HttpError(
      503,
      "Spotify authorization is refreshing. Please retry shortly.",
    );
  try {
    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization:
          "Basic " + Buffer.from(id + ":" + secret).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: unseal(token.refresh_token),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      if (response.status === 400 || response.status === 401) {
        await db
          .from("spotify_connections")
          .delete()
          .eq("user_id", userId)
          .eq("refresh_token", token.refresh_token);
        throw new HttpError(
          409,
          "Spotify authorization expired. Reconnect your account.",
        );
      }
      throw new HttpError(503, "Spotify is temporarily unavailable.");
    }
    const next = await response.json();
    // update, never upsert: a concurrent disconnect must not resurrect authorization.
    const { data: updated, error } = await db
      .from("spotify_connections")
      .update({
        access_token: seal(next.access_token),
        refresh_token: next.refresh_token
          ? seal(next.refresh_token)
          : token.refresh_token,
        expires_at: new Date(Date.now() + next.expires_in * 1000).toISOString(),
        refresh_lease_until: null,
      })
      .eq("user_id", userId)
      .eq("refresh_token", token.refresh_token)
      .select("user_id")
      .maybeSingle();
    if (error || !updated)
      throw new HttpError(409, "Reconnect Spotify to resume updates.");
    return next.access_token as string;
  } finally {
    await db
      .from("spotify_connections")
      .update({ refresh_lease_until: null })
      .eq("user_id", userId)
      .eq("refresh_token", token.refresh_token);
  }
}
export async function spotify(userId: string, path: string) {
  const response = await fetch("https://api.spotify.com/v1" + path, {
    headers: { Authorization: "Bearer " + (await accessToken(userId)) },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (response.status === 429) {
    const wait = Math.max(
      15,
      Number(response.headers.get("retry-after")) || 60,
    );
    await admin()
      .from("spotify_connections")
      .update({ retry_after: new Date(Date.now() + wait * 1000).toISOString() })
      .eq("user_id", userId);
    throw new HttpError(
      429,
      "Spotify requests are paused. Updates will resume after its retry window.",
    );
  }
  if (response.status === 204) return null;
  if (!response.ok)
    throw new HttpError(
      response.status === 401 ? 409 : 502,
      response.status === 401
        ? "Reconnect Spotify."
        : "Spotify could not return this information.",
    );
  return response.json();
}
export async function playback(userId: string): Promise<Playback | null> {
  const db = admin();
  const { data: cached } = await db
    .from("playback_snapshots")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (
    cached &&
    Date.now() - new Date(cached.fetched_at).getTime() <
      playbackCacheMs(!!cached.payload?.is_playing)
  )
    return cached.payload;
  // Database lease prevents website/device requests from doubling the Spotify poll.
  const { data: acquired, error } = await db.rpc("acquire_playback_poll", {
    p_user_id: userId,
  });
  if (error) throw new HttpError(503, "Playback storage is not ready.");
  if (!acquired) return cached?.payload ?? null;
  try {
    const data = await spotify(
      userId,
      "/me/player/currently-playing?additional_types=episode",
    );
    const item = data?.item;
    let result: Playback | null = null;
    if (item && ["track", "episode"].includes(data.currently_playing_type))
      result = {
        track_id: item.id || item.uri,
        title: item.name || "Unknown track",
        artist:
          item.artists?.map((a: { name: string }) => a.name).join(", ") ||
          item.show?.publisher ||
          "Podcast",
        album: item.album?.name || item.show?.name || "",
        artwork: item.album?.images?.[0]?.url || item.images?.[0]?.url || null,
        spotify_url: item.external_urls?.spotify || "",
        progress_ms: data.progress_ms || 0,
        duration_ms: item.duration_ms || 0,
        is_playing: !!data.is_playing,
        fetched_at: Date.now(),
      };
    if (result) {
      const previous = cached?.payload as Playback | null | undefined;
      if (result.artwork && result.artwork === previous?.artwork) {
        result.background_color = previous.background_color;
        result.cassette_stripes = previous.cassette_stripes;
      }
      result.background_color ??= CASSETTE_FALLBACK_COLOR;
    }
    await db
      .from("playback_snapshots")
      .update({ payload: result, fetched_at: new Date().toISOString() })
      .eq("user_id", userId);
    if (result?.artwork && !result.cassette_stripes) {
      const { artwork, track_id } = result;
      after(async () => {
        try {
          const palette = await artworkPalette(artwork);
          if (!palette) return;
          await admin().rpc("set_playback_artwork_palette", {
            p_user_id: userId,
            p_track_id: track_id,
            p_artwork: artwork,
            p_background: palette.background_color,
            p_stripes: palette.cassette_stripes,
          });
        } catch {
          // Playback can continue with the built-in cassette colors.
        }
      });
    }
    return result;
  } finally {
    await db
      .from("playback_snapshots")
      .update({ lease_until: null })
      .eq("user_id", userId);
  }
}
