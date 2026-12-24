import { NextRequest, NextResponse } from "next/server";
import { sessionClient, configuration } from "@/lib/server/supabase";
import { authIntent } from "@/lib/auth-flow";
export async function GET(request: NextRequest) {
  try {
    if (!process.env.SPOTIFY_CLIENT_ID || !process.env.SPOTIFY_CLIENT_SECRET)
      throw new Error("Spotify developer configuration missing");
    const { url, key } = configuration();
    const settings = await fetch(url + "/auth/v1/settings", {
      headers: { apikey: key },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const enabled = await settings.json();
    if (!settings.ok || !enabled.external?.spotify)
      throw new Error("Spotify provider disabled");
    const client = await sessionClient();
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "spotify",
      options: {
        redirectTo: request.nextUrl.origin + "/auth/callback",
        scopes: "user-read-currently-playing playlist-read-private",
      },
    });
    if (error || !data.url) throw new Error("Provider unavailable");
    const response = NextResponse.redirect(data.url);
    response.cookies.set("pocket-auth-intent", authIntent(request.nextUrl.searchParams.get("intent")), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/auth",
      maxAge: 600,
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    return NextResponse.redirect(
      new URL(
        "/login?error=Spotify+sign-in+is+not+configured+yet.+Please+try+again+after+setup.",
        request.url,
      ),
    );
  }
}
