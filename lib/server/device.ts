import "server-only";
import { admin, HttpError } from "./supabase";
import { credentialHash } from "./secrets";
export async function deviceIdentity(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token || !/^[a-f0-9]{64}$/.test(token))
    throw new HttpError(401, "Device credential required.");
  const { data, error } = await admin()
    .from("keychain_state")
    .select("*")
    .eq("credential_hash", credentialHash(token))
    .maybeSingle();
  if (error || !data)
    throw new HttpError(401, "Device credential not recognized.");
  return data;
}
