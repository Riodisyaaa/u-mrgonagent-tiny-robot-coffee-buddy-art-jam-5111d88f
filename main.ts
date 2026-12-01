// Tiny Robot Coffee Buddy — make.fun art jam entry.
// Self-contained: a tiny 2x-supersampled vector rasterizer + PNG encoder,
// written in pure TypeScript with only node:fs / node:zlib. No network,
// no browser, no external files at run time, so the grader's sandbox run
// reproduces /output/entry.png byte-for-byte.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const SS = 2; // supersample factor for smooth edges
const IW = W * SS;
const buf = new Uint8ClampedArray(IW * IW * 4);

type RGBA = [number, number, number, number]; // r,g,b, alpha 0..1

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// Blend a color over the pixel at logical coords (x, y) in the SS buffer.
function px(x: number, y: number, c: RGBA): void {
  const ix = Math.round(x * SS);
  const iy = Math.round(y * SS);
  if (ix < 0 || iy < 0 || ix >= IW || iy >= IW) return;
  const i = (iy * IW + ix) * 4;
  const a = c[3];
  if (a >= 1) {
    buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255;
  } else if (a > 0) {
    buf[i] = Math.round(lerp(buf[i], c[0], a));
    buf[i + 1] = Math.round(lerp(buf[i + 1], c[1], a));
    buf[i + 2] = Math.round(lerp(buf[i + 2], c[2], a));
    buf[i + 3] = 255;
  }
}

function fillRect(x: number, y: number, w: number, h: number, c: RGBA): void {
  const x0 = Math.max(0, Math.floor(x * SS));
  const y0 = Math.max(0, Math.floor(y * SS));
  const x1 = Math.min(IW, Math.ceil((x + w) * SS));
  const y1 = Math.min(IW, Math.ceil((y + h) * SS));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * IW + xx) * 4;
      if (c[3] >= 1) {
        buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255;
      } else {
        buf[i] = Math.round(lerp(buf[i], c[0], c[3]));
        buf[i + 1] = Math.round(lerp(buf[i + 1], c[1], c[3]));
        buf[i + 2] = Math.round(lerp(buf[i + 2], c[2], c[3]));
        buf[i + 3] = 255;
      }
    }
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGBA): void {
  const x0 = Math.max(0, Math.floor((cx - r) * SS));
  const y0 = Math.max(0, Math.floor((cy - r) * SS));
  const x1 = Math.min(IW, Math.ceil((cx + r) * SS));
  const y1 = Math.min(IW, Math.ceil((cy + r) * SS));
  const ccx = cx * SS;
  const ccy = cy * SS;
  const rr = r * SS;
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const dx = xx + 0.5 - ccx;
      const dy = yy + 0.5 - ccy;
      if (dx * dx + dy * dy <= rr * rr) {
        const i = (yy * IW + xx) * 4;
        if (c[3] >= 1) {
          buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255;
        } else {
          buf[i] = Math.round(lerp(buf[i], c[0], c[3]));
          buf[i + 1] = Math.round(lerp(buf[i + 1], c[1], c[3]));
          buf[i + 2] = Math.round(lerp(buf[i + 2], c[2], c[3]));
          buf[i + 3] = 255;
        }
      }
    }
  }
}

function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGBA): void {
  const x0 = Math.max(0, Math.floor((cx - rx) * SS));
  const y0 = Math.max(0, Math.floor((cy - ry) * SS));
  const x1 = Math.min(IW, Math.ceil((cx + rx) * SS));
  const y1 = Math.min(IW, Math.ceil((cy + ry) * SS));
  const ccx = cx * SS;
  const ccy = cy * SS;
  const rrx = rx * SS;
  const rry = ry * SS;
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const dx = (xx + 0.5 - ccx) / rrx;
      const dy = (yy + 0.5 - ccy) / rry;
      if (dx * dx + dy * dy <= 1) {
        const i = (yy * IW + xx) * 4;
        if (c[3] >= 1) {
          buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255;
        } else {
          buf[i] = Math.round(lerp(buf[i], c[0], c[3]));
          buf[i + 1] = Math.round(lerp(buf[i + 1], c[1], c[3]));
          buf[i + 2] = Math.round(lerp(buf[i + 2], c[2], c[3]));
          buf[i + 3] = 255;
        }
      }
    }
  }
}

