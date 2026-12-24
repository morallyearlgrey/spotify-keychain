import "server-only";
import { admin } from "./supabase";

export interface SpotifyIdentity {
  id: string;
  display_name?: string | null;
  images?: { url: string }[];
}

export async function storeAccount(
  userId: string,
  profile: SpotifyIdentity,
  displayName?: string,
) {
  if (!profile || typeof profile.id !== "string" || !profile.id)
    throw new Error("Spotify profile is unavailable");
  const spotifyName = String(profile.display_name || "Listener").slice(0, 60);
  const db = admin();
  const results = await Promise.all([
    db.from("profiles").upsert({
      id: userId,
      display_name: displayName || spotifyName,
      spotify_name: spotifyName,
      spotify_id: profile.id,
      avatar_url: profile.images?.[0]?.url || null,
    }),
    db.from("display_settings").upsert(
      { user_id: userId },
      { onConflict: "user_id", ignoreDuplicates: true },
    ),
  ]);
  if (results.some((result) => result.error))
    throw new Error("Account storage is unavailable");
}
