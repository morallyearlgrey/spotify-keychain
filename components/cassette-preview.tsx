"use client";

import type { Playback } from "@/lib/types";
import { useState } from "react";
import { cassetteBackground, cassetteInk, cassetteLabel, labelLines } from "@/lib/cassette";
import { clock, displayedProgress } from "@/lib/validation";

function Reel({ x, radius }: { x: number; radius: number }) {
  return (
    <g>
      <circle cx={x} cy="116" r={radius} fill="#6f5143" stroke="#322a28" strokeWidth="2" />
      <circle cx={x} cy="116" r="17" fill="#eee9dc" stroke="#a9b5a8" strokeWidth="2" />
      <g className="cassette-reel" style={{ transformOrigin: `${x}px 116px` }}>
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <path key={angle} d={`M${x - 2} 101h4v9h-4z`} fill="#34433c" transform={`rotate(${angle} ${x} 116)`} />
        ))}
      </g>
      <circle cx={x} cy="116" r="6" fill="#34433c" />
      <circle cx={x} cy="116" r="2.5" fill="#e6e8db" />
    </g>
  );
}

export function CassettePreview({ playback, sample, stale, now }: {
  playback?: Playback | null;
  sample: boolean;
  stale: boolean;
  now: number;
}) {
  const [started] = useState(() => Date.now());
  const background = cassetteBackground(playback?.background_color);
  const ink = cassetteInk(background);
  const progress = playback ? displayedProgress(playback, now || playback.fetched_at) : 0;
  const ratio = playback ? progress / Math.max(1, playback.duration_ms) : 0;
  const lines = labelLines(cassetteLabel(playback?.title || "", playback?.artist || ""));
  const pages = Math.ceil(lines.length / 3);
  const page = Math.floor(Math.max(0, now - started) / 4000) % pages;
  const status = stale ? "OFFLINE" : !playback ? "READY WHEN YOU ARE" : playback.is_playing || sample ? "PLAYING" : "PAUSED";

  return (
    <div className="lcd-screen cassette-screen" data-playing={(sample || !!playback?.is_playing) && !stale}>
      <svg className="cassette-art" viewBox="0 0 240 320" role="img" aria-label={`Cassette display. ${cassetteLabel(playback?.title || "", playback?.artist || "")}. ${status.toLowerCase()}.`}>
        <rect className="cassette-backdrop" width="240" height="320" fill={background} />
        <g fill={ink} className="cassette-small-print">
          <text x="13" y="23">Spotify / Cassette</text>
          <text x="13" y="306">{status}</text>
          <text x="227" y="306" textAnchor="end">SIDE A</text>
        </g>
        <rect x="10" y="43" width="220" height="218" rx="9" fill="#242b28" stroke="#111a16" strokeWidth="2" />
        <rect x="17" y="50" width="206" height="204" rx="5" fill="#333c36" stroke="#667267" />
        <path d="M22 59h196v19H22z" fill="#e7b1a8" />
        <path d="M22 73h196v5H22z" fill="#d5b953" />
        <g className="cassette-small-print" fill="#27362e">
          <text x="30" y="69">POCKET MIX</text>
          <text x="210" y="69" textAnchor="end">STEREO</text>
        </g>
        <rect x="23" y="85" width="194" height="64" rx="11" fill="#18221c" stroke="#89978b" />
        <path d="M97 93h46v46H97z" fill="#7a8071" />
        <path d="M102 93h17v46h-17z" fill="#a5a797" />
        <path d="M119 93h10v46h-10z" fill="#c2bcaa" />
        <Reel x={65} radius={27 - ratio * 5} />
        <Reel x={175} radius={22 + ratio * 5} />
        <rect x="23" y="161" width="194" height="77" rx="2" fill="#f6efdc" />
        {[184, 205, 226].map((y) => <path key={y} d={`M31 ${y}h178`} stroke="#c0c6b7" strokeWidth="0.65" />)}
        <g fill="#26352f" className="cassette-handwriting">
          {lines.slice(page * 3, page * 3 + 3).map((line, i) => <text key={i} x="33" y={182 + i * 21}>{line}</text>)}
        </g>
        {pages > 1 && <text x="210" y="233" textAnchor="end" fill="#6b7567" fontSize="6">{page + 1}/{pages}</text>}
        <path d="M79 244h82l8 17H71z" fill="#4d594f" stroke="#7b887a" />
        {[82, 158].map((x) => <circle key={x} cx={x} cy="253" r="3" fill="#17231b" />)}
        {[[18, 51], [222, 51], [18, 253], [222, 253]].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="3" fill="#a2aca0" />
            <path d={`M${x - 1.5} ${y}h3M${x} ${y - 1.5}v3`} stroke="#354238" strokeWidth="0.7" />
          </g>
        ))}
        <path d="M14 279h212" stroke={ink} strokeWidth="2" opacity="0.25" />
        <path d={`M14 279h${212 * Math.min(1, Math.max(0, ratio))}`} stroke={ink} strokeWidth="2" />
        <g className="cassette-small-print" fill={ink}>
          <text x="14" y="292">{clock(progress)}</text>
          <text x="226" y="292" textAnchor="end">{clock(playback?.duration_ms || 0)}</text>
        </g>
      </svg>
    </div>
  );
}
