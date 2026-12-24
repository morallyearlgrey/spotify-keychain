import { NextRequest, NextResponse } from "next/server";
import { admin, sessionClient } from "@/lib/server/supabase";
import { seal } from "@/lib/server/secrets";
import { authIntent, oauthDestination } from "@/lib/auth-flow";
import { storeAccount } from "@/lib/server/onboarding";
export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get("code");
    if (!code) throw new Error("Authorization incomplete");
    const client = await sessionClient();
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (error || !data.session || !data.user)
      throw new Error("Authorization failed");
    const session = data.session,
      db = admin(),
      userId = data.user.id;
    if (!session.provider_token || !session.provider_refresh_token)
      throw new Error("Provider authorization incomplete");
    const r = await fetch("https://api.spotify.com/v1/me", {
      headers: { Authorization: "Bearer " + session.provider_token },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error("Profile unavailable");
    const profile = await r.json();
    const { data: existing, error: lookupError } = await db
      .from("profiles")
      .select("display_name")
      .eq("id", userId)
      .maybeSingle();
    if (lookupError) throw new Error("Account storage unavailable");
    const intent = authIntent(request.cookies.get("pocket-auth-intent")?.value);
    const { error: tokenError } = await db.from("spotify_connections").upsert({
      user_id: userId,
      access_token: seal(session.provider_token),
      refresh_token: seal(session.provider_refresh_token),
      expires_at: new Date(Date.now() + 3500 * 1000).toISOString(),
      scope: "user-read-currently-playing playlist-read-private",
      retry_after: null,
    });
    if (tokenError)
      throw new Error("Account storage unavailable");
    // A first-time "Log in" listener completes the create-account screen;
    // signup and existing identities reuse the same Spotify/Supabase user ID.
    if (existing || intent === "signup")
      await storeAccount(userId, profile, existing?.display_name);
    const response = NextResponse.redirect(
      new URL(oauthDestination(!!existing, intent), request.url),
    );
    response.cookies.set("pocket-auth-intent", "", { path: "/auth", maxAge: 0 });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    // No provider tokens or upstream error text are exposed in redirect URLs.
    return NextResponse.redirect(
      new URL(
        "/login?error=We+could+not+finish+connecting+Spotify.+Check+the+provider+and+server+configuration.",
        request.url,
      ),
    );
  }
}
