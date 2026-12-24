import { randomBytes } from "node:crypto";
import {
  admin,
  authenticated,
  failure,
  HttpError,
  json,
  sameOrigin,
} from "@/lib/server/supabase";
import { credentialHash } from "@/lib/server/secrets";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { user } = await authenticated();
    const db = admin();
    const { data: existing, error: readError } = await db
      .from("keychain_state")
      .select("user_id")
      .eq("id", 1)
      .maybeSingle();
    if (readError) throw readError;
    if (existing && existing.user_id !== user.id)
      throw new HttpError(
        403,
        "This keychain is already linked to another account.",
      );
    const credential = randomBytes(32).toString("hex");
    const result = existing
      ? await db
          .from("keychain_state")
          .update({
            credential_hash: credentialHash(credential),
            last_seen: null,
            applied_version: 0,
          })
          .eq("id", 1)
          .eq("user_id", user.id)
      : await db
          .from("keychain_state")
          .insert({
            id: 1,
            user_id: user.id,
            credential_hash: credentialHash(credential),
          });
    if (result.error)
      throw new HttpError(
        409,
        "The keychain could not be registered. Refresh and try again.",
      );
    return json({ credential });
  } catch (e) {
    return failure(e);
  }
}
