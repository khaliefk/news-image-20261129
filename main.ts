// news-image-20261129 entry program (Node 22, standard library only).
// Draws a newspaper front page summing up the world news of
// Sunday 29 November 2026: six real stories, each with a headline,
// a short summary and its source, and writes it as a 1024x1024 PNG
// to the output directory. Deterministic: the same bytes every run.
//
// Run locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// ---------- colour ----------
type RGB = [number, number, number];
const PAPER: RGB = [246, 241, 230];
const NAVY: RGB = [22, 35, 63];
const GOLD: RGB = [201, 162, 39];
const INK: RGB = [26, 26, 26];
const BODY: RGB = [51, 51, 51];
const GREY: RGB = [102, 102, 102];
const WHITE: RGB = [255, 255, 255];
const RED: RGB = [139, 26, 26];
const BORDER: RGB = [201, 194, 178];

// ---------- framebuffer ----------
const px = new Uint8Array(W * H * 3);
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  x = Math.floor(x); y = Math.floor(y);
  const x0 = Math.max(0, x), y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w), y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    let o = (yy * W + x0) * 3;
    for (let xx = x0; xx < x1; xx++, o += 3) {
      px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2];
    }
  }
}
function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3;
  px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2];
}
function drawLine(x0: number, y0: number, x1: number, y1: number, c: RGB, th = 1): void {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  for (let i = 0; i < 4000; i++) {
    for (let t = 0; t < th; t++) { setPx(x, y + t, c); setPx(x + t, y, c); }
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}
function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let yy = -r; yy <= r; yy++) {
    const half = Math.floor(Math.sqrt(r * r - yy * yy));
    for (let xx = -half; xx <= half; xx++) setPx(cx + xx, cy + yy, c);
  }
}
function fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  const d = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => (x - bx) * (ay - by) - (ax - bx) * (y - by);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const d0 = d(x, y, x0, y0, x1, y1), d1 = d(x, y, x1, y1, x2, y2), d2 = d(x, y, x2, y2, x0, y0);
      const neg = (d0 < 0 || d1 < 0 || d2 < 0), pos = (d0 > 0 || d1 > 0 || d2 > 0);
      if (!(neg && pos)) setPx(x, y, c);
    }
  }
}

// ---------- 5x7 bitmap font ----------
const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#..##', '#.#.#', '##..#', '#...#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '..#..', '..#..', '..#..'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '.##..', '.#...'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.#...'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '(': ['...##', '..#..', '.#...', '.#...', '.#...', '..#..', '...##'],
  ')': ['##...', '..#..', '...#.', '...#.', '...#.', '..#..', '##...'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '#.##.', '#..##'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '&': ['.##..', '#..#.', '#..#.', '.#...', '#.#.#', '#..#.', '.##.#'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
};
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  let cx = Math.round(x);
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] ?? FONT['?']!;
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r]![col] === '#') fillRect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}
// Word-wrap a string to lines fitting maxWidth (at scale), at most maxLines.
function wrapText(s: string, scale: number, maxWidth: number, maxLines: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (textWidth(test, scale) <= maxWidth) { cur = test; continue; }
    if (cur) lines.push(cur);
    cur = w;
    if (lines.length >= maxLines) break;
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines.slice(0, maxLines);
}

// ---------- PNG encoder (zlib deflate + CRC32, stdlib only) ----------
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- the front page ----------
fillRect(0, 0, W, H, PAPER);

// Masthead
fillRect(0, 0, W, 104, NAVY);
const mast = 'WORLD NEWS';
drawText(mast, (W - textWidth(mast, 7)) / 2, 26, 7, WHITE);
fillRect(0, 104, W, 6, GOLD);
const dateline = 'SUNDAY 29 NOVEMBER 2026';
drawText(dateline, (W - textWidth(dateline, 3)) / 2, 124, 3, RED);
const tagline = 'THE DAY IN ONE IMAGE';
drawText(tagline, (W - textWidth(tagline, 2)) / 2, 152, 2, GREY);

