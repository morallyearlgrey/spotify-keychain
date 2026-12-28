"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import type { Mode, Playback } from "@/lib/types";
import { clock } from "@/lib/validation";
import { HEX_COLOR } from "@/lib/display-theme";
import { playlistIdFromUrl } from "@/lib/playlist-assets";
import { lcdPalette, lcdProgress, type LcdPalette } from "@/lib/lcd-pixels";
import { BitmapText, BitmapTitle } from "./lcd-bitmap-text";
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
export type PreviewColors = typeof DEFAULT_COLORS;

function SpotifyMark({ fg, bg }: LcdPalette) {
  return (
    <g>
      <circle cx={20} cy={16} r={8} fill={fg} />
      {[0, 1, 2].map((wave) => {
        const half = 5.7 - wave * 0.9;
        const points = Array.from({ length: 13 }, (_, step) => {
          const t = -1 + step / 6;
          return `${20 + Math.round(t * half)},${14.5 + wave * 3 - Math.round((1 - t * t) * 1.3)}`;
        }).join(" ");
        return <polyline key={wave} points={points} stroke={bg} strokeWidth={2} fill="none" />;
      })}
    </g>
  );
}

function Cover({
  artwork,
  y,
  mode,
  palette,
  hasPlaylist = false,
}: {
  artwork?: string | null;
  y: number;
  mode: "playlist" | "now_playing";
  palette: LcdPalette;
  hasPlaylist?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const playlist = mode === "playlist";
  const unavailable = failed || (!artwork && hasPlaylist);
  const outline = playlist
    ? { x: 27, y: y - 1, width: 186, height: 186 }
    : { x: 28, y, width: 184, height: 184 };
  return (
    <g>
      <rect {...outline} fill={palette.accent} />
      <rect
        data-lcd-cover-slot
        x={28}
        y={y}
        width={184}
        height={184}
        fill={palette.bg}
      />
      {!!artwork && !failed ? (
        <image
          aria-label={playlist ? "Playlist cover" : "Album cover"}
          href={artwork}
          x={28}
          y={y}
          width={184}
          height={184}
          preserveAspectRatio="xMidYMid meet"
          onError={() => setFailed(true)}
        />
      ) : playlist ? (
        <BitmapText
          value={unavailable ? "Cover unavailable" : "Playlist cover"}
          x={unavailable ? 47 : 78}
          y={134}
          color={palette.muted}
        />
      ) : (
        <>
          <rect x={28.5} y={34.5} width={183} height={183} fill="none" stroke={palette.accent} />
          <BitmapText value="charmix." x={70} y={112} size={2} color={palette.fg} />
        </>
      )}
    </g>
  );
}

function PlaylistCode({
  id,
  primary,
  color,
  muted,
}: {
  id: string;
  primary: string;
  color: string;
  muted: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!id || failed)
    return (
      <>
        <BitmapText
          value="Spotify Code unavailable"
          x={12}
          y={id ? 280 : 276}
          color={color}
        />
        {!id && (
          <BitmapText value="Update the playlist link online." x={12} y={295} color={muted} />
        )}
      </>
    );
  return (
    <image
      aria-label="Spotify Code for playlist"
      href={`/api/playlist/code?id=${encodeURIComponent(id)}&background=${primary.slice(1)}`}
      x={4}
      y={256}
      width={232}
      height={58}
      preserveAspectRatio="xMidYMid meet"
      onError={() => setFailed(true)}
    />
  );
}

function JamArt({ link, palette }: { link: string; palette: LcdPalette }) {
  const qr = useMemo(() => {
    if (!link) return null;
    try {
      const { modules } = QRCode.create(link, { errorCorrectionLevel: "M" });
      if (modules.size > 100) return null;
      const scale = Math.floor(216 / (modules.size + 8));
      const side = (modules.size + 8) * scale;
      const x = Math.floor((240 - side) / 2);
      const y = 78 + Math.floor((216 - side) / 2);
      let path = "";
      for (let row = 0; row < modules.size; row++)
        for (let col = 0; col < modules.size; col++)
          if (modules.data[row * modules.size + col])
            path += `M${x + (col + 4) * scale} ${y + (row + 4) * scale}h${scale}v${scale}h-${scale}z`;
      return { x, y, side, path };
    } catch {
      return null;
    }
  }, [link]);
  if (!qr)
    return (
      <>
        <BitmapText value="Add an invitation" x={14} y={130} size={2} color={palette.fg} />
        <BitmapText value="Choose a link on your website." x={14} y={166} color={palette.muted} />
      </>
    );
  const { x, y, side, path } = qr;
  return (
    <>
      <g aria-label="Invitation QR code" shapeRendering="crispEdges">
        <rect x={x - 4} y={y - 4} width={side + 8} height={side + 8} fill={palette.accent} />
        <rect x={x} y={y} width={side} height={side} fill="#ffffff" />
        <path d={path} fill="#000000" />
      </g>
      <BitmapText value="Scan to join in Spotify" x={48} y={306} color={palette.muted} />
    </>
  );
}

export function LcdPreview({
  mode,
  playback,
  link = "",
  title = "",
  sample = false,
  spotifyName = "",
  stale = false,
  connected = true,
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
  connected?: boolean;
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
          stale={stale}
          now={now}
        />
      </div>
    );

  const primary = HEX_COLOR.test(colors.primary) ? colors.primary : DEFAULT_COLORS.primary;
  const secondary = HEX_COLOR.test(colors.secondary) ? colors.secondary : DEFAULT_COLORS.secondary;
  const palette = lcdPalette(primary, secondary);
  let art;
  let description;

  if (mode === "playlist") {
    const playlistTitle = `add songs to ${title || "this playlist"}!`;
    const id = /^[a-zA-Z0-9]{22}$/.test(playlistId)
      ? playlistId
      : playlistIdFromUrl(link) || "";
    description = playlistTitle;
    art = (
      <>
        <BitmapTitle value={playlistTitle} y={7} preferred={1} color={palette.fg} />
        <Cover key={playlistArtwork} artwork={playlistArtwork} y={48} mode="playlist" palette={palette} hasPlaylist={Boolean(link || id)} />
        <BitmapText value="Scan in Spotify" x={12} y={239} color={palette.muted} />
        <rect data-lcd-code-band x={0} y={250} width={240} height={70} fill={palette.bg} />
        <rect x={0} y={250} width={240} height={1} fill={palette.accent} />
        <PlaylistCode key={id + primary} id={id} primary={primary} color={palette.fg} muted={palette.muted} />
      </>
    );
  } else if (mode === "jam") {
    const name = spotifyName.trim();
    const jamTitle = `join ${name ? name + "'s" : "your"} jam!`;
    description = jamTitle;
    art = (
      <>
        <BitmapTitle value={jamTitle} y={32} preferred={2} color={palette.fg} />
        <JamArt link={link} palette={palette} />
      </>
    );
  } else {
    const duration = p?.duration_ms || 0;
    const elapsed = p ? lcdProgress(p, now) : 0;
    const fill = duration ? Math.floor((elapsed * 212) / duration) : 0;
    const empty = stale ? "Updates paused" : connected ? "Nothing playing" : "Connect Spotify";
    description = p ? `${p.title} by ${p.artist}` : empty;
    art = (
      <>
        <SpotifyMark {...palette} />
        <BitmapText value="Now playing on Spotify" x={34} y={12} color={palette.fg} />
        {p ? (
          <>
            <Cover key={p.artwork} artwork={p.artwork} y={34} mode="now_playing" palette={palette} />
            <BitmapText value={p.title} x={14} y={232} size={2} columns={17} color={palette.fg} />
            <BitmapText value={p.artist} x={14} y={258} columns={34} color={palette.muted} />
          </>
        ) : (
          <>
            <BitmapText value={empty} x={14} y={125} size={2} color={palette.fg} />
            <BitmapText value="Open Spotify and play a song." x={14} y={160} color={palette.muted} />
          </>
        )}
        <rect x={14} y={281} width={212} height={4} fill={palette.muted} />
        {fill > 0 && <rect data-lcd-progress x={14} y={281} width={fill} height={4} fill={palette.accent} />}
        <g aria-hidden="true" data-lcd-elapsed={clock(elapsed)}>
          <BitmapText value={clock(elapsed)} x={14} y={294} color={palette.muted} />
          <BitmapText value={clock(duration)} x={190} y={294} color={palette.muted} />
        </g>
        {stale && <BitmapText value="Updates paused" x={14} y={309} color={palette.muted} />}
      </>
    );
  }

  return (
    <div className="device-frame">
      <svg className="lcd-bitmap" data-lcd-mode={mode} viewBox="0 0 240 320" role="img" aria-label={`LCD preview. ${description}`}>
        <rect width={240} height={320} fill={palette.bg} />
        {art}
      </svg>
    </div>
  );
}
