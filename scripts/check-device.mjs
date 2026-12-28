import postgres from "postgres";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import assert from "node:assert/strict";
const sql = postgres(process.env.POSTGRES_URL, {
  max: 1,
  ssl: "require",
  onnotice: () => {},
});
const base = process.env.TEST_BASE_URL || "http://localhost:3000",
  user = randomUUID(),
  key = randomBytes(32).toString("hex");
let created = false;
try {
  const existing = await sql.unsafe("select id from public.keychain_state");
  if (existing.length)
    throw new Error(
      "Device integration test requires an unclaimed test project; refusing to replace an existing keychain.",
    );
  await sql.begin(async (tx) => {
    await tx.unsafe("insert into auth.users(id) values($1)", [user]);
    await tx.unsafe(
      "insert into public.profiles(id,display_name,spotify_name) values($1,'Device test','Protocol test')",
      [user],
    );
    await tx.unsafe(
      "insert into public.display_settings(user_id,mode,playlist_url,playlist_title) values($1,'playlist','https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M','Protocol playlist')",
      [user],
    );
    await tx.unsafe(
      "insert into public.keychain_state(id,user_id,credential_hash) values(1,$1,$2)",
      [user, createHash("sha256").update(key).digest("hex")],
    );
  });
  created = true;
  const headers = {
    Authorization: "Bearer " + key,
    "Content-Type": "application/json",
  };
  let r = await fetch(base + "/api/device/state", { headers });
  assert.equal(r.status, 200);
  let state = await r.json();
  assert.equal(state.mode, "playlist");
  assert.equal(state.title, "open Protocol playlist on Spotify");
  assert.equal(state.playlist_code_mode, "share");
  assert.equal(state.primary_color, "#101714");
  assert.equal(state.secondary_color, "#1ed760");
  assert.ok(state.playlist_artwork_path.startsWith("/api/device/playlist-artwork?v="));
  assert.ok(state.spotify_code_path.startsWith("/api/device/playlist-code?v="));
  assert.equal(state.connected, false);
  assert.ok(state.qr.size > 0);
  assert.equal(state.qr.rows.length, state.qr.size);
  r = await fetch(base + "/api/device/ack", {
    method: "POST",
    headers,
    body: JSON.stringify({
      version: state.version,
      firmware: "integration-test",
    }),
  });
  assert.equal(r.status, 200);
  let rows = await sql.unsafe(
    "select applied_version,last_seen from public.keychain_state where user_id=$1",
    [user],
  );
  assert.equal(rows[0].applied_version, state.version);
  assert.ok(rows[0].last_seen);
  await sql.unsafe(
    "update public.display_settings set playlist_code_mode='collaborate',playlist_invite_url=$2 where user_id=$1",
    [user, "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?pt=fixture"],
  );
  r = await fetch(base + "/api/device/state", { headers });
  assert.equal(r.status, 200);
  state = await r.json();
  assert.equal(state.playlist_code_mode, "collaborate");
  assert.equal(state.title, "add songs to Protocol playlist!");
  assert.equal(state.spotify_code_path, null);
  assert.ok(state.qr.size > 0 && state.qr.size + 8 <= 87);
  assert.equal(state.qr.rows.length, state.qr.size);
  await sql.unsafe(
    "update public.display_settings set mode='jam',jam_url='https://spotify.link/protocol-jam' where user_id=$1",
    [user],
  );
  r = await fetch(base + "/api/device/state", { headers });
  state = await r.json();
  assert.equal(state.mode, "jam");
  assert.equal(state.version, 3);
  assert.equal(state.title, "join Protocol test's jam!");
  r = await fetch(base + "/api/device/ack", {
    method: "POST",
    headers,
    body: JSON.stringify({ version: 999 }),
  });
  assert.equal(r.status, 409);
  r = await fetch(base + "/api/device/ack", {
    method: "POST",
    headers,
    body: JSON.stringify({ version: 3 }),
  });
  assert.equal(r.status, 200);
  rows = await sql.unsafe(
    "select applied_version from public.keychain_state where user_id=$1",
    [user],
  );
  assert.equal(rows[0].applied_version, 3);
  console.log(
    "PASS: real authenticated device state, QR payload, settings changes, last-seen and version acknowledgements. No Spotify or hardware calls.",
  );
} finally {
  if (created) await sql.unsafe("delete from auth.users where id=$1", [user]);
  await sql.end({ timeout: 2 });
}
