import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// One-day world news front page, 29 November 2026.
// Draws a 1024x1024 newspaper with six stories, then writes entry.png
// next to this file (or into $MAKEFUN_OUTPUT_DIR when the grader sets it).

const W = 1024;
const H = 1024;
const img = new Uint8Array(W * H * 3);

const PAPER = [250, 245, 236];
const INK = [26, 26, 26];
const SOFT = [96, 90, 78];
const RULE = [178, 168, 150];

function setPx(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = c[0];
  img[i + 1] = c[1];
  img[i + 2] = c[2];
}

function rect(x, y, w, h, c) {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) setPx(xx, yy, c);
  }
}

function hline(x, y, w, c, t = 1) {
  rect(x, y, w, t, c);
}

function vline(x, y, h, c, t = 1) {
  rect(x, y, t, h, c);
}

function circle(cx, cy, r, c) {
  for (let yy = cy - r; yy <= cy + r; yy++) {
    for (let xx = cx - r; xx <= cx + r; xx++) {
      const dx = xx - cx;
      const dy = yy - cy;
      if (dx * dx + dy * dy <= r * r) setPx(xx, yy, c);
    }
  }
}

function ring(cx, cy, r, t, c) {
  for (let yy = cy - r; yy <= cy + r; yy++) {
    for (let xx = cx - r; xx <= cx + r; xx++) {
      const d = Math.sqrt((xx - cx) * (xx - cx) + (yy - cy) * (yy - cy));
      if (d <= r && d >= r - t) setPx(xx, yy, c);
    }
  }
}

function tri(x1, y1, x2, y2, x3, y3, c) {
  const minX = Math.min(x1, x2, x3);
  const maxX = Math.max(x1, x2, x3);
  const minY = Math.min(y1, y2, y3);
  const maxY = Math.max(y1, y2, y3);
  const d = (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((x2 - x) * (y3 - y) - (y2 - y) * (x3 - x)) / d;
      const b = ((x3 - x) * (y1 - y) - (y3 - y) * (x1 - x)) / d;
      if (a >= 0 && b >= 0 && 1 - a - b >= 0) setPx(x, y, c);
    }
  }
}

function line(x1, y1, x2, y2, c, t = 1) {
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);
  const sx = x1 < x2 ? 1 : -1;
  const sy = y1 < y2 ? 1 : -1;
  let err = dx - dy;
  let x = x1;
  let y = y1;
  const half = Math.floor(t / 2);
  for (;;) {
    for (let a = -half; a <= half; a++) {
      for (let b = -half; b <= half; b++) setPx(x + a, y + b, c);
    }
    if (x === x2 && y === y2) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

// ---------- 5x7 bitmap font (own patterns) ----------
const GLYPHS = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####"],
  "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "..#..", ".##.."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", "..#..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", "..#..", ".#..."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
  "/": ["....#", "...#.", "...#.", "..#..", ".#...", ".#...", "#...."],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", "#.##.", "#..##"],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "+": [".....", "..#..", "..#..", ".###.", "..#..", "..#..", "....."],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
};

function glyph(ch, x, y, s, c) {
  const g = GLYPHS[ch];
  if (!g) return;
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      if (g[r][col] === "#") rect(x + col * s, y + r * s, s, s, c);
    }
  }
}

function textW(str, sc) {
  return str.length * 6 * sc - sc;
}

function drawText(str, x, y, sc, c) {
  let cx = x;
  for (const ch of str) {
    glyph(ch, cx, y, sc, c);
    cx += 6 * sc;
  }
}

