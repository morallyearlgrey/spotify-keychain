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
    const { user } = await authenticated();
    const { display_name } = await request.json();
    if (
      typeof display_name !== "string" ||
      !display_name.trim() ||
      display_name.trim().length > 60
    )
      return json({ error: "Use a name between 1 and 60 characters." }, 400);
    const { error } = await admin()
      .from("profiles")
      .update({ display_name: display_name.trim() })
      .eq("id", user.id);
    if (error) throw error;
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
