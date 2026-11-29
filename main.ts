// news-image-20261129 — "Sum up 29 November's world news in one image".
// Node 22+, standard library only, no network, deterministic: it draws a
// newspaper front page for Sunday 29 November 2026 with a pure-Node PNG
// encoder (zlib + hand-rolled CRC32) and a small built-in 5x7 bitmap font.
// Run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

// ---------------------------------------------------------------- canvas

const W = 1024;
const H = 1024;
const px = Buffer.alloc(W * H * 4, 255); // RGBA, opaque

function setPx(x: number, y: number, c: [number, number, number]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
}

function rect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) setPx(i, j, c);
}

function hline(x: number, y: number, w: number, c: [number, number, number], t = 1): void {
  rect(x, y, w, t, c);
}

function vline(x: number, y: number, h: number, c: [number, number, number], t = 1): void {
  rect(x, y, t, h, c);
}

function circle(cx: number, cy: number, r: number, c: [number, number, number]): void {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy <= r * r) setPx(x, y, c);
    }
  }
}

function ring(cx: number, cy: number, r: number, t: number, c: [number, number, number]): void {
  for (let y = cy - r - t; y <= cy + r + t; y++) {
    for (let x = cx - r - t; x <= cx + r + t; x++) {
      const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
      if (d >= r - t / 2 && d <= r + t / 2) setPx(x, y, c);
    }
  }
}

// Filled polygon from a list of [x, y] vertices (scanline fill).
function poly(points: [number, number][], c: [number, number, number]): void {
  let minY = Infinity, maxY = -Infinity;
  for (const [, y] of points) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  for (let y = Math.ceil(minY); y <= maxY; y++) {
    const xs: number[] = [];
    for (let k = 0; k < points.length; k++) {
      const [x1, y1] = points[k]!;
      const [x2, y2] = points[(k + 1) % points.length]!;
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]!); x <= Math.floor(xs[k + 1]!); x++) setPx(x, y, c);
    }
  }
}

// Starburst (explosion) centred at (cx, cy).
function burst(cx: number, cy: number, rOuter: number, rInner: number, spikes: number, c: [number, number, number]): void {
  const pts: [number, number][] = [];
  const n = spikes * 2;
  for (let k = 0; k < n; k++) {
    const r = k % 2 === 0 ? rOuter : rInner;
    const a = (k / n) * Math.PI * 2 - Math.PI / 2;
    pts.push([Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)]);
  }
  poly(pts, c);
}

// ---------------------------------------------------------------- font
// 5x7 bitmap font, uppercase only. Each glyph: 7 rows of 5 bits ('1' = ink).

const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '*': ['00000', '00100', '10101', '01110', '10101', '00100', '00000'],
  '•': ['00000', '00000', '01100', '01100', '01100', '00000', '00000'],
  '—': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '’': ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
};

const CHAR_W = 6; // 5 px glyph + 1 px gap, times scale
const CHAR_H = 7;

function textWidth(s: string, scale: number): number {
  return s.length * CHAR_W * scale - scale;
}

function drawChar(ch: string, x: number, y: number, scale: number, c: [number, number, number]): void {
  const g = FONT[ch] ?? FONT['?']!;
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      if (g[r]![col] === '1') rect(x + col * scale, y + r * scale, scale, scale, c);
    }
  }
}

function drawText(s: string, x: number, y: number, scale: number, c: [number, number, number]): void {
  const up = s.toUpperCase();
  for (let i = 0; i < up.length; i++) drawChar(up[i]!, x + i * CHAR_W * scale, y, scale, c);
}

function drawTextCentered(s: string, cx: number, y: number, scale: number, c: [number, number, number]): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

