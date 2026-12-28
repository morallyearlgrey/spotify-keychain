"use client";

import type { Playback } from "@/lib/types";
import { useState } from "react";
import {
  CASSETTE_FALLBACK_STRIPES,
  cassetteBackground,
  cassetteInk,
  cassetteLabel,
  labelLines,
} from "@/lib/cassette";
import { HEX_COLOR } from "@/lib/display-theme";
import { clock, displayedProgress } from "@/lib/validation";

const stripePaths = [
  "M266 0h13l-120 240h-13Z",
  "M281 0h13l-120 240h-13Z",
  "M296 0h13l-120 240h-13Z",
];

function Reel({ x, radius, rim }: { x: number; radius: number; rim: string }) {
  const y = 76;
  return (
    <g>
      <circle cx={x} cy={y} r={radius} fill="#6f5143" stroke="#322a28" strokeWidth="2" />
      <circle cx={x} cy={y} r="18" fill={rim} stroke="#a9a497" strokeWidth="2" />
      <g className="cassette-reel" style={{ transformOrigin: `${x}px ${y}px` }}>
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <path
            key={angle}
            d={`M${x - 2.5} ${y - 16}h5v9h-5z`}
            fill="#3b332a"
            transform={`rotate(${angle} ${x} ${y})`}
          />
        ))}
      </g>
      <circle cx={x} cy={y} r="6" fill="#3b332a" />
      <circle cx={x} cy={y} r="2.5" fill="#e6e8db" />
    </g>
  );
}

export function CassettePreview({
  playback,
  sample,
  stale,
  now,
}: {
  playback?: Playback | null;
  sample: boolean;
  stale: boolean;
  now: number;
}) {
  const [started] = useState(() => Date.now());
  const background = cassetteBackground(playback?.background_color);
  const ink = cassetteInk(background);
  const edge = `color-mix(in srgb, ${background}, #191919 53%)`;
  const window = `color-mix(in srgb, ${background}, #191919 86%)`;
  const rim = `color-mix(in srgb, ${background}, #ece7d9 48%)`;
  const note = `color-mix(in srgb, ${background}, #fffbee 82%)`;
  const duration = playback?.duration_ms ?? 0;
  const progress = playback ? displayedProgress(playback, now || playback.fetched_at) : 0;
  const ratio = progress / Math.max(1, duration);
  const label = cassetteLabel(playback?.title || "", playback?.artist || "");
  const lines = labelLines(label, 248);
  const pageCount = Math.ceil(lines.length / 2);
  const page = Math.floor(Math.max(0, now - started) / 4000) % pageCount;
  const playing = (sample || Boolean(playback?.is_playing)) && !stale;
  const status = stale ? "OFFLINE" : !playback ? "READY" : playing ? "PLAYING" : "PAUSED";

  return (
    <div className="lcd-screen cassette-screen" data-playing={playing}>
      <svg
        className="cassette-art"
        viewBox="0 0 320 240"
        role="img"
        aria-label={`Cassette display. ${label}. ${status.toLowerCase()}.`}
      >
        <rect className="cassette-backdrop" width="320" height="240" fill={background} />
        {stripePaths.map((path, index) => {
          const color = playback?.cassette_stripes?.[index];
          return (
            <path
              key={path}
              d={path}
              fill={color && HEX_COLOR.test(color) ? color : CASSETTE_FALLBACK_STRIPES[index]}
            />
          );
        })}
        <rect x="4" y="4" width="312" height="232" rx="8" fill="none" stroke={edge} />
        <path d="M30 26h260M30 31h260" stroke={ink} opacity="0.45" />
        <rect x="34" y="42" width="252" height="68" rx="16" fill={window} stroke={edge} />
        <rect x="126" y="52" width="68" height="48" rx="4" fill="#544233" />
        {Array.from({ length: 13 }, (_, index) => (
          <path key={index} d={`M${131 + index * 5} 55v42`} stroke="#302924" />
        ))}
        <Reel x={82} radius={28 - ratio * 5} rim={rim} />
        <Reel x={238} radius={23 + ratio * 5} rim={rim} />

        <rect x="24" y="119" width="272" height="62" rx="2" fill={note} />
        {[146, 167].map((y) => (
          <path key={y} d={`M35 ${y}h250`} stroke="#b8b29d" strokeWidth="0.65" />
        ))}
        <g fill="#26352f" className="cassette-handwriting">
          {lines.slice(page * 2, page * 2 + 2).map((line, index) => (
            <text key={index} x="36" y={143 + index * 21}>{line}</text>
          ))}
        </g>
        {pageCount > 1 && (
          <text x="284" y="177" textAnchor="end" fill="#49534b" fontSize="6">
            {page + 1}/{pageCount}
          </text>
        )}

        <path d="M24 196h272" stroke={ink} strokeWidth="4" opacity="0.28" />
        {ratio > 0 && <path d={`M24 196h${272 * ratio}`} stroke={ink} strokeWidth="4" />}
        <g className="cassette-small-print" fill={ink}>
          <text x="24" y="213">{clock(progress)}</text>
          <text x="160" y="213" textAnchor="middle">{status}</text>
          <text x="296" y="213" textAnchor="end">{clock(duration)}</text>
        </g>
        <path d="M89 221h142l10 19H79z" fill={ink} opacity="0.6" />
        {[109, 211].map((x) => (
          <circle key={x} cx={x} cy="231" r="3" fill={background} />
        ))}
        {[[13, 13], [307, 13], [13, 226], [307, 226]].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="4" fill="#d7cdb9" stroke="#3b332a" />
            <path d={`M${x - 2} ${y}h4M${x} ${y - 2}v4`} stroke="#3b332a" />
          </g>
        ))}
      </svg>
    </div>
  );
}
