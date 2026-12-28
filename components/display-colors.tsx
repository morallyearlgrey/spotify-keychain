"use client";
import { useState } from "react";
import { Check, Palette } from "lucide-react";
import { useApp } from "./app-provider";
import { LcdPreview } from "./lcd-preview";
import {
  COLOR_MODES,
  DEFAULT_DISPLAY_COLORS,
  HEX_COLOR,
  getDisplayColors,
  type ColorMode,
  type DisplayColors as Colors,
} from "@/lib/display-theme";

const NAMES: Record<ColorMode, string> = {
  now_playing: "Now playing",
  playlist: "Shared playlist",
  jam: "Jam invitation",
};

export function DisplayColors() {
  const { state, save } = useApp();
  const [mode, setMode] = useState<ColorMode>("now_playing");
  const [drafts, setDrafts] = useState<Partial<Record<ColorMode, Colors>>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const saved = getDisplayColors(state.settings, mode);
  const colors = drafts[mode] ?? saved;
  const valid =
    HEX_COLOR.test(colors.primary) && HEX_COLOR.test(colors.secondary);
  const preview = {
    primary: HEX_COLOR.test(colors.primary) ? colors.primary : saved.primary,
    secondary: HEX_COLOR.test(colors.secondary)
      ? colors.secondary
      : saved.secondary,
  };
  function change(field: keyof Colors, value: string) {
    setDrafts((previous) => ({
      ...previous,
      [mode]: {
        ...getDisplayColors(state.settings, mode),
        ...previous[mode],
        [field]: value,
      },
    }));
    setMessage("");
    setFailed(false);
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!valid) {
      setFailed(true);
      setMessage("Use a six-digit hex color, such as #101714.");
      return;
    }
    setBusy(true);
    setMessage("");
    setFailed(false);
    const value = {
      primary: colors.primary.toLowerCase(),
      secondary: colors.secondary.toLowerCase(),
    };
    try {
      const merged = Object.fromEntries(
        COLOR_MODES.map((key) => [key, getDisplayColors(state.settings, key)]),
      ) as Record<ColorMode, Colors>;
      await save({
        ...state.settings,
        display_colors: { ...merged, [mode]: value },
      });
      setDrafts((previous) => ({ ...previous, [mode]: value }));
      setMessage(
        NAMES[mode] + " colors saved. Your keychain will sync when online.",
      );
    } catch (error) {
      setFailed(true);
      setMessage(
        error instanceof Error ? error.message : "Could not save your colors.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="display-colors-section"
      aria-labelledby="display-colors-heading"
    >
      <header className="display-colors-heading">
        <div>
          <h2 id="display-colors-heading">Display colors.</h2>
          <p>A background and an accent, just for your screen.</p>
        </div>
        <Palette size={32} strokeWidth={1.3} aria-hidden="true" />
      </header>
      <div className="display-colors-layout">
        <form
          className="display-colors-form"
          onSubmit={submit}
          aria-busy={busy}
        >
          <label className="colors-mode-label" htmlFor="color-display">
            Display
          </label>
          <select
            id="color-display"
            value={mode}
            onChange={(event) => {
              setMode(event.target.value as ColorMode);
              setMessage("");
              setFailed(false);
            }}
            disabled={busy}
          >
            {COLOR_MODES.map((key) => (
              <option key={key} value={key}>
                {NAMES[key]}
              </option>
            ))}
          </select>
          <div className="display-color-fields">
            {(
              [
                ["primary", "Primary", "Background"],
                ["secondary", "Secondary", "Accent / progress bar"],
              ] as const
            ).map(([field, label, hint]) => (
              <div className="display-color-field" key={field}>
                <label htmlFor={field + "-hex"}>
                  {label}
                  <span>{hint}</span>
                </label>
                <div className="color-control-row">
                  <input
                    type="color"
                    aria-label={label + " color picker"}
                    value={preview[field]}
                    onChange={(event) => change(field, event.target.value)}
                    disabled={busy}
                  />
                  <input
                    id={field + "-hex"}
                    aria-label={label + " hex color"}
                    value={colors[field]}
                    onChange={(event) => change(field, event.target.value)}
                    maxLength={7}
                    minLength={7}
                    pattern="#[0-9a-fA-F]{6}"
                    placeholder="#101714"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    disabled={busy}
                    aria-invalid={!HEX_COLOR.test(colors[field])}
                    required
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="display-color-help">
            Choose a color or enter its six-digit hex value. Cassette mix keeps
            its album-art colors.
          </p>
          <div className="display-color-actions">
            <button className="button primary" disabled={busy || !valid}>
              <Check size={19} />
              {busy ? "Saving…" : "Save display colors"}
            </button>
            <button
              type="button"
              className="text-button"
              disabled={busy}
              onClick={() => {
                setDrafts((previous) => ({
                  ...previous,
                  [mode]: { ...DEFAULT_DISPLAY_COLORS[mode] },
                }));
                setMessage("");
                setFailed(false);
              }}
            >
              Reset this display
            </button>
          </div>
          <p
            className="display-color-message"
            role={failed ? "alert" : "status"}
            data-error={failed}
          >
            {message}
          </p>
        </form>
        <div className="display-color-preview">
          <LcdPreview
            mode={mode}
            colors={preview}
            playback={state.playback}
            sample={mode === "now_playing" && !state.playback}
            link={
              mode === "playlist"
                ? state.settings.playlist_url
                : state.settings.jam_url
            }
            title={state.settings.playlist_title}
            spotifyName={state.profile?.spotify_name}
            connected={state.connected}
            playlistId={state.settings.playlist_id || ""}
            playlistArtwork={state.settings.playlist_artwork_url || ""}
          />
          <span className="sample-label">
            {NAMES[mode]} · live color preview
          </span>
        </div>
      </div>
    </section>
  );
}
