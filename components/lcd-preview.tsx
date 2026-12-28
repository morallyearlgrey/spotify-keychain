"use client";
/* eslint-disable @next/next/no-img-element -- authenticated Spotify artwork and Code images are displayed without cropping. */
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import QRCode from "qrcode";
import { Disc3, WifiOff } from "lucide-react";
import { Mode, Playback } from "@/lib/types";
import { clock, displayedProgress } from "@/lib/validation";
import { contrastInk } from "@/lib/display-theme";
import { playlistIdFromUrl } from "@/lib/playlist-assets";
import { SpotifyIcon } from "./icons";
import { CassettePreview } from "./cassette-preview";
import "@/app/cassette-gallery.css";

const SAMPLE: Playback = {
  track_id: "sample",
  title: "Soft Focus",
  artist: "Preview track",
  album: "",
  artwork: "/images/sample-cover.png",
  spotify_url: "",
  progress_ms: 84000,
  duration_ms: 222000,
  is_playing: false,
  fetched_at: 0,
};
const DEFAULT_COLORS = { primary: "#101714", secondary: "#1ed760" };
const HEX = /^#[0-9a-f]{6}$/i;
export type PreviewColors = { primary: string; secondary: string };

export function Qr({ value }: { value: string }) {
  const data = useMemo(() => {
    if (!value) return null;
    try {
      return QRCode.create(value, { errorCorrectionLevel: "M" });
    } catch {
      return null;
    }
  }, [value]);
  if (!data)
    return (
      <span className="qr-empty">Add an invitation to preview its QR.</span>
    );
  const n = data.modules.size;
  let path = "";
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (data.modules.data[y * n + x])
        path += "M" + (x + 4) + "," + (y + 4) + "h1v1h-1z";
  return (
    <svg
      role="img"
      aria-label="Invitation QR code"
      className="qr-code"
      viewBox={"0 0 " + (n + 8) + " " + (n + 8)}
      shapeRendering="crispEdges"
    >
      <rect width={n + 8} height={n + 8} fill="white" />
      <path d={path} fill="black" />
    </svg>
  );
}

