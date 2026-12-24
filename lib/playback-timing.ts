export const ACTIVE_PLAYBACK_CACHE_MS = 2500;
export const IDLE_PLAYBACK_CACHE_MS = 5000;
export const WEB_PLAYBACK_POLL_MS = 3000;

export function playbackCacheMs(isPlaying: boolean) {
  return isPlaying ? ACTIVE_PLAYBACK_CACHE_MS : IDLE_PLAYBACK_CACHE_MS;
}
