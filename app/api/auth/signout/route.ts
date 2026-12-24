import {
  failure,
  json,
  sameOrigin,
  sessionClient,
} from "@/lib/server/supabase";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const client = await sessionClient();
    await client.auth.signOut({ scope: "local" });
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
