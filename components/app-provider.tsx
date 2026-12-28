"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  AppState,
  DEFAULT_SETTINGS,
  SettingsUpdate,
  isPlaybackMode,
} from "@/lib/types";
import { WEB_PLAYBACK_POLL_MS } from "@/lib/playback-timing";
const initial: AppState = {
  profile: null,
  settings: DEFAULT_SETTINGS,
  playback: null,
  device: null,
  connected: false,
};
const Context = createContext<{
  state: AppState;
  loading: boolean;
  reload: () => Promise<void>;
  save: (s: SettingsUpdate) => Promise<void>;
}>({
  state: initial,
  loading: true,
  reload: async () => {},
  save: async () => {},
});
export async function post(path: string, body: unknown = {}) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Please try again.");
  return data;
}
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState(initial),
    [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    try {
      const response = await fetch("/api/state", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setState((prev) => ({
        ...data,
        // Playback's faster poll owns the live frame. A slower settings request
        // must not replace a newer frame with an older database snapshot.
        playback: data.profile?.id === prev.profile?.id && data.connected && isPlaybackMode(data.settings.mode)
          ? prev.playback : data.playback,
        playback_error:
          data.profile?.id === prev.profile?.id && data.connected
            ? prev.playback_error
            : undefined,
      }));
    } catch (e) {
      setState((s) => ({
        ...s,
        error: e instanceof Error ? e.message : "Could not load your settings.",
      }));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void reload();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void reload();
    }, 5000);
    return () => clearInterval(id);
  }, [reload]);
  const profileId = state.profile?.id;
  useEffect(() => {
    if (!profileId || !state.connected || !isPlaybackMode(state.settings.mode))
      return;
    let disposed = false;
    let inFlight = false;
    const controller = new AbortController();
    async function tick() {
      if (disposed || inFlight || document.visibilityState !== "visible") return;
      inFlight = true;
      try {
        const r = await fetch("/api/playback", { cache: "no-store", signal: controller.signal });
        const d = await r.json();
        if (!disposed) {
          if (r.ok)
            setState((s) => s.profile?.id === profileId && s.connected && isPlaybackMode(s.settings.mode)
              ? { ...s, playback: d.playback, playback_error: undefined }
              : s);
          else
            setState((s) => s.profile?.id === profileId && s.connected && isPlaybackMode(s.settings.mode)
              ? { ...s, playback_error: d.error || "Playback updates are paused." }
              : s);
        }
      } catch {} finally { inFlight = false; }
    }
    void tick();
    const id = setInterval(tick, WEB_PLAYBACK_POLL_MS);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => {
      disposed = true;
      controller.abort();
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
    };
  }, [profileId, state.connected, state.settings.mode]);
  const save = useCallback(
    async (s: SettingsUpdate) => {
      await post("/api/settings", s);
      await reload();
    },
    [reload],
  );
  return (
    <Context.Provider value={{ state, loading, reload, save }}>
      {children}
    </Context.Provider>
  );
}
export function useApp() {
  return useContext(Context);
}
