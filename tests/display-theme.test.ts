import test from "node:test";
import assert from "node:assert/strict";
import {
  COLOR_MODES,
  DEFAULT_DISPLAY_COLORS,
  contrastInk,
  getDisplayColors,
  type DisplayColorMap,
} from "../lib/display-theme";
import { playbackCacheMs, WEB_PLAYBACK_POLL_MS } from "../lib/playback-timing";
import { displayedProgress, displayColorsSchema, settingsSchema } from "../lib/validation";

const colors = (): DisplayColorMap => ({
  now_playing: { primary: "#AbCdEf", secondary: "#123456" },
  playlist: { primary: "#654321", secondary: "#FeDcBa" },
  jam: { primary: "#AABBCC", secondary: "#DDEEFF" },
});

test("display colors normalize six-digit hex values in every mode", () => {
  assert.deepEqual(displayColorsSchema.parse(colors()), {
    now_playing: { primary: "#abcdef", secondary: "#123456" },
    playlist: { primary: "#654321", secondary: "#fedcba" },
    jam: { primary: "#aabbcc", secondary: "#ddeeff" },
  });
});

test("display colors reject invalid CSS, incomplete pairs, and missing modes", () => {
  for (const mode of COLOR_MODES) {
    for (const channel of ["primary", "secondary"] as const) {
      for (const value of ["#fff", "#12345678", "123456", "#gggggg", "red", "", " #123456", "#123456\n", null]) {
        const valueMap = colors();
        assert.equal(displayColorsSchema.safeParse({
          ...valueMap,
          [mode]: { ...valueMap[mode], [channel]: value },
        }).success, false, `${mode}.${channel} must reject ${JSON.stringify(value)}`);
      }
      const incomplete = { ...colors()[mode] } as Partial<DisplayColorMap[typeof mode]>;
      delete incomplete[channel];
      assert.equal(displayColorsSchema.safeParse({ ...colors(), [mode]: incomplete }).success, false);
    }
    const missingMode: Partial<DisplayColorMap> = colors();
    delete missingMode[mode];
    assert.equal(displayColorsSchema.safeParse(missingMode).success, false);
  }
});

test("legacy settings updates omit colors so saved colors survive a merge", () => {
  const legacy = settingsSchema.parse({
    mode: "now_playing",
    playlist_url: "",
    playlist_title: "Updated title",
    jam_url: "",
    brightness: 150,
  });
  assert.equal(Object.hasOwn(legacy, "display_colors"), false);
  const saved = { display_colors: colors(), brightness: 200 };
  const updated = { ...saved, ...legacy };
  assert.deepEqual(updated.display_colors, colors());
  assert.equal(updated.brightness, 150);
});

test("mode colors remain independent and cassette uses now-playing colors", () => {
  const settings = { display_colors: colors() };
  assert.deepEqual(getDisplayColors(settings, "now_playing"), { primary: "#abcdef", secondary: "#123456" });
  assert.deepEqual(getDisplayColors(settings, "cassette"), { primary: "#abcdef", secondary: "#123456" });
  assert.deepEqual(getDisplayColors(settings, "playlist"), { primary: "#654321", secondary: "#fedcba" });
  assert.deepEqual(getDisplayColors(settings, "jam"), { primary: "#aabbcc", secondary: "#ddeeff" });
});

test("missing and invalid stored colors fall back per channel and mode", () => {
  for (const mode of COLOR_MODES) {
    for (const settings of [undefined, null, {}]) {
      assert.deepEqual(getDisplayColors(settings, mode), DEFAULT_DISPLAY_COLORS[mode]);
    }
    const saved = colors();
    saved[mode] = { primary: "invalid", secondary: "#AABBCC" };
    assert.deepEqual(getDisplayColors({ display_colors: saved }, mode), {
      primary: DEFAULT_DISPLAY_COLORS[mode].primary,
      secondary: "#aabbcc",
    });
    saved[mode] = { primary: "#AABBCC", secondary: "invalid" };
    assert.deepEqual(getDisplayColors({ display_colors: saved }, mode), {
      primary: "#aabbcc",
      secondary: DEFAULT_DISPLAY_COLORS[mode].secondary,
    });
  }
});

test("returned color pairs cannot mutate saved settings or shared defaults", () => {
  const settings = { display_colors: colors() };
  const defaultsBefore = structuredClone(DEFAULT_DISPLAY_COLORS);
  const savedBefore = structuredClone(settings);
  for (const mode of COLOR_MODES) {
    const fallback = getDisplayColors(null, mode);
    const configured = getDisplayColors(settings, mode);
    assert.notStrictEqual(fallback, DEFAULT_DISPLAY_COLORS[mode]);
    assert.notStrictEqual(configured, settings.display_colors[mode]);
    fallback.primary = "#000000";
    configured.secondary = "#ffffff";
    assert.deepEqual(getDisplayColors(null, mode), defaultsBefore[mode]);
  }
  assert.deepEqual(DEFAULT_DISPLAY_COLORS, defaultsBefore);
  assert.deepEqual(settings, savedBefore);
});

test("contrast ink is readable on light, dark, and invalid backgrounds", () => {
  assert.equal(contrastInk("#ffffff"), "#111111");
  assert.equal(contrastInk("#000000"), "#ffffff");
  assert.equal(contrastInk("invalid"), "#ffffff");
});

test("active playback refreshes faster while idle snapshots keep a longer cache", () => {
  assert.equal(playbackCacheMs(true), 2500);
  assert.equal(playbackCacheMs(false), 5000);
  assert.equal(WEB_PLAYBACK_POLL_MS, 3000);
  assert.ok(playbackCacheMs(true) < WEB_PLAYBACK_POLL_MS);
  assert.ok(WEB_PLAYBACK_POLL_MS < playbackCacheMs(false));
});

test("interpolated progress stays bounded at empty, negative, and completed positions", () => {
  const playback = { progress_ms: 0, duration_ms: 10000, is_playing: true, fetched_at: 1000 };
  assert.equal(displayedProgress(playback, 1500), 500);
  assert.equal(displayedProgress({ ...playback, duration_ms: 0 }, 1500), 0);
  assert.equal(displayedProgress({ ...playback, progress_ms: -1000, is_playing: false }, 1500), 0);
  assert.equal(displayedProgress({ ...playback, progress_ms: 12000, is_playing: false }, 1500), 10000);
  assert.equal(displayedProgress(playback, 500), 0);
});