function wrap(str, maxW, sc) {
  const words = str.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (textW(test, sc) <= maxW) cur = test;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------- PNG encoder (zlib + crc32) ----------
function crc32(buf) {
  let table = crc32.t;
  if (!table) {
    table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
    crc32.t = table;
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePNG() {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(img.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- page ----------
rect(0, 0, W, H, PAPER);
rect(0, 0, W, 5, INK);
rect(0, H - 5, W, 5, INK);
rect(0, 0, 5, H, INK);
rect(W - 5, 0, 5, H, INK);

// masthead
const mast = "WORLD NEWS";
drawText(mast, Math.round((W - textW(mast, 8)) / 2), 30, 8, INK);
hline(24, 100, 976, INK, 3);
const dateLine = "SUNDAY 29 NOVEMBER 2026";
drawText(dateLine, Math.round((W - textW(dateLine, 2)) / 2), 112, 2, INK);
hline(24, 134, 976, INK, 2);

// ---------- panels ----------
const stories = [
  {
    tint: [214, 228, 240],
    accent: [40, 53, 147],
    head: "SPAIN VOTES IN SNAP POLL",
    body: "SNAP GENERAL ELECTION TODAY: 38.7M VOTERS, 350 SEATS, POLLS 09:00-20:00 CET.",
    src: "SOURCE: REUTERS",
    art: "ballot",
  },
  {
    tint: [216, 234, 214],
    accent: [46, 125, 50],
    head: "TAIWAN: KMT WINS, NUCLEAR YES",
    body: "RESULTS OUT EARLY TODAY: KMT TAKES 11 OF 22; NUCLEAR RESTART PASSES 62%.",
    src: "SOURCE: THE ECONOMIST",
    art: "bars",
  },
  {
    tint: [244, 226, 210],
    accent: [150, 60, 30],
    head: "BANGLADESH LOCKDOWN BEGINS",
    body: "AWAMI LEAGUE 2-DAY SHUTDOWN STARTS TODAY; 120 GUARD PLATOONS DEPLOYED.",
    src: "SOURCE: THE BUSINESS STANDARD",
    art: "block",
  },
  {
    tint: [226, 238, 200],
    accent: [104, 142, 40],
    head: "DAVIS CUP FINAL TODAY",
    body: "ITALY HOST SPAIN IN BOLOGNA, 15:00 CET; HOLDERS CHASE 4TH STRAIGHT TITLE.",
    src: "SOURCE: THE HINDU",
    art: "tennis",
  },
  {
    tint: [222, 226, 238],
    accent: [30, 40, 110],
    head: "QATAR GP RACE TODAY",
    body: "RUSSELL ON POLE FOR 57 LAPS TONIGHT; CHAMPION ANTONELLI SECOND.",
    src: "SOURCE: REUTERS",
    art: "flag",
  },
  {
    tint: [232, 224, 242],
    accent: [74, 20, 140],
    head: "MILLIONS HEAD HOME TODAY",
    body: "SUNDAY SET TO BE THE BUSIEST US TRAVEL DAY; TSA MAY SCREEN 3M+ FLYERS.",
    src: "SOURCE: TSA",
    art: "plane",
  },
];

function drawArt(kind, ax, ay, aw, ah, accent) {
  const cx = ax + Math.round(aw / 2);
  const cy = ay + Math.round(ah / 2);
  if (kind === "ballot") {
    rect(cx - 75, cy - 6, 150, 40, accent);
    rect(cx - 38, cy - 13, 76, 8, PAPER);
    rect(cx - 30, cy - 38, 60, 26, [255, 255, 255]);
    line(cx - 22, cy - 27, cx - 10, cy - 18, [46, 125, 50], 4);
    line(cx - 10, cy - 18, cx + 18, cy - 34, [46, 125, 50], 4);
  } else if (kind === "bars") {
    hline(cx - 105, cy + 26, 210, INK, 2);
    rect(cx - 96, cy - 8, 46, 34, accent);
    rect(cx - 22, cy - 24, 46, 50, accent);
    rect(cx + 52, cy + 8, 46, 18, accent);
  } else if (kind === "block") {
    rect(cx - 102, cy - 28, 12, 56, INK);
    rect(cx + 90, cy - 28, 12, 56, INK);
    for (let i = 0; i < 6; i++) {
      rect(cx - 90 + i * 32, cy - 18, 32, 15, i % 2 === 0 ? [178, 34, 34] : [255, 255, 255]);
    }
    rect(cx - 102, cy + 16, 204, 6, INK);
  } else if (kind === "tennis") {
    circle(cx - 52, cy, 32, [196, 214, 90]);
    ring(cx - 52, cy, 32, 3, [120, 140, 40]);
    line(cx - 74, cy - 14, cx - 38, cy + 14, [255, 255, 255], 3);
    ring(cx + 58, cy - 4, 26, 4, INK);
    line(cx + 38, cy - 4, cx + 78, cy - 4, [205, 205, 205], 1);
    line(cx + 58, cy - 24, cx + 58, cy + 16, [205, 205, 205], 1);
    line(cx + 58, cy + 22, cx + 58, cy + 34, INK, 4);
  } else if (kind === "flag") {
    vline(cx - 104, cy - 28, 56, INK, 4);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        rect(cx - 99 + c * 19, cy - 28 + r * 19, 19, 19, (r + c) % 2 === 0 ? INK : [255, 255, 255]);
      }
    }
    rect(cx - 8, cy + 8, 104, 14, [178, 34, 34]);
    tri(cx + 96, cy + 8, cx + 118, cy + 15, cx + 96, cy + 22, [178, 34, 34]);
    rect(cx + 14, cy - 4, 32, 12, INK);
    circle(cx + 16, cy + 26, 10, INK);
    circle(cx + 78, cy + 26, 10, INK);
  } else if (kind === "plane") {
    rect(cx - 98, cy - 7, 190, 16, accent);
    tri(cx + 92, cy - 7, cx + 122, cy + 1, cx + 92, cy + 9, accent);
    tri(cx - 98, cy - 7, cx - 98, cy - 30, cx - 70, cy - 7, accent);
    tri(cx - 20, cy + 9, cx + 20, cy + 32, cx - 48, cy + 9, [30, 40, 120]);
    for (let i = 0; i < 5; i++) rect(cx - 72 + i * 30, cy - 2, 14, 6, [255, 255, 255]);
  }
}

function drawPanel(x, y, w, h, s) {
  rect(x, y, w, h, s.tint);
  rect(x, y, w, 6, s.accent);
  hline(x, y + h - 1, w, RULE, 1);
  vline(x, y, h, RULE, 1);
  vline(x + w - 1, y, h, RULE, 1);
  hline(x, y, w, RULE, 1);
  const headLines = wrap(s.head, w - 32, 2).slice(0, 2);
  let ty = y + 20;
  for (const ln of headLines) {
    drawText(ln, x + 16, ty, 2, INK);
    ty += 17;
  }
  rect(x + 16, ty + 1, 96, 3, s.accent);
  const bodyLines = wrap(s.body, w - 32, 1).slice(0, 3);
  let sy = ty + 8;
  for (const ln of bodyLines) {
    drawText(ln, x + 16, sy, 1, [58, 56, 50]);
    sy += 10;
  }
  const ax = x + 16;
  const ay = y + h - 88;
  const aw = w - 32;
  const ah = 58;
  hline(ax, ay - 6, aw, RULE, 1);
  drawArt(s.art, ax, ay, aw, ah, s.accent);
  drawText(s.src, x + 16, y + h - 20, 1, SOFT);
}

const GX = 24;
const GY = 146;
const PW = 480;
const PH = 260;
const GAPX = 16;
const GAPY = 12;
for (let i = 0; i < 6; i++) {
  const col = i % 2;
  const row = Math.floor(i / 2);
  drawPanel(GX + col * (PW + GAPX), GY + row * (PH + GAPY), PW, PH, stories[i]);
}

// footer
const foot = "SOURCES: REUTERS - THE ECONOMIST - THE BUSINESS STANDARD - THE HINDU - TSA";
drawText(foot, Math.round((W - textW(foot, 1)) / 2), 962, 1, SOFT);

// ---------- write ----------
const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR;
const target = outDir ? join(outDir, "entry.png") : join(here, "entry.png");
writeFileSync(target, encodePNG());
console.log("wrote", target);
