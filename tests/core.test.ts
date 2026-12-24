import test from "node:test";
import assert from "node:assert/strict";
import {
  settingsSchema,
  spotifyLink,
  displayedProgress,
} from "../lib/validation";
import { deviceQr } from "../lib/server/qr";
import QRCode from "qrcode";
test("invitation validation preserves invitation tokens and rejects hostile hosts", () => {
  const link =
    "https://open.spotify.com/playlist/1234567890123456789012?si=abc&pt=private-invitation";
  assert.equal(spotifyLink.parse(link), link);
  for (const bad of [
    "http://open.spotify.com/a",
    "https://open.spotify.com.evil.test/a",
    "https://open.spotify.com@evil.test/a",
    "javascript:alert(1)",
    "https://spotify.link:444/a",
  ])
    assert.equal(spotifyLink.safeParse(bad).success, false);
});
test("QR display requires invitation; now playing can clear it", () => {
  const s = {
    mode: "playlist",
    playlist_url: "",
    playlist_title: "",
    jam_url: "",
    brightness: 200,
  };
  assert.equal(settingsSchema.safeParse(s).success, false);
  assert.equal(settingsSchema.safeParse({ ...s, mode: "jam" }).success, false);
  assert.equal(
    settingsSchema.safeParse({ ...s, mode: "now_playing" }).success,
    true,
  );
});
test("progress advances only while playing and is clamped to duration", () => {
  const p = {
    progress_ms: 2000,
    duration_ms: 10000,
    is_playing: true,
    fetched_at: 1000,
  };
  assert.equal(displayedProgress(p, 4000), 5000);
  assert.equal(displayedProgress({ ...p, is_playing: false }, 4000), 2000);
  assert.equal(displayedProgress(p, 20000), 10000);
  assert.equal(displayedProgress(p, 500), 2000);
});
test("device packed QR preserves every module including partial final nibbles", () => {
  const value = "https://spotify.link/pocket-example",
    packed = deviceQr(value),
    expected = QRCode.create(value, { errorCorrectionLevel: "M" });
  assert.equal(packed.size, expected.modules.size);
  assert.ok(packed.size + 8 <= 108);
  for (let y = 0; y < packed.size; y++)
    for (let x = 0; x < packed.size; x++) {
      const decoded =
        (parseInt(packed.rows[y][Math.floor(x / 4)], 16) >> (3 - (x % 4))) & 1;
      assert.equal(decoded, expected.modules.data[y * packed.size + x]);
    }
});
