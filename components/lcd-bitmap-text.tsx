import { memo, type ReactNode } from "react";
import { GFX_COLUMNS, HAND_GLYPHS } from "@/lib/lcd-fonts";
import { lcdAscii, lcdTitle, lcdTruncate } from "@/lib/lcd-pixels";

function bitsPath(
  width: number,
  height: number,
  bit: (x: number, y: number) => boolean,
) {
  let path = "";
  for (let y = 0; y < height; y++) {
    let x = 0;
    while (x < width) {
      if (!bit(x, y)) {
        x++;
        continue;
      }
      const start = x++;
      while (x < width && bit(x, y)) x++;
      path += `M${start} ${y}h${x - start}v1H${start}z`;
    }
  }
  return path;
}

function bytes(hex: string) {
  return (hex.match(/../g) || []).map((value) => parseInt(value, 16));
}

const standard = GFX_COLUMNS.map((hex) => {
  const columns = bytes(hex);
  return bitsPath(5, 8, (x, y) => Boolean(columns[x] & (1 << y)));
});

const handwritten = HAND_GLYPHS.map(([width, height, advance, x, y, hex]) => {
  const data = bytes(hex);
  const path = bitsPath(width, height, (col, row) => {
    const index = row * width + col;
    return Boolean(data[Math.floor(index / 8)] & (0x80 >> (index % 8)));
  });
  return { advance, x, y, path };
});

function glyphIndex(character: string) {
  const index = character.charCodeAt(0) - 32;
  return index >= 0 && index < standard.length ? index : "?".charCodeAt(0) - 32;
}

type TextProps = {
  value: string;
  x: number;
  y: number;
  color: string;
  size?: number;
  columns?: number;
  hand?: boolean;
};

export const BitmapText = memo(function BitmapText({
  value,
  x,
  y,
  color,
  size = 1,
  columns,
  hand = false,
}: TextProps) {
  let cursor = 0;
  const text = columns === undefined ? lcdAscii(value) : lcdTruncate(value, columns);
  const paths: ReactNode[] = [];
  for (const character of text) {
    const index = glyphIndex(character);
    const glyph = hand ? handwritten[index] : { advance: 6, x: 0, y: 0, path: standard[index] };
    if (glyph.path) {
      paths.push(
        <path key={cursor} d={glyph.path} transform={`translate(${cursor + glyph.x} ${glyph.y})`} />,
      );
    }
    cursor += glyph.advance;
  }
  return (
    <g fill={color} transform={`translate(${x} ${y}) scale(${size})`} aria-hidden="true">
      {paths}
    </g>
  );
});

export function BitmapTitle({
  value,
  y,
  color,
  preferred,
}: {
  value: string;
  y: number;
  color: string;
  preferred: 1 | 2;
}) {
  const { rows, size } = lcdTitle(value, preferred);
  return rows.map((row, i) => (
    <BitmapText key={i} value={row} x={12} y={y + i * (8 * size + 3)} size={size} color={color} />
  ));
}
