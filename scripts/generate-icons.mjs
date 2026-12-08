/**
 * generate-icons.mjs – Dependency-free PNG icon generator for the ASHA Saathi PWA.
 *
 * Draws a white microphone on the brand indigo-blue (#1B3B6F) using 4x4 supersampling and
 * writes PNGs to public/icons/. Re-run with: node scripts/generate-icons.mjs
 */

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");
const BG = [0x1b, 0x3b, 0x6f];
const FG = [0xff, 0xff, 0xff];

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Signed-distance helpers in unit space (0..1). */
function sdRoundRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  const ox = Math.max(dx, 0);
  const oy = Math.max(dy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(dx, dy), 0) - r;
}

/** Is (x,y) in unit space part of the microphone glyph? `s` scales the glyph about the centre. */
function inMic(x, y, s) {
  const u = 0.5 + (x - 0.5) / s;
  const v = 0.5 + (y - 0.5) / s;
  // Capsule head
  if (sdRoundRect(u, v, 0.5, 0.4, 0.1, 0.18, 0.1) <= 0) return true;
  // U-shaped holder arc: ring around (0.5, 0.45), lower half only
  const d = Math.hypot(u - 0.5, v - 0.45);
  if (v >= 0.45 && d >= 0.17 && d <= 0.215) return true;
  // Stem
  if (Math.abs(u - 0.5) <= 0.022 && v >= 0.66 && v <= 0.76) return true;
  // Base
  if (sdRoundRect(u, v, 0.5, 0.77, 0.11, 0.022, 0.022) <= 0) return true;
  return false;
}

function render(size, { maskable }) {
  const rgba = Buffer.alloc(size * size * 4);
  const SS = 4;
  const corner = maskable ? 0 : 0.22;
  const glyphScale = maskable ? 0.78 : 1;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let bgCov = 0;
      let fgCov = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS) / size;
          const y = (py + (sy + 0.5) / SS) / size;
          const inBg = corner === 0 || sdRoundRect(x, y, 0.5, 0.5, 0.5, 0.5, corner) <= 0;
          if (!inBg) continue;
          bgCov++;
          if (inMic(x, y, glyphScale)) fgCov++;
        }
      }
      const total = SS * SS;
      const i = (py * size + px) * 4;
      const a = bgCov / total;
      const f = bgCov ? fgCov / bgCov : 0;
      for (let c = 0; c < 3; c++) rgba[i + c] = Math.round(BG[c] * (1 - f) + FG[c] * f);
      rgba[i + 3] = Math.round(a * 255);
    }
  }
  return encodePng(size, rgba);
}

mkdirSync(OUT_DIR, { recursive: true });
const targets = [
  ["icon-192.png", 192, false],
  ["icon-512.png", 512, false],
  ["icon-maskable-512.png", 512, true],
  ["apple-touch-icon.png", 180, true],
];
for (const [name, size, maskable] of targets) {
  writeFileSync(join(OUT_DIR, name), render(size, { maskable }));
  console.log(`wrote public/icons/${name}`);
}