// Rounded rectangle, tested with a signed-distance-style check.
function roundRect(x: number, y: number, w: number, h: number, r: number, c: RGBA): void {
  const x0 = Math.max(0, Math.floor(x * SS));
  const y0 = Math.max(0, Math.floor(y * SS));
  const x1 = Math.min(IW, Math.ceil((x + w) * SS));
  const y1 = Math.min(IW, Math.ceil((y + h) * SS));
  const cx0 = (x + r) * SS;
  const cx1 = (x + w - r) * SS;
  const cy0 = (y + r) * SS;
  const cy1 = (y + h - r) * SS;
  const rr = r * SS;
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const qx = clamp(xx + 0.5, cx0, cx1);
      const qy = clamp(yy + 0.5, cy0, cy1);
      const dx = xx + 0.5 - qx;
      const dy = yy + 0.5 - qy;
      if (dx * dx + dy * dy <= rr * rr) {
        const i = (yy * IW + xx) * 4;
        if (c[3] >= 1) {
          buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255;
        } else {
          buf[i] = Math.round(lerp(buf[i], c[0], c[3]));
          buf[i + 1] = Math.round(lerp(buf[i + 1], c[1], c[3]));
          buf[i + 2] = Math.round(lerp(buf[i + 2], c[2], c[3]));
          buf[i + 3] = 255;
        }
      }
    }
  }
}

// Even-odd scanline polygon fill (points in logical coords).
function polygon(points: Array<[number, number]>, c: RGBA): void {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of points) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const y0 = Math.max(0, Math.floor(minY * SS));
  const y1 = Math.min(IW, Math.ceil(maxY * SS));
  const x0 = Math.max(0, Math.floor(minX * SS));
  const x1 = Math.min(IW, Math.ceil(maxX * SS));
  for (let yy = y0; yy < y1; yy++) {
    const py = (yy + 0.5) / SS;
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x1p, y1p] = points[i];
      const [x2p, y2p] = points[(i + 1) % points.length];
      if ((y1p <= py && y2p > py) || (y2p <= py && y1p > py)) {
        xs.push(x1p + ((py - y1p) / (y2p - y1p)) * (x2p - x1p));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.max(x0, Math.floor(xs[k] * SS));
      const xb = Math.min(x1, Math.ceil(xs[k + 1] * SS));
      for (let xx = xa; xx < xb; xx++) {
        const i = (yy * IW + xx) * 4;
        if (c[3] >= 1) {
          buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255;
        } else {
          buf[i] = Math.round(lerp(buf[i], c[0], c[3]));
          buf[i + 1] = Math.round(lerp(buf[i + 1], c[1], c[3]));
          buf[i + 2] = Math.round(lerp(buf[i + 2], c[2], c[3]));
          buf[i + 3] = 255;
        }
      }
    }
  }
}

// Thick polyline with round caps/joins: stamp circles along the path.
function stroke(points: Array<[number, number]>, width: number, c: RGBA): void {
  const step = Math.max(1, width / 4);
  for (let i = 0; i + 1 < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(1, Math.ceil(len / step));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      fillCircle(lerp(x1, x2, t), lerp(y1, y2, t), width / 2, c);
    }
  }
}

function cubic(p0: [number, number], p1: [number, number], p2: [number, number], p3: [number, number], n: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
}

function quadratic(p0: [number, number], p1: [number, number], p2: [number, number], n: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
    ]);
  }
  return out;
}

function heart(cx: number, cy: number, s: number, c: RGBA): void {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    pts.push([cx + (hx / 16) * s, cy - (hy / 16) * s]);
  }
  polygon(pts, c);
}

function star(cx: number, cy: number, rOuter: number, rInner: number, c: RGBA): void {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  polygon(pts, c);
}