// Wrap text to lines fitting maxWidth px at the given scale.
function wrap(s: string, scale: number, maxWidth: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const trial = cur === '' ? w : cur + ' ' + w;
    if (textWidth(trial, scale) <= maxWidth) { cur = trial; continue; }
    if (cur !== '') lines.push(cur);
    // A single word too long: hard-split it.
    let rest = w;
    while (textWidth(rest, scale) > maxWidth) {
      const n = Math.floor(maxWidth / (CHAR_W * scale));
      lines.push(rest.slice(0, n));
      rest = rest.slice(n);
    }
    cur = rest;
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

function drawPara(s: string, x: number, y: number, scale: number, maxWidth: number, c: [number, number, number], lineGap = 4): number {
  const lines = wrap(s, scale, maxWidth);
  for (let i = 0; i < lines.length; i++) drawText(lines[i]!, x, y + i * (CHAR_H * scale + lineGap), scale, c);
  return y + lines.length * (CHAR_H * scale + lineGap);
}

// ---------------------------------------------------------------- palette

const CREAM: [number, number, number] = [247, 242, 231];
const PAPER: [number, number, number] = [255, 253, 247];
const INK: [number, number, number] = [26, 26, 26];
const RED: [number, number, number] = [176, 42, 32];
const BLUE: [number, number, number] = [31, 78, 121];
const TEAL: [number, number, number] = [0, 110, 105];
const GOLD: [number, number, number] = [201, 141, 32];
const GREY: [number, number, number] = [110, 108, 100];
const LIGHT: [number, number, number] = [232, 226, 213];
const ORANGE: [number, number, number] = [214, 96, 24];
const GREEN: [number, number, number] = [46, 125, 50];

// ---------------------------------------------------------------- PNG encoder

const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    px.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---------------------------------------------------------------- icons

// Ballot box with a ballot paper sliding in, on a coloured plinth.
function ballotBox(x: number, y: number, s: number, box: [number, number, number], lid: [number, number, number], paper: [number, number, number]): void {
  // paper
  poly([[x + 62 * s, y + 2 * s], [x + 92 * s, y + 2 * s], [x + 86 * s, y + 46 * s], [x + 56 * s, y + 46 * s]], paper);
  rect(x + 64 * s, y + 10 * s, 22 * s, 3 * s, INK);
  rect(x + 64 * s, y + 18 * s, 22 * s, 3 * s, INK);
  rect(x + 64 * s, y + 26 * s, 14 * s, 3 * s, INK);
  // lid + slot
  rect(x + 8 * s, y + 44 * s, 104 * s, 12 * s, lid);
  rect(x + 44 * s, y + 47 * s, 32 * s, 5 * s, INK);
  // box body
  rect(x + 16 * s, y + 56 * s, 88 * s, 62 * s, box);
  rect(x + 16 * s, y + 56 * s, 88 * s, 4 * s, lid);
  // cross mark on the box front
  rect(x + 52 * s, y + 72 * s, 6 * s, 26 * s, PAPER);
  rect(x + 42 * s, y + 82 * s, 26 * s, 6 * s, PAPER);
}

// Small flag on a pole: stripes top-to-bottom.
function flag(x: number, y: number, w: number, h: number, stripes: [number, number, number][]): void {
  vline(x, y, h + 26, INK, 3);
  const sh = Math.floor(h / stripes.length);
  for (let i = 0; i < stripes.length; i++) rect(x + 3, y + i * sh, w, sh, stripes[i]!);
  hline(x + 3, y, w, INK, 1);
  hline(x + 3, y + h - 1, w, INK, 1);
  vline(x + 3, y, h, INK, 1);
  vline(x + 3 + w - 1, y, h, INK, 1);
}

// Quadcopter drone silhouette.
function drone(cx: number, cy: number, s: number): void {
  const arm = INK;
  poly([[cx - 34 * s, cy - 26 * s], [cx + 34 * s, cy + 26 * s], [cx + 28 * s, cy + 32 * s], [cx - 28 * s, cy - 20 * s]], arm);
  poly([[cx + 34 * s, cy - 26 * s], [cx - 34 * s, cy + 26 * s], [cx - 28 * s, cy + 32 * s], [cx + 28 * s, cy - 20 * s]], arm);
  rect(cx - 16 * s, cy - 10 * s, 32 * s, 20 * s, INK);
  for (const [dx, dy] of [[-34, -26], [34, -26], [-34, 26], [34, 26]] as const) {
    rect(cx + dx * s - 16 * s, cy + dy * s - 3 * s, 32 * s, 6 * s, INK);
  }
}

// School building with a flag.
function school(x: number, y: number, s: number): void {
  rect(x, y + 30 * s, 120 * s, 70 * s, BLUE);
  poly([[x - 8 * s, y + 32 * s], [x + 60 * s, y], [x + 128 * s, y + 32 * s]], RED);
  rect(x + 50 * s, y + 62 * s, 20 * s, 38 * s, PAPER);
  for (const wx of [14, 84] as const) {
    rect(x + wx * s, y + 46 * s, 18 * s, 16 * s, PAPER);
    vline(x + (wx + 9) * s, y + 46 * s, 16 * s, BLUE, 2);
    hline(x + wx * s, y + 54 * s, 18 * s, BLUE, 2);
  }
  vline(x + 60 * s, y - 18 * s, 20 * s, INK, 3);
  rect(x + 63 * s, y - 18 * s, 22 * s, 12 * s, GOLD);
}

// Shopping bag with a price tag.
function shopBag(x: number, y: number, s: number): void {
  poly([[x + 14 * s, y + 22 * s], [x + 106 * s, y + 22 * s], [x + 96 * s, y + 104 * s], [x + 24 * s, y + 104 * s]], RED);
  ring(x + 60 * s, y + 26 * s, 20 * s, 5, INK);
  rect(x + 40 * s, y + 8 * s, 40 * s, 20 * s, PAPER);
  rect(x + 30 * s, y + 48 * s, 60 * s, 6 * s, PAPER);
  rect(x + 30 * s, y + 62 * s, 44 * s, 6 * s, PAPER);
}

// Seismograph zigzag (earthquake).
function quakeLine(x: number, y: number, w: number, c: [number, number, number]): void {
  const pts: [number, number][] = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const amp = i >= 5 && i <= 9 ? (i % 2 === 0 ? -16 : 16) : (i % 2 === 0 ? -4 : 4);
    pts.push([x + Math.round((i / steps) * w), y + amp]);
  }
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x1, y1] = pts[i]!;
    const [x2, y2] = pts[i + 1]!;
    const dx = x2 - x1, dy = y2 - y1;
    const n = Math.max(Math.abs(dx), Math.abs(dy));
    for (let k = 0; k <= n; k++) setPx(x1 + Math.round((dx * k) / n), y1 + Math.round((dy * k) / n), c);
    // thicken
    for (let k = 0; k <= n; k++) setPx(x1 + Math.round((dx * k) / n), y1 + Math.round((dy * k) / n) + 1, c);
  }
}

