import { authenticated, failure, json } from "@/lib/server/supabase";
import { playback } from "@/lib/server/spotify";
export async function GET() {
  try {
    const { user } = await authenticated();
    return json({ playback: await playback(user.id) });
  } catch (e) {
    return failure(e);
  }
}
