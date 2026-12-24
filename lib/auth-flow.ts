export type AuthIntent = "login" | "signup";

export function authIntent(value: string | null | undefined): AuthIntent {
  return value === "signup" ? "signup" : "login";
}

export function oauthDestination(hasProfile: boolean, intent: AuthIntent) {
  if (hasProfile || intent === "signup") return "/displays";
  return "/signup?finish=1";
}

export function isProtectedPage(pathname: string) {
  return ["/displays", "/keychain", "/account"].some(
    (path) => pathname === path || pathname.startsWith(path + "/"),
  );
}
