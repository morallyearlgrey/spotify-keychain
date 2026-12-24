import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
export function configuration() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase is not configured.");
  return { url, key };
}
export async function sessionClient({ readOnly = false } = {}) {
  const { url, key } = configuration();
  const jar = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        // Page guards run in Server Components; proxy.ts persists refreshes.
        if (readOnly) return;
        values.forEach(({ name, value, options }) =>
          jar.set(name, value, {
            ...options,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
          }),
        );
      },
    },
  });
}
export function admin() {
  const { url } = configuration();
  const key =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Server database credential is missing.");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export async function authenticated() {
  const client = await sessionClient();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user)
    throw new HttpError(401, "Connect Spotify to continue.");
  return { client, user: data.user };
}
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export function failure(error: unknown) {
  if (error instanceof HttpError)
    return json({ error: error.message }, error.status);
  return json(
    {
      error:
        "This request could not be completed. Check the server configuration and try again.",
    },
    500,
  );
}
export function sameOrigin(request: Request) {
  const source = request.headers.get("origin");
  let origin: URL;
  try {
    origin = new URL(source || "");
  } catch {
    throw new HttpError(403, "Request origin not allowed.");
  }
  const expected = new URL(request.url);
  // Next may normalize request.url to its bind hostname; Host retains the browser-facing host.
  const host = request.headers.get("host") || expected.host;
  if (origin.host !== host || origin.protocol !== expected.protocol)
    throw new HttpError(403, "Request origin not allowed.");
}