// ---------------------------------------------------------------- layout

const M = 24; // page margin
const CW = W - 2 * M; // 976

function chip(x: number, y: number, label: string, bg: [number, number, number]): number {
  const w = textWidth(label, 2) + 16;
  rect(x, y, w, 26, bg);
  drawText(label, x + 8, y + 6, 2, PAPER);
  return w;
}

function panel(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, PAPER);
  rect(x, y, w, 2, INK);
  rect(x, y + h - 2, w, 2, INK);
  rect(x, y, 2, h, INK);
  rect(x + w - 2, y, 2, h, INK);
}

function drawPage(): void {
  rect(0, 0, W, H, CREAM);

  // ---- masthead
  hline(M, 18, CW, RED, 5);
  drawTextCentered('THE WORLD IN ONE DAY', W / 2, 34, 3, RED);
  drawTextCentered('SUNDAY, 29 NOVEMBER 2026', W / 2, 62, 4, INK);
  drawTextCentered('SIX STORIES THAT DEFINED THE DAY  •  FROM MADRID TO MYANMAR', W / 2, 96, 2, GREY);
  hline(M, 118, CW, INK, 3);

  // ---- lead story: Spain votes
  const LY = 132, LH = 252;
  panel(M, LY, CW, LH);
  // illustration zone (left)
  rect(M + 2, LY + 2, 330, LH - 4, LIGHT);
  vline(M + 332, LY + 2, LH - 4, INK, 2);
  ballotBox(M + 66, LY + 78, 1, RED, [120, 20, 14], PAPER);
  flag(M + 250, LY + 52, 64, 34, [RED, GOLD, RED]);
  drawText('38.6M', M + 96, LY + 196, 3, INK);
  drawText('VOTERS', M + 112, LY + 222, 2, GREY);
  // text zone (right)
  const TX = M + 360;
  chip(TX, LY + 16, 'SPAIN  •  LEAD STORY', RED);
  drawPara('SPAIN VOTES: FAR RIGHT IN SIGHT OF POWER', TX, LY + 54, 4, CW - 360 - 24, INK, 6);
  drawPara(
    'Snap general election: 38.6 million Spaniards choose a new parliament. Polls put the conservative People\u2019s Party ahead, with Vox set to enter national government for the first time since Franco. PM Pedro Sanchez fights to keep his eight-year tenure alive.',
    TX, LY + 132, 2, CW - 360 - 24, INK, 5,
  );

  // ---- row 2: Myanmar + Afghanistan
  const R2Y = 400, R2H = 246;
  const half = Math.floor((CW - 16) / 2);
  // Myanmar
  panel(M, R2Y, half, R2H);
  burst(M + 92, R2Y + 96, 62, 30, 10, ORANGE);
  burst(M + 92, R2Y + 96, 38, 18, 8, RED);
  ring(M + 92, R2Y + 96, 22, 5, PAPER);
  drawText('21', M + 76, R2Y + 176, 4, RED);
  drawText('KILLED', M + 66, R2Y + 208, 2, GREY);
  chip(M + 190, R2Y + 14, 'MYANMAR', INK);
  drawPara('AIRSTRIKES HIT WEDDING, 21 DEAD', M + 190, R2Y + 52, 3, half - 190 - 16, INK, 5);
  drawPara(
    'JETS BOMB A WEDDING IN MOE BYE, SHAN STATE. 21 KILLED, FIVE OF THEM CHILDREN; 60 DIE IN THREE DAYS OF STRIKES.',
    M + 190, R2Y + 140, 2, half - 190 - 16, INK, 5,
  );
  // Afghanistan
  const AX = M + half + 16;
  panel(AX, R2Y, half, R2H);
  school(AX + 30, R2Y + 74, 1);
  burst(AX + 150, R2Y + 62, 26, 12, 8, ORANGE);
  chip(AX + 190, R2Y + 14, 'AFGHANISTAN', INK);
  drawPara('BLAST NEAR SCHOOL KILLS 10', AX + 190, R2Y + 52, 3, half - 190 - 16, INK, 5);
  drawPara(
    'BLAST NEAR A SCHOOL IN KUNAR KILLS 10 AND WOUNDS 110, MOSTLY CHILDREN.',
    AX + 190, R2Y + 116, 2, half - 190 - 16, INK, 5,
  );

  // ---- row 3: Taiwan, Ukraine, Black Friday
  const R3Y = 662, R3H = 232;
  const third = Math.floor((CW - 32) / 3);
  // Taiwan
  panel(M, R3Y, third, R3H);
  chip(M + 14, R3Y + 12, 'TAIWAN', TEAL);
  ballotBox(M + 96, R3Y + 52, 1, TEAL, [0, 70, 66], PAPER);
  drawPara('DPP GAINS IN LOCAL VOTE, KMT KEEPS TAIPEI', M + 14, R3Y + 178, 2, third - 28, INK, 4);
  // Ukraine
  const UX = M + third + 16;
  panel(UX, R3Y, third, R3H);
  chip(UX + 14, R3Y + 12, 'UKRAINE', BLUE);
  drone(UX + 154, R3Y + 100, 1);
  drawPara('DRONES HIT BOTH SIDES: 10 CIVILIANS DEAD', UX + 14, R3Y + 178, 2, third - 28, INK, 4);
  // Black Friday
  const BX = M + 2 * (third + 16);
  panel(BX, R3Y, third, R3H);
  chip(BX + 14, R3Y + 12, 'USA  •  SHOPPING', GOLD);
  shopBag(BX + 104, R3Y + 44, 1);
  drawText('$13.1BN', BX + 14, R3Y + 164, 3, INK);
  drawPara('BLACK FRIDAY ONLINE SPEND HITS RECORD', BX + 14, R3Y + 194, 2, third - 28, INK, 4);

  // ---- ticker strip: two more stories
  const TY = 910;
  rect(M, TY, CW, 62, INK);
  drawText('ALSO TODAY: IRAN SAYS IT DOWNED A DRONE OVER THE STRAIT OF HORMUZ', M + 14, TY + 10, 2, PAPER);
  drawText('M5.0 QUAKE SHAKES LOS ANGELES — NO MAJOR DAMAGE', M + 14, TY + 36, 2, GOLD);
  quakeLine(M + 700, TY + 40, 220, GOLD);

  // ---- footer
  drawTextCentered('SOURCES: REUTERS  •  AFP  •  BBC  •  AL JAZEERA  •  ANI  —  REPORTED 29 NOVEMBER 2026', W / 2, 986, 2, GREY);
}

drawPage();

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), encodePNG());
