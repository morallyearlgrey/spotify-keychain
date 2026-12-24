import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { settingsSchema } from "../lib/validation";
import { isPlaybackMode } from "../lib/types";
import { CASSETTE_FALLBACK_COLOR, cassetteBackground, cassetteInk, cassetteLabel, coverColor, labelLines } from "../lib/cassette";

test("cassette can be saved without an invitation and is a playback mode", () => {
  const settings = { mode: "cassette", playlist_url: "", playlist_title: "", jam_url: "", brightness: 200 };
  assert.equal(settingsSchema.safeParse(settings).success, true);
  assert.equal(isPlaybackMode("cassette"), true);
  assert.equal(isPlaybackMode("now_playing"), true);
  assert.equal(isPlaybackMode("playlist"), false);
  assert.equal(isPlaybackMode("jam"), false);
  assert.equal(settingsSchema.safeParse({ ...settings, mode: "invalid" }).success, false);
});

test("cover-derived backgrounds keep distinct hues and reject invalid color data", () => {
  const red = coverColor(220, 30, 40), blue = coverColor(20, 50, 230);
  assert.match(red, /^#[a-f0-9]{6}$/);
  assert.match(blue, /^#[a-f0-9]{6}$/);
  assert.notEqual(red, blue);
  assert.equal(cassetteBackground("#ABCDEF"), "#abcdef");
  for (const value of [null, undefined, "red", "#fff", "url(example)", "#12345678"])
    assert.equal(cassetteBackground(value), CASSETTE_FALLBACK_COLOR);
  assert.equal(cassetteInk("#ffffff"), "#26352f");
  assert.equal(cassetteInk("#000000"), "#f7f2e6");
});

test("the paper label preserves song-by-artist wording and pages long titles", () => {
  assert.equal(cassetteLabel(" Soft Focus ", " A. Artist "), "Soft Focus by A. Artist");
  assert.equal(cassetteLabel("", ""), "Open Spotify and play a song");
  const caption = cassetteLabel("An unusually long song title with a long subtitle", "An artist, Another artist, And a third artist");
  const lines = labelLines(caption);
  assert.ok(lines.length > 3);
  assert.equal(lines.join(" "), caption);
  assert.ok(labelLines("W".repeat(70)).length > 3);
});

test("web label wrapping fits the actual embedded LCD font's glyph advances", () => {
  const source = readFileSync("firmware/spotify_keychain/spotify_keychain.ino", "utf8");
  const glyphs = source.split("const GFXglyph PocketHand8ptGlyphs")[1].split("const GFXfont")[0];
  const advances = [...glyphs.matchAll(/\{\s*\d+,\s*\d+,\s*\d+,\s*(\d+),\s*-?\d+,\s*-?\d+\s*\}/g)].map((m) => Number(m[1]));
  assert.equal(advances.length, 95);
  for (const value of ["W".repeat(70), "A song by an artist with another very long name", "jazz, flowers & good company!", "Beyoncé by Artist"])
    for (const line of labelLines(value)) {
      assert.ok([...line].reduce((n, c) => n + advances[c.charCodeAt(0) - 32], 0) <= 176);
    }
});
