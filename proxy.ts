import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { isProtectedPage } from "@/lib/auth-flow";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  response.headers.set("Cache-Control", "private, no-store");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return isProtectedPage(request.nextUrl.pathname)
      ? NextResponse.redirect(new URL("/", request.url))
      : response;
  }
  const client = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (values, cacheHeaders) => {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        const refreshed = NextResponse.next({ request });
        response.cookies.getAll().forEach((cookie) => refreshed.cookies.set(cookie));
        values.forEach(({ name, value, options }) =>
          refreshed.cookies.set(name, value, {
            ...options,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
          }),
        );
        Object.entries(cacheHeaders).forEach(([name, value]) =>
          refreshed.headers.set(name, value),
        );
        refreshed.headers.set("Cache-Control", "private, no-store");
        response = refreshed;
      },
    },
  });
  const { data, error } = await client.auth.getUser();
  if ((error || !data.user) && isProtectedPage(request.nextUrl.pathname)) {
    const redirected = NextResponse.redirect(new URL("/", request.url));
    response.cookies.getAll().forEach((cookie) => redirected.cookies.set(cookie));
    redirected.headers.set("Cache-Control", "private, no-store");
    return redirected;
  }
  return response;
}

export const config = {
  matcher: ["/", "/login", "/signup", "/start", "/displays/:path*", "/keychain/:path*", "/account/:path*"],
};