function PlaylistCover({
  artwork,
  title,
  hasPlaylist,
}: {
  artwork: string;
  title: string;
  hasPlaylist: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return artwork && !failed ? (
    <img
      className="playlist-cover"
      src={artwork}
      alt={title + " playlist cover"}
      onError={() => setFailed(true)}
    />
  ) : (
    <div className="playlist-cover-empty">
      <Disc3 size={42} strokeWidth={1} />
      <span>
        {hasPlaylist ? "Playlist cover unavailable" : "Add a playlist link"}
      </span>
    </div>
  );
}
function SpotifyCode({
  playlistId,
  primary,
}: {
  playlistId: string;
  primary: string;
}) {
  const [failed, setFailed] = useState(false);
  const src =
    "/api/playlist/code?id=" +
    encodeURIComponent(playlistId) +
    "&background=" +
    primary.slice(1);
  return failed ? (
    <span className="spotify-code-empty">
      Spotify Code unavailable. Try again.
    </span>
  ) : (
    <img
      className="playlist-spotify-code"
      src={src}
      alt="Spotify Code for playlist"
      onError={() => setFailed(true)}
    />
  );
}

export function LcdPreview({
  mode,
  playback,
  link = "",
  title = "",
  sample = false,
  spotifyName = "Your",
  stale = false,
  colors = DEFAULT_COLORS,
  playlistId = "",
  playlistArtwork = "",
}: {
  mode: Mode;
  playback?: Playback | null;
  link?: string;
  title?: string;
  sample?: boolean;
  spotifyName?: string;
  stale?: boolean;
  colors?: PreviewColors;
  playlistId?: string;
  playlistArtwork?: string;
}) {
  const p = sample ? SAMPLE : playback;
  const showLiveTime = mode === "cassette" || (mode === "now_playing" && p?.is_playing);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!showLiveTime) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [showLiveTime]);
  if (mode === "cassette")
    return (
      <div className="device-frame cassette-device-frame">
        <CassettePreview
          key={`${p?.track_id}:${p?.title}:${p?.artist}`}
          playback={p}
          sample={sample}
          stale={stale}
          now={now}
        />
      </div>
    );
  const primary = HEX.test(colors.primary)
    ? colors.primary
    : DEFAULT_COLORS.primary;
  const secondary = HEX.test(colors.secondary)
    ? colors.secondary
    : DEFAULT_COLORS.secondary;
  const ink = contrastInk(primary);
  const palette = {
    backgroundColor: primary,
    color: ink,
    "--lcd-ink": ink,
    "--lcd-accent": secondary,
    "--spotify-line": primary,
  } as CSSProperties;
  const playlistName = title || "your playlist";
  const jamName =
    spotifyName === "Your" || !spotifyName
      ? "your jam!"
      : spotifyName + "'s jam!";
  const canonicalId = /^[a-zA-Z0-9]{22}$/.test(playlistId)
    ? playlistId
    : playlistIdFromUrl(link) || "";
  if (mode === "playlist")
    return (
      <div className="device-frame">
        <div className="lcd-screen playlist-lcd" style={palette}>
          <div className="playlist-invitation-title">
            add songs to {playlistName}!
          </div>
          <div className="playlist-cover-wrap">
            <PlaylistCover
              key={playlistArtwork}
              artwork={playlistArtwork}
              title={playlistName}
              hasPlaylist={Boolean(canonicalId || link)}
            />
          </div>
          {canonicalId && <span className="playlist-scan-label">Scan in Spotify</span>}
          <div
            className="playlist-code-strip"
            style={{ backgroundColor: primary }}
          >
            {canonicalId ? (
              <SpotifyCode
                key={canonicalId + primary}
                playlistId={canonicalId}
                primary={primary}
              />
            ) : (
              <span className="spotify-code-empty">
                Find the playlist to preview its Spotify Code.
              </span>
            )}
          </div>
        </div>
      </div>
    );
  return (
    <div className="device-frame">
      <div
        className={
          "lcd-screen themed-lcd " + (mode === "jam" ? "jam-lcd" : "player-lcd")
        }
        style={palette}
      >
        <div
          className="lcd-label"
          style={{ "--spotify-line": primary } as CSSProperties}
        >
          <SpotifyIcon size={15} />
          <span>
            {mode === "now_playing" ? "Now playing on Spotify" : "Spotify Jam"}
          </span>
          {stale && <WifiOff size={12} />}
        </div>
        {mode === "now_playing" ? (
          p ? (
            <>
              <img
                className="cover-art"
                src={p.artwork || "/images/sample-cover.png"}
                alt={
                  sample ? "Sample green mountain artwork" : p.album + " cover"
                }
              />
              <div className="track-name">{p.title}</div>
              <div className="track-artist">{p.artist}</div>
              <div
                className="lcd-progress"
                style={{ backgroundColor: ink + "40" }}
              >
                <span
                  style={{
                    backgroundColor: secondary,
                    width:
                      (displayedProgress(p, now || p.fetched_at) /
                        Math.max(1, p.duration_ms)) *
                        100 +
                      "%",
                  }}
                />
              </div>
              <div className="lcd-times">
                <span>{clock(displayedProgress(p, now || p.fetched_at))}</span>
                <span>{clock(p.duration_ms)}</span>
              </div>
            </>
          ) : (
            <div className="lcd-empty">
              <Disc3 size={64} strokeWidth={0.8} />
              <strong>Nothing playing</strong>
              <span>Play something on Spotify.</span>
            </div>
          )
        ) : (
          <>
            <div className="jam-invitation-title">join {jamName}</div>
            <div className="jam-qr-frame" style={{ borderColor: secondary }}>
              <Qr value={link} />
            </div>
            <div className="qr-hint">
              {link ? "Scan to join in Spotify" : "Add your Jam invitation"}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