type Panel = {
  tint: RGB; accent: RGB;
  headline: string; summary: string; source: string;
  draw: (x: number, y: number, w: number, h: number) => void;
};

const panels: Panel[] = [
  {
    tint: [232, 222, 200], accent: [178, 34, 34],
    headline: 'SPAIN VOTES IN SNAP POLL',
    summary: 'Snap general election: 38.7m voters, 350 seats, polls 09:00-20:00 CET.',
    source: 'Source: Reuters',
    draw: (x, y, w, h) => {
      // ballot box with a slip going in, and a green check
      fillRect(x + 30, y + 22, 150, 46, [178, 34, 34]);
      fillRect(x + 30, y + 22, 150, 12, [255, 205, 0]);
      fillRect(x + 88, y + 8, 34, 22, WHITE);
      drawLine(x + 92, y + 18, x + 100, y + 26, [34, 139, 34], 4);
      drawLine(x + 100, y + 26, x + 118, y + 8, [34, 139, 34], 4);
      drawText('VOTA', x + 210, y + 26, 4, NAVY);
    },
  },
  {
    tint: [204, 228, 222], accent: [0, 105, 92],
    headline: 'TAIWAN: KMT WINS, NUCLEAR YES',
    summary: 'Results out early today: KMT takes 11 of 22; nuclear restart passes 62%.',
    source: 'Source: The Economist',
    draw: (x, y, w, h) => {
      // rising sun over a ballot slip
      fillCircle(x + 70, y + 44, 26, [255, 176, 0]);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        drawLine(x + 70 + Math.cos(a) * 32, y + 44 + Math.sin(a) * 32, x + 70 + Math.cos(a) * 40, y + 44 + Math.sin(a) * 40, [255, 176, 0], 3);
      }
      fillRect(x + 130, y + 16, 120, 56, WHITE);
      fillRect(x + 130, y + 16, 120, 10, [0, 105, 92]);
      drawLine(x + 142, y + 56, x + 152, y + 66, [0, 105, 92], 4);
      drawLine(x + 152, y + 66, x + 168, y + 44, [0, 105, 92], 4);
    },
  },
  {
    tint: [244, 226, 210], accent: [150, 60, 30],
    headline: 'BANGLADESH LOCKDOWN BEGINS',
    summary: 'Awami League 2-day shutdown starts today; 120 guard platoons deployed.',
    source: 'Source: The Business Standard',
    draw: (x, y, w, h) => {
      // roadblock barrier: two posts + striped bar
      fillRect(x + 30, y + 16, 12, 56, [60, 60, 60]);
      fillRect(x + 240, y + 16, 12, 56, [60, 60, 60]);
      for (let i = 0; i < 6; i++) {
        fillRect(x + 30 + i * 35, y + 30, 35, 18, i % 2 === 0 ? [178, 34, 34] : WHITE);
      }
      fillRect(x + 30, y + 66, 222, 6, [60, 60, 60]);
    },
  },
  {
    tint: [214, 232, 196], accent: [46, 125, 50],
    headline: 'DAVIS CUP FINAL TODAY',
    summary: 'Italy host Spain in Bologna, 15:00 CET; holders chase 4th straight title.',
    source: 'Source: The Hindu',
    draw: (x, y, w, h) => {
      // tennis ball with seams
      fillCircle(x + 80, y + 44, 34, [196, 220, 60]);
      drawLine(x + 52, y + 22, x + 66, y + 40, WHITE, 4);
      drawLine(x + 66, y + 40, x + 52, y + 62, WHITE, 4);
      drawLine(x + 108, y + 22, x + 94, y + 40, WHITE, 4);
      drawLine(x + 94, y + 40, x + 108, y + 62, WHITE, 4);
      drawText('FINAL', x + 150, y + 26, 5, [46, 125, 50]);
    },
  },
  {
    tint: [222, 226, 238], accent: [40, 53, 147],
    headline: 'QATAR GP RACE TODAY',
    summary: 'Russell on pole for 57 laps tonight; champion Antonelli second.',
    source: 'Source: Reuters',
    draw: (x, y, w, h) => {
      // checkered flag
      fillRect(x + 28, y + 8, 6, 70, [60, 60, 60]);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          fillRect(x + 34 + c * 16, y + 10 + r * 16, 16, 16, (r + c) % 2 === 0 ? INK : WHITE);
        }
      }
      // race car
      fillRect(x + 130, y + 46, 120, 14, [178, 34, 34]);
      fillTriangle(x + 250, y + 46, x + 272, y + 53, x + 250, y + 60, [178, 34, 34]);
      fillRect(x + 178, y + 36, 30, 12, INK);
      fillRect(x + 122, y + 32, 10, 16, [178, 34, 34]);
      fillCircle(x + 158, y + 62, 10, INK);
      fillCircle(x + 232, y + 62, 10, INK);
    },
  },
  {
    tint: [228, 220, 240], accent: [74, 20, 140],
    headline: 'MILLIONS HEAD HOME TODAY',
    summary: 'Sunday set to be the busiest US travel day; TSA may screen 3m+ flyers.',
    source: 'Source: TSA',
    draw: (x, y, w, h) => {
      // side-view airliner
      fillTriangle(x + 46, y + 40, x + 66, y + 12, x + 76, y + 40, [40, 53, 147]);
      fillRect(x + 40, y + 40, 200, 16, [40, 53, 147]);
      fillTriangle(x + 240, y + 40, x + 268, y + 48, x + 240, y + 56, [40, 53, 147]);
      fillTriangle(x + 36, y + 40, x + 18, y + 48, x + 36, y + 56, [40, 53, 147]);
      fillTriangle(x + 128, y + 52, x + 168, y + 78, x + 108, y + 52, [30, 40, 120]);
      for (let i = 0; i < 5; i++) fillRect(x + 62 + i * 28, y + 44, 14, 6, WHITE);
    },
  },
];

