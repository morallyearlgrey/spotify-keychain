import postgres from "postgres";
import assert from "node:assert/strict";
const sql = postgres(process.env.POSTGRES_URL, {
  max: 1,
  ssl: "require",
  onnotice: () => {},
});
try {
  await sql
    .begin(async (tx) => {
      const users = await tx.unsafe(
        "select gen_random_uuid() as first, gen_random_uuid() as second",
      );
      const { first, second } = users[0];
      await tx.unsafe("insert into auth.users(id) values($1),($2)", [
        first,
        second,
      ]);
      await tx.unsafe(
        "insert into public.profiles(id,display_name) values($1,'Test owner'),($2,'Other owner')",
        [first, second],
      );
      await tx.unsafe(
        "insert into public.display_settings(user_id) values($1)",
        [first],
      );
      await tx.unsafe(
        "insert into public.spotify_connections(user_id,access_token,refresh_token,expires_at) values($1,'test-only','test-only',now()-interval '1 hour')",
        [first],
      );
      await tx.unsafe("set local role authenticated");
      await tx.unsafe("select set_config('request.jwt.claim.sub',$1,true)", [
        first,
      ]);
      async function assertPermissionDenied(query, parameters, message) {
        let denied = false;
        await tx.savepoint(async (sp) => {
          await sp.unsafe(query, parameters);
        }).catch((error) => {
          assert.equal(error.code, "42501", message);
          denied = true;
        });
        assert.equal(denied, true, message);
      }
      const profiles = await tx.unsafe("select id from public.profiles");
      assert.equal(profiles.length, 1);
      assert.equal(profiles[0].id, first);
      await assertPermissionDenied(
        "select * from public.spotify_connections", [],
        "Authenticated users cannot read credentials",
      );
      await assertPermissionDenied(
        "select public.acquire_playback_poll($1)", [first],
        "Authenticated users cannot acquire playback poll leases",
      );
      await assertPermissionDenied(
        "select public.acquire_spotify_refresh($1)", [first],
        "Authenticated users cannot acquire token refresh leases",
      );
      const setPalette = "select public.set_playback_artwork_palette($1,$2,$3,$4,$5::text[])";
      const stripes = ["#bd5a44", "#d39a55", "#496448"];
      await assertPermissionDenied(
        setPalette,
        [first, "track-current", "https://example.test/current.jpg", "#aabbcc", stripes],
        "Authenticated users cannot update the cassette palette",
      );
      await tx.unsafe("reset role");
      await tx.unsafe(
        "update public.display_settings set playlist_title='Version test' where user_id=$1",
        [first],
      );
      const settings = await tx.unsafe(
        "select version from public.display_settings where user_id=$1",
        [first],
      );
      assert.equal(settings[0].version, 2);
      const lease = await tx.unsafe(
        "select public.acquire_playback_poll($1) as acquired",
        [first],
      );
      assert.equal(lease[0].acquired, true);
      const blocked = await tx.unsafe(
        "select public.acquire_playback_poll($1) as acquired",
        [first],
      );
      assert.equal(blocked[0].acquired, false);
      for (const { playing, age, expected } of [
        { playing: true, age: 3, expected: true },
        { playing: true, age: 1, expected: false },
        { playing: false, age: 4, expected: false },
        { playing: false, age: 6, expected: true },
      ]) {
        await tx.unsafe(
          "update public.playback_snapshots set payload=$2::jsonb, fetched_at=now()-($3 * interval '1 second'), lease_until=null where user_id=$1",
          [first, { is_playing: playing }, age],
        );
        const result = await tx.unsafe(
          "select public.acquire_playback_poll($1) as acquired", [first],
        );
        assert.equal(result[0].acquired, expected,
          `${playing ? "Playing" : "Paused"} snapshot aged ${age}s has the expected poll lease`);
      }
      const payload = {
        track_id: "track-current",
        artwork: "https://example.test/current.jpg",
        background_color: "#101714",
        progress_ms: 42000,
        duration_ms: 180000,
        is_playing: true,
        fetched_at: 1700000000000,
        title: "Current track",
      };
      await tx.unsafe(
        "update public.playback_snapshots set payload=$2::jsonb, fetched_at='2026-12-24T12:34:56Z', lease_until=null where user_id=$1",
        [first, payload],
      );
      const [beforeColor] = await tx.unsafe(
        "select payload,fetched_at,lease_until from public.playback_snapshots where user_id=$1", [first],
      );
      for (const [track, artwork] of [
        ["track-stale", payload.artwork],
        [payload.track_id, "https://example.test/stale.jpg"],
      ]) {
        await tx.unsafe(
          setPalette,
          [first, track, artwork, "#abcdef", stripes],
        );
        const [afterStale] = await tx.unsafe(
          "select payload,fetched_at,lease_until from public.playback_snapshots where user_id=$1", [first],
        );
        assert.deepEqual(afterStale, beforeColor, "Stale track or artwork must leave the snapshot unchanged");
      }
      await tx.unsafe(
        setPalette,
        [first, payload.track_id, payload.artwork, "#abcdef", stripes],
      );
      const [afterColor] = await tx.unsafe(
        "select payload,fetched_at,lease_until from public.playback_snapshots where user_id=$1", [first],
      );
      assert.deepEqual(afterColor.payload, {
        ...payload, background_color: "#abcdef", cassette_stripes: stripes,
      }, "Matching artwork updates only the cassette colors, retaining progress and metadata");
      assert.deepEqual(afterColor.fetched_at, beforeColor.fetched_at, "Artwork analysis must not refresh the snapshot timestamp");
      assert.equal(afterColor.lease_until, beforeColor.lease_until, "Artwork analysis must not alter the poll lease");
      const refresh = await tx.unsafe(
        "select public.acquire_spotify_refresh($1) as acquired",
        [first],
      );
      assert.equal(refresh[0].acquired, true);
      const secondRefresh = await tx.unsafe(
        "select public.acquire_spotify_refresh($1) as acquired",
        [first],
      );
      assert.equal(secondRefresh[0].acquired, false);
      // Roll back all fixtures; never retain generated test users.
      throw Object.assign(new Error("TEST_ROLLBACK"), { tested: true });
    })
    .catch((e) => {
      if (!e.tested) throw e;
    });
  console.log(
    "PASS: RLS isolation, credential/service RPC denial, version trigger, adaptive poll/refresh leases, guarded cassette palette updates; all fixtures rolled back.",
  );
} finally {
  await sql.end({ timeout: 2 });
}
