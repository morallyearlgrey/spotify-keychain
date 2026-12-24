import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { admin, authenticated, HttpError, sameOrigin } from "@/lib/server/supabase";
import { spotify } from "@/lib/server/spotify";
import { storeAccount } from "@/lib/server/onboarding";

export async function POST(request: NextRequest) {
  try {
    sameOrigin(request);
    const { user } = await authenticated();
    if (!user.identities?.some((identity) => identity.provider === "spotify"))
      throw new HttpError(401, "Connect Spotify first");
    const { data: existing, error } = await admin()
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();
    if (error) throw new Error("Account lookup unavailable");
    if (!existing) {
      const form = await request.formData();
      const name = z.string().trim().max(60).parse(form.get("display_name") || "");
      // The browser never provides a Spotify ID or provider token. Resolve the
      // identity using the authenticated user's stored, encrypted connection.
      const profile = await spotify(user.id, "/me");
      await storeAccount(user.id, profile, name || undefined);
    }
    const response = NextResponse.redirect(new URL("/displays", request.url), 303);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    const query = new URLSearchParams();
    if (!(error instanceof HttpError && error.status === 401)) query.set("finish", "1");
    query.set("error", error instanceof z.ZodError
      ? "Choose a display name of 60 characters or fewer."
      : "We could not create your account. Please reconnect Spotify and try again.");
    const response = NextResponse.redirect(new URL("/signup?" + query, request.url), 303);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
}