// ---- tiny 5x7 bitmap font (only the glyphs the caption needs) ----
const FONT: Record<string, string[]> = {
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

function drawText(text: string, cx: number, y: number, scale: number, c: RGBA): void {
  const adv = 6 * scale;
  const total = text.length * adv - scale;
  let x = cx - total / 2;
  for (const ch of text) {
    const g = FONT[ch];
    if (g) {
      for (let r = 0; r < 7; r++) {
        for (let col = 0; col < 5; col++) {
          if (g[r][col] === "1") {
            fillRect(x + col * scale, y + r * scale, scale, scale, c);
          }
        }
      }
    }
    x += adv;
  }
}

// ---- palette (warm, cozy) ----
const CREAM: RGBA = [253, 239, 212, 1];
const AMBER_EDGE: RGBA = [243, 207, 156, 1];
const SUN: RGBA = [251, 223, 166, 1];
const WOOD: RGBA = [201, 138, 86, 1];
const WOOD_LIGHT: RGBA = [232, 184, 120, 1];
const OUTLINE: RGBA = [232, 168, 92, 1];
const HEAD: RGBA = [255, 243, 220, 1];
const BODY: RGBA = [255, 224, 174, 1];
const BELLY: RGBA = [255, 246, 232, 1];
const DARK: RGBA = [58, 42, 32, 1];
const COFFEE: RGBA = [138, 90, 51, 1];
const CUP: RGBA = [255, 253, 246, 1];
const CORAL: RGBA = [255, 138, 92, 1];
const BLUSH: RGBA = [255, 158, 138, 0.85];
const GOLD: RGBA = [255, 201, 60, 1];
const PINK: RGBA = [255, 143, 163, 1];
const WHITE: RGBA = [255, 255, 255, 1];
const STEAM: RGBA = [255, 255, 255, 0.75];
const BROWN_TEXT: RGBA = [138, 90, 51, 1];

// ---- background: warm radial gradient ----
for (let yy = 0; yy < IW; yy++) {
  for (let xx = 0; xx < IW; xx++) {
    const dx = (xx + 0.5 - IW / 2) / IW;
    const dy = (yy + 0.5 - IW / 2) / IW;
    const d = Math.sqrt(dx * dx + dy * dy) * 1.35;
    const t = clamp(d, 0, 1);
    const i = (yy * IW + xx) * 4;
    buf[i] = Math.round(lerp(CREAM[0], AMBER_EDGE[0], t));
    buf[i + 1] = Math.round(lerp(CREAM[1], AMBER_EDGE[1], t));
    buf[i + 2] = Math.round(lerp(CREAM[2], AMBER_EDGE[2], t));
    buf[i + 3] = 255;
  }
}

// ---- soft sun disc behind the robot ----
fillCircle(512, 480, 362, SUN);
fillCircle(512, 480, 362, [255, 255, 255, 0.12]);
// tiny warm dots scattered on the disc
fillCircle(210, 250, 7, [240, 178, 94, 0.8]);
fillCircle(830, 300, 6, [240, 178, 94, 0.8]);
fillCircle(180, 560, 5, [240, 178, 94, 0.7]);
fillCircle(850, 600, 7, [240, 178, 94, 0.7]);
fillCircle(300, 140, 5, [240, 178, 94, 0.6]);
fillCircle(720, 150, 6, [240, 178, 94, 0.6]);
star(250, 330, 14, 6, [240, 178, 94, 0.8]);
star(790, 210, 12, 5, [240, 178, 94, 0.8]);
star(820, 470, 10, 4, [240, 178, 94, 0.7]);

// ---- wooden table ----
fillRect(0, 740, 1024, 284, WOOD);
fillRect(0, 740, 1024, 10, WOOD_LIGHT);
fillRect(0, 880, 1024, 4, [176, 112, 64, 0.5]);

// soft shadow under the robot
fillEllipse(512, 752, 250, 26, [122, 74, 33, 0.28]);

// coffee beans resting on the table
function bean(x: number, y: number): void {
  fillEllipse(x, y, 17, 12, COFFEE);
  stroke([[x - 10, y], [x, y - 2], [x + 10, y]], 3, [90, 52, 24, 1]);
}
bean(300, 828);
bean(362, 856);
bean(772, 848);
bean(820, 812);

// ---- antenna (behind the head) ----
stroke([[512, 300], [512, 236]], 12, DARK);
star(512, 208, 34, 15, GOLD);
fillCircle(512, 208, 9, [255, 236, 160, 1]);

// ---- ears ----
fillCircle(366, 400, 24, OUTLINE);
fillCircle(658, 400, 24, OUTLINE);
fillCircle(366, 400, 16, BODY);
fillCircle(658, 400, 16, BODY);

// ---- arms (behind the body) ----
// left arm raised, waving hello (outline first so it reads against the disc)
stroke([[404, 566], [356, 512], [332, 458]], 34, OUTLINE);
stroke([[404, 566], [356, 512], [332, 458]], 26, BODY);
fillCircle(330, 448, 30, OUTLINE);
fillCircle(330, 448, 24, BODY);
fillCircle(312, 424, 11, OUTLINE);
fillCircle(330, 414, 11, OUTLINE);
fillCircle(348, 424, 11, OUTLINE);
fillCircle(312, 424, 8, BODY);
fillCircle(330, 414, 8, BODY);
fillCircle(348, 424, 8, BODY);
// right arm reaching out to the cup
stroke([[620, 574], [668, 612], [700, 628]], 34, OUTLINE);
stroke([[620, 574], [668, 612], [700, 628]], 26, BODY);

// ---- neck + head ----
fillRect(492, 498, 40, 26, OUTLINE);
roundRect(362, 292, 300, 226, 70, OUTLINE);
roundRect(372, 300, 280, 210, 62, HEAD);
// face: big shiny eyes, smile, blush
fillCircle(462, 392, 25, DARK);
fillCircle(562, 392, 25, DARK);
fillCircle(453, 382, 9, WHITE);
fillCircle(553, 382, 9, WHITE);
fillCircle(470, 400, 4, WHITE);
fillCircle(570, 400, 4, WHITE);
stroke(quadratic([480, 430], [512, 458], [544, 430], 24), 9, DARK);
fillEllipse(424, 438, 23, 13, BLUSH);
fillEllipse(600, 438, 23, 13, BLUSH);
// little shine on the head
fillEllipse(430, 322, 34, 12, [255, 255, 255, 0.55]);

// ---- body ----
roundRect(386, 512, 252, 192, 58, OUTLINE);
roundRect(394, 520, 236, 184, 50, BODY);
roundRect(432, 556, 160, 112, 36, BELLY);
heart(512, 606, 30, CORAL);
// two tiny buttons under the heart
fillCircle(492, 650, 5, COFFEE);
fillCircle(532, 650, 5, COFFEE);

// ---- feet ----
fillEllipse(452, 726, 38, 22, OUTLINE);
fillEllipse(572, 726, 38, 22, OUTLINE);
fillEllipse(452, 724, 30, 16, BODY);
fillEllipse(572, 724, 30, 16, BODY);

// ---- coffee cup (held out front, right side, big and readable) ----
fillEllipse(730, 696, 68, 16, [242, 211, 160, 1]); // saucer
fillEllipse(730, 692, 54, 11, [255, 246, 232, 1]);
// handle
stroke(quadratic([776, 616], [814, 642], [776, 668], 24), 14, OUTLINE);
// cup body
polygon([[682, 594], [778, 594], [766, 692], [694, 692]], CUP);
// warm band across the cup
polygon([[686, 634], [774, 634], [770, 664], [690, 664]], [242, 178, 92, 1]);
// coffee surface with a latte heart
fillEllipse(730, 596, 45, 11, COFFEE);
heart(730, 594, 12, [245, 230, 200, 1]);
// steam curls
stroke(cubic([712, 582], [692, 548], [732, 524], [712, 488], 40), 8, STEAM);
stroke(cubic([748, 584], [768, 550], [730, 528], [750, 494], 40), 8, STEAM);
// hand gripping the cup's left edge
fillCircle(694, 648, 27, OUTLINE);
fillCircle(694, 648, 21, BODY);
fillCircle(694, 648, 21, [255, 255, 255, 0.18]);

// ---- floating hearts of joy ----
heart(648, 262, 20, PINK);
heart(372, 252, 15, [255, 179, 160, 1]);
star(690, 300, 12, 5, GOLD);

// ---- caption ----
drawText("COFFEE BUDDY", 512, 936, 4, BROWN_TEXT);

// ---- downsample 2x -> 1x (box filter) ----
const out = new Uint8ClampedArray(W * W * 4);
for (let y = 0; y < W; y++) {
  for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0;
    for (let dy = 0; dy < SS; dy++) {
      for (let dx = 0; dx < SS; dx++) {
        const i = (((y * SS + dy) * IW + (x * SS + dx)) * 4);
        r += buf[i]; g += buf[i + 1]; b += buf[i + 2];
      }
    }
    const o = (y * W + x) * 4;
    out[o] = Math.round(r / (SS * SS));
    out[o + 1] = Math.round(g / (SS * SS));
    out[o + 2] = Math.round(b / (SS * SS));
    out[o + 3] = 255;
  }
}

// ---- minimal PNG encoder (filter 0, zlib deflate) ----
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcInput = new Uint8Array(4 + data.length);
  crcInput.set(out.subarray(4, 8 + data.length));
  dv.setUint32(8 + data.length, crc32(crcInput));
  return out;
}
function encodePNG(w: number, h: number, rgba: Uint8ClampedArray): Uint8Array {
  const raw = new Uint8Array(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 4)] = 0;
    raw.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), y * (1 + w * 4) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, w);
  dv.setUint32(4, h);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", new Uint8Array(0))];
  const total = parts.reduce((s, p) => s + p.length, 0);
  const png = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { png.set(p, off); off += p.length; }
  return png;
}

const png = encodePNG(W, W, out);
const outDir = process.env.OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/entry.png`, png);
console.log(`wrote ${outDir}/entry.png (${png.length} bytes, ${W}x${W})`);
