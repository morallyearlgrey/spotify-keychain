import test from "node:test";
import assert from "node:assert/strict";
import { authIntent, isProtectedPage, oauthDestination } from "../lib/auth-flow";

test("Spotify signup reuses an existing account; a first login reaches signup", () => {
  assert.equal(oauthDestination(true, "signup"), "/displays");
  assert.equal(oauthDestination(true, "login"), "/displays");
  assert.equal(oauthDestination(false, "login"), "/signup?finish=1");
  assert.equal(oauthDestination(false, "signup"), "/displays");
  assert.equal(authIntent(undefined), "login");
  assert.equal(authIntent("signup"), "signup");
  assert.equal(authIntent("https://outside.example"), "login");
});

test("all private page descendants are protected while public routes stay public", () => {
  for (const path of ["/displays", "/displays/jam", "/displays/playlist", "/account", "/account/nested", "/keychain"])
    assert.equal(isProtectedPage(path), true, path);
  for (const path of ["/", "/login", "/signup", "/start", "/privacy", "/accountant", "/api/device/state"])
    assert.equal(isProtectedPage(path), false, path);
});
