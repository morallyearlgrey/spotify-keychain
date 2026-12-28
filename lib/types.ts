export type Mode = "now_playing" | "cassette" | "playlist" | "jam";
export function isPlaybackMode(mode: string): mode is "now_playing" | "cassette" {
  return mode === "now_playing" || mode === "cassette";
}
export type PlaylistCodeMode = "share" | "collaborate";

export type Settings = {
  user_id?: string;
  mode: Mode;
  playlist_url: string;
  playlist_title: string;
  jam_url: string;
  playlist_updated_at?: string;
  jam_updated_at?: string;
  version: number;
  brightness: number;
  display_colors?: import("./display-theme").DisplayColorMap;
  playlist_id?: string;
  playlist_artwork_url?: string | null;
  playlist_code_mode?: PlaylistCodeMode;
  playlist_invite_url?: string;
  playlist_has_custom_cover?: boolean;
};
export type SettingsUpdate = Settings & {
  playlist_custom_cover?: string | null;
};
export type Profile = {
  id: string;
  display_name: string;
  spotify_name: string;
  spotify_id: string;
  avatar_url: string | null;
};
export type Playback = {
  track_id: string;
  title: string;
  artist: string;
  album: string;
  artwork: string | null;
  background_color?: string;
  cassette_stripes?: [string, string, string];
  spotify_url: string;
  progress_ms: number;
  duration_ms: number;
  is_playing: boolean;
  fetched_at: number;
};
export type Device = {
  last_seen: string | null;
  applied_version: number;
  desired_version: number;
  has_credential: boolean;
};
export type AppState = {
  profile: Profile | null;
  settings: Settings;
  playback: Playback | null;
  device: Device | null;
  connected: boolean;
  error?: string;
  playback_error?: string;
};
export const DEFAULT_SETTINGS: Settings = {
  mode: "now_playing",
  playlist_url: "",
  playlist_title: "",
  playlist_code_mode: "share",
  playlist_invite_url: "",
  playlist_has_custom_cover: false,
  jam_url: "",
  version: 0,
  brightness: 200,
};
