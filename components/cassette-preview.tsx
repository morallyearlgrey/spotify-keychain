"use client";

import { useState } from "react";
import type { Playback } from "@/lib/types";
import {
  CASSETTE_FALLBACK_STRIPES,
  cassetteBackground,
  cassetteLabel,
  labelLines,
} from "@/lib/cassette";
import { HEX_COLOR } from "@/lib/display-theme";
import { lcdColor, lcdLuminance, lcdProgress, mix565, rgb565 } from "@/lib/lcd-pixels";
import { clock } from "@/lib/validation";
import { BitmapText } from "./lcd-bitmap-text";

function Reel({
  x,
  radius,
  rim,
  tape,
  note,
  window,
}: {
  x: number;
  radius: number;
  rim: string;
  tape: string;
  note: string;
  window: string;
}) {
  return (
    <g>
      {/* Each hardware reel is rendered on a 60×60 canvas. */}
      <rect x={x - 30} y={46} width={60} height={60} fill={window} />
      <circle cx={x} cy={76} r={radius} fill={tape} stroke={rim} />
      <circle cx={x} cy={76} r={radius - 3} fill="none" stroke={rim} />
      <circle cx={x} cy={76} r={21} fill={rim} />
      <circle cx={x} cy={76} r={17} fill={note} />
      <circle cx={x} cy={76} r={12} fill={window} />
      <g className="cassette-reel" style={{ transformOrigin: `${x}px 76px` }} fill={note}>
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <path key={angle} d={`M${x - 2} 62h4v5h-4Z`} transform={`rotate(${angle} ${x} 76)`} />
        ))}
      </g>
    </g>
  );
}

function Outline({
  x,
  y,
  width,
  height,
  radius,
  color,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  color: string;
}) {
  return (
    <rect
      x={x + 0.5}
      y={y + 0.5}
      width={width - 1}
      height={height - 1}
      rx={radius}
      fill="none"
      stroke={color}
    />
  );
}

export function CassettePreview({
  playback,
  stale,
  now,
}: {
  playback?: Playback | null;
  stale: boolean;
  now: number;
}) {
  const [started] = useState(() => Date.now());
  const background = rgb565(cassetteBackground(playback?.background_color));
  const panel = mix565(background, 0, 25);
  const ink = lcdLuminance(panel) > 0.179 ? "#000000" : "#ffffff";
  const edge565 = mix565(background, 0, 53);
  const note565 = mix565(background, 0xffdd, 82);
  const edge = lcdColor(edge565);
  const note = lcdColor(note565);
  const window = lcdColor(mix565(background, 0, 86));
  const tape = lcdColor(mix565(background, 0x5246, 61));
  const rim = lcdColor(mix565(background, 0xef3b, 48));
  const duration = playback?.duration_ms || 0;
  const elapsed = playback ? lcdProgress(playback, now) : 0;
  const bar = duration ? Math.floor((elapsed * 272) / duration) : 0;
  const reelStep = duration ? Math.floor((elapsed * 5) / duration) : 0;
  const label = cassetteLabel(playback?.title || "", playback?.artist || "");
  const lines = labelLines(label, 248);
  const pageCount = Math.ceil(lines.length / 2);
  const page = Math.floor(Math.max(0, now - started) / 4000) % pageCount;
  const playing = Boolean(playback?.is_playing) && !stale;
  const status = stale ? "OFFLINE" : !playback?.track_id ? "READY" : playing ? "PLAYING" : "PAUSED";
  const pageLabel = `${page + 1}/${pageCount}`;
  const totalLabel = clock(duration);

  return (
    <svg
      className="lcd-bitmap cassette-screen"
      data-lcd-mode="cassette"
      data-playing={playing}
      viewBox="0 0 320 240"
      role="img"
      aria-label={`LCD preview. Cassette display. ${label}. ${status.toLowerCase()}.`}
    >
      <rect width={320} height={240} fill={lcdColor(background)} />
      {[0, 1, 2].map((index) => {
        const x = 266 + index * 15;
        const color = playback?.cassette_stripes?.[index];
        const stripe = color && HEX_COLOR.test(color) ? color : CASSETTE_FALLBACK_STRIPES[index];
        return <path key={index} d={`M${x} 0h15l-120 240h-15Z`} fill={lcdColor(rgb565(stripe))} />;
      })}
      <Outline x={2} y={2} width={316} height={236} radius={9} color={edge} />
      <Outline x={6} y={6} width={308} height={228} radius={7} color={rim} />
      {[18, 22, 26, 30].map((y) => (
        <rect key={y} x={29} y={y} width={166} height={1} fill={edge} />
      ))}
      {[[13, 13], [307, 13], [13, 226], [307, 226]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={4} fill={edge} stroke={rim} />
          <rect x={x - 2} y={y} width={5} height={1} fill={rim} />
          <rect x={x} y={y - 2} width={1} height={5} fill={rim} />
        </g>
      ))}

      <rect x={34} y={42} width={252} height={68} rx={16} fill={window} />
      <Outline x={34} y={42} width={252} height={68} radius={16} color={edge} />
      <Outline x={37} y={45} width={246} height={62} radius={15} color={rim} />
      <rect x={115} y={54} width={90} height={44} rx={3} fill={tape} />
      <Outline x={115} y={54} width={90} height={44} radius={3} color={edge} />
      {Array.from({ length: 28 }, (_, index) => (
        <rect key={index} x={120 + index * 3} y={59} width={1} height={34} fill={edge} />
      ))}
      <rect x={124} y={76} width={72} height={1} fill={rim} />
      <Reel x={82} radius={28 - reelStep} rim={rim} tape={tape} window={window} note={note} />
      <Reel x={238} radius={23 + reelStep} rim={rim} tape={tape} window={window} note={note} />

      <rect x={24} y={119} width={272} height={62} rx={3} fill={note} />
      <Outline x={24} y={119} width={272} height={62} radius={3} color={edge} />
      {[145, 166].map((y) => (
        <rect key={y} x={32} y={y} width={256} height={1} fill={lcdColor(mix565(note565, edge565, 34))} />
      ))}
      {lines.slice(page * 2, page * 2 + 2).map((line, i) => (
        <BitmapText key={i} value={line} x={34} y={143 + i * 21} color={lcdColor(0x2144)} hand />
      ))}
      {pageCount > 1 && (
        <BitmapText value={pageLabel} x={289 - pageLabel.length * 6} y={171} color={lcdColor(0x4a69)} />
      )}

      <rect x={18} y={187} width={284} height={31} rx={4} fill={lcdColor(panel)} />
      <rect x={24} y={194} width={272} height={4} fill={edge} />
      {bar > 0 && <rect data-lcd-progress x={24} y={194} width={bar} height={4} fill={ink} />}
      <g aria-hidden="true" data-lcd-elapsed={clock(elapsed)}>
        <BitmapText value={clock(elapsed)} x={24} y={205} color={ink} />
        <BitmapText value={status} x={160 - status.length * 3} y={205} color={ink} />
        <BitmapText value={totalLabel} x={296 - totalLabel.length * 6} y={205} color={ink} />
      </g>
      <path d="M84 239 96 220H224L236 239Z" fill={edge} />
      <rect x={96} y={220} width={128} height={1} fill={rim} />
      {[111, 139, 181, 209].map((x) => (
        <circle key={x} cx={x} cy={231} r={3} fill={window} />
      ))}
    </svg>
  );
}
