import assert from "node:assert/strict";
const base = process.env.TEST_BASE_URL || "http://localhost:3000";
for (const endpoint of [
  "/api/device/state",
  "/api/device/artwork",
  "/api/device/playlist-artwork",
  "/api/device/playlist-code",
  "/api/playlist/code?id=37i9dQZF1DXcBWIGoYBM5M",
  "/api/playlist?id=37i9dQZF1DXcBWIGoYBM5M",
  "/api/playlist/library",
  "/api/playlist/cover",
  "/api/playback",
]) {
  const r = await fetch(base + endpoint);
  assert.equal(r.status, 401, endpoint + " rejects anonymous access");
}
const cross = await fetch(base + "/api/settings", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Origin: "https://untrusted.example",
  },
  body: "{}",
});
assert.equal(cross.status, 403);
const unauthorizedWrite = await fetch(base + "/api/settings", {
  method: "POST",
  headers: { Origin: new URL(base).origin, "Content-Type": "application/json" },
  body: "{}",
});
assert.equal(unauthorizedWrite.status, 401);
const state = await fetch(base + "/api/state");
const data = await state.json();
assert.equal(data.profile, null);
assert.equal(data.connected, false);
const firmware = await fetch(base + "/api/firmware");
assert.equal(firmware.status, 200);
const code = await firmware.text();
assert.ok(code.includes("setCACert(ROOT_CA)"));
assert.ok(!code.includes("setInsecure"));
assert.ok(!code.includes("__POCKET_CERTIFICATES__"));
console.log(
  "PASS: unauthenticated device/playback denial, cross-origin write denial, anonymous state, downloadable TLS-verified firmware.",
);
