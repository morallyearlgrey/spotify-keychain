import {
  admin,
  authenticated,
  failure,
  json,
  sameOrigin,
} from "@/lib/server/supabase";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { user, client } = await authenticated();
    const db = admin();
    const removed = await db
      .from("spotify_connections")
      .delete()
      .eq("user_id", user.id);
    if (removed.error) throw removed.error;
    await db.from("playback_snapshots").delete().eq("user_id", user.id);
    await db
      .from("display_settings")
      .update({
        mode: "now_playing",
        playlist_url: "",
        playlist_title: "",
        playlist_id: "",
        playlist_artwork_url: null,
        playlist_code_mode: "share",
        playlist_invite_url: "",
        playlist_cover_jpeg: null,
        jam_url: "",
      })
      .eq("user_id", user.id);
    await client.auth.signOut({ scope: "local" });
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