const MX = 24, MY = 170, GW = 16, GH = 14;
const PW = (W - 2 * MX - GW) / 2, PH = 259;
for (let i = 0; i < panels.length; i++) {
  const p = panels[i]!;
  const px0 = MX + (i % 2) * (PW + GW);
  const py0 = MY + Math.floor(i / 2) * (PH + GH);
  fillRect(px0, py0, PW, PH, WHITE);
  // border
  fillRect(px0, py0, PW, 2, BORDER); fillRect(px0, py0 + PH - 2, PW, 2, BORDER);
  fillRect(px0, py0, 2, PH, BORDER); fillRect(px0 + PW - 2, py0, 2, PH, BORDER);
  // illustration strip
  fillRect(px0 + 2, py0 + 2, PW - 4, 88, p.tint);
  fillRect(px0 + 2, py0 + 88, PW - 4, 4, p.accent);
  p.draw(px0 + 2, py0 + 2, PW - 4, 88);
  // headline
  const hl = wrapText(p.headline, 3, PW - 28, 2);
  hl.forEach((line, li) => drawText(line, px0 + 14, py0 + 108 + li * 26, 3, INK));
  // summary
  const sm = wrapText(p.summary, 2, PW - 28, 3);
  sm.forEach((line, li) => drawText(line, px0 + 14, py0 + 108 + hl.length * 26 + 10 + li * 18, 2, BODY));
  // source
  drawText(p.source, px0 + 14, py0 + PH - 26, 2, GREY);
}

// Footer
const foot = 'Sources: Reuters - The Economist - The Business Standard - The Hindu - TSA';
drawText(foot, (W - textWidth(foot, 2)) / 2, 992, 2, GREY);

// ---------- write ----------
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePNG();
writeFileSync(join(outDir, 'entry.png'), png);
console.error(`wrote entry.png: ${png.length} bytes, ${W}x${H}`);
