import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { sessionClient } from "./supabase";

// The validated user and RLS-scoped profile lookup are request-local, never a
// shared cached session. Call this from each protected page, not only a layout.
export const requirePageAccount = cache(async () => {
  const client = await sessionClient({ readOnly: true });
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) redirect("/");
  const profile = await client
    .from("profiles")
    .select("id")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profile.error)
    throw new Error("Your account is temporarily unavailable. Please try again.");
  if (!profile.data) redirect("/signup?finish=1");
  return { id: data.user.id };
});
