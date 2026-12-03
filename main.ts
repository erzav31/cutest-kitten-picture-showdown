// Cutest Kitten Picture Showdown — make.fun entry
// Draws an original cute kitten (orange tabby, big eyes, yarn ball)
// with a tiny software rasterizer and writes it to /output/entry.png.
// No photo, no external asset, no network: every pixel is drawn here.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 800;
const H = 800;
const buf = Buffer.alloc(W * H * 4);

type RGB = [number, number, number];

function blend(x: number, y: number, c: RGB, a: number): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || xi >= W || yi < 0 || yi >= H) return;
  const i = (yi * W + xi) * 4;
  const inv = 1 - a;
  buf[i] = Math.round(c[0] * a + buf[i] * inv);
  buf[i + 1] = Math.round(c[1] * a + buf[i + 1] * inv);
  buf[i + 2] = Math.round(c[2] * a + buf[i + 2] * inv);
  buf[i + 3] = 255;
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1): void {
  const x0 = Math.max(0, Math.floor(cx - rx));
  const x1 = Math.min(W - 1, Math.ceil(cx + rx));
  const y0 = Math.max(0, Math.floor(cy - ry));
  const y1 = Math.min(H - 1, Math.ceil(cy + ry));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) blend(x, y, c, a);
    }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB, a = 1): void {
  ellipse(cx, cy, r, r, c, a);
}

function poly(points: Array<[number, number]>, c: RGB, a = 1): void {
  let minX = W;
  let maxX = 0;
  let minY = H;
  let maxY = 0;
  for (const [x, y] of points) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(H - 1, Math.ceil(maxY)); y++) {
    for (let x = Math.max(0, Math.floor(minX)); x <= Math.min(W - 1, Math.ceil(maxX)); x++) {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) blend(x, y, c, a);
    }
  }
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB, w = 1, a = 1): void {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    for (let dy = -w; dy <= w; dy++) {
      for (let dx = -w; dx <= w; dx++) {
        if (dx * dx + dy * dy <= w * w) blend(x + dx, y + dy, c, a);
      }
    }
  }
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number, c: RGB, w = 2): void {
  const steps = Math.ceil(Math.abs(a1 - a0) * r);
  for (let s = 0; s <= steps; s++) {
    const t = a0 + ((a1 - a0) * s) / steps;
    circle(cx + r * Math.cos(t), cy + r * Math.sin(t), w, c);
  }
}

const ORANGE: RGB = [240, 163, 94];
const DARK: RGB = [214, 120, 43];
const CREAM: RGB = [255, 236, 205];
const PINK: RGB = [244, 143, 168];
const BROWN: RGB = [90, 58, 32];
const WHITE: RGB = [255, 255, 255];
const RED: RGB = [226, 84, 84];

function main(): void {
  // Background: warm vertical gradient + soft sunbeam glow.
  for (let y = 0; y < H; y++) {
    const t = y / H;
    const r = Math.round(255 - 18 * t);
    const g = Math.round(232 - 30 * t);
    const b = Math.round(201 - 43 * t);
    for (let x = 0; x < W; x++) blend(x, y, [r, g, b], 1);
  }
  ellipse(210, 170, 260, 200, [255, 246, 220], 0.55);
  ellipse(640, 120, 180, 140, [255, 244, 214], 0.4);

  // Rug + soft shadow under the kitten.
  ellipse(400, 690, 300, 62, [245, 178, 140], 1);
  ellipse(400, 682, 250, 46, [238, 160, 128], 1);
  ellipse(400, 660, 190, 34, [120, 70, 40], 0.18);

  // Tail: smooth tapered curve sweeping up on the right, plain orange
  // with a single darker tip — no rings, so it reads as a tail.
  for (let s = 0; s <= 40; s++) {
    const t = s / 40;
    const x = 540 + 90 * t - 30 * t * t;
    const y = 620 - 150 * t;
    circle(x, y, 26 - 6 * t, ORANGE);
  }
  circle(600, 470, 20, DARK);
  circle(602, 468, 15, ORANGE);

  // Body.
  ellipse(400, 560, 175, 128, ORANGE);
  ellipse(400, 600, 120, 78, CREAM);
  // Body stripes.
  poly([[300, 480], [330, 480], [318, 540], [296, 540]], DARK, 0.9);
  poly([[470, 480], [500, 480], [504, 540], [482, 540]], DARK, 0.9);
  poly([[385, 452], [415, 452], [408, 510], [392, 510]], DARK, 0.9);

  // Ears.
  poly([[292, 250], [330, 130], [392, 228]], ORANGE);
  poly([[508, 250], [470, 130], [408, 228]], ORANGE);
  poly([[315, 232], [336, 158], [372, 218]], PINK);
  poly([[485, 232], [464, 158], [428, 218]], PINK);

  // Head.
  circle(400, 330, 152, ORANGE);
  // Head stripes.
  poly([[360, 185], [380, 185], [374, 240], [362, 240]], DARK, 0.9);
  poly([[420, 185], [440, 185], [438, 240], [426, 240]], DARK, 0.9);
  poly([[395, 180], [405, 180], [402, 235], [398, 235]], DARK, 0.9);
  // Cheek fluff.
  ellipse(268, 400, 42, 34, ORANGE);
  ellipse(532, 400, 42, 34, ORANGE);

  // Eyes: big, glossy, endearing.
  ellipse(338, 318, 38, 46, WHITE);
  ellipse(462, 318, 38, 46, WHITE);
  circle(340, 322, 21, [58, 38, 20]);
  circle(460, 322, 21, [58, 38, 20]);
  circle(333, 312, 8, WHITE);
  circle(453, 312, 8, WHITE);
  circle(347, 330, 4, WHITE);
  circle(467, 330, 4, WHITE);

  // Blush.
  ellipse(292, 392, 26, 15, PINK, 0.55);
  ellipse(508, 392, 26, 15, PINK, 0.55);

  // Nose + mouth.
  poly([[388, 372], [412, 372], [400, 388]], [232, 110, 130]);
  arc(400, 392, 16, 0.15 * Math.PI, 0.85 * Math.PI, BROWN, 2);
  line(400, 388, 400, 400, BROWN, 1);

  // Whiskers.
  line(280, 380, 190, 362, BROWN, 1, 0.7);
  line(280, 396, 192, 396, BROWN, 1, 0.7);
  line(280, 410, 196, 430, BROWN, 1, 0.7);
  line(520, 380, 610, 362, BROWN, 1, 0.7);
  line(520, 396, 608, 396, BROWN, 1, 0.7);
  line(520, 410, 604, 430, BROWN, 1, 0.7);

  // Front paws.
  ellipse(330, 648, 52, 34, ORANGE);
  ellipse(470, 648, 52, 34, ORANGE);
  line(330, 622, 330, 668, DARK, 1, 0.6);
  line(470, 622, 470, 668, DARK, 1, 0.6);

  // Yarn ball + loose string to the paw.
  circle(618, 668, 46, RED);
  arc(618, 668, 34, 0.2, 2.6, [178, 52, 52], 2);
  arc(618, 668, 22, 3.4, 5.8, [178, 52, 52], 2);
  arc(618, 668, 44, 1.2, 2.2, [178, 52, 52], 2);
  line(585, 690, 520, 668, RED, 2, 0.9);

  // Butterfly for charm.
  ellipse(648, 190, 20, 13, [255, 183, 213]);
  ellipse(676, 190, 20, 13, [255, 183, 213]);
  ellipse(648, 210, 14, 9, [255, 205, 228]);
  ellipse(676, 210, 14, 9, [255, 205, 228]);
  line(662, 184, 662, 216, BROWN, 2);

  writePng("/output/entry.png");
  console.log("wrote /output/entry.png");
}

let crcTable: Int32Array | undefined;

function crc32(data: Buffer): number {
  if (!crcTable) {
    crcTable = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c;
    }
  }
  let crc = 0xffffffff;
  for (const b of data) crc = crcTable[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function writePng(path: string): void {
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0;
    buf.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  mkdirSync("/output", { recursive: true });
  writeFileSync(path, png);
  console.log(`png bytes: ${png.length}`);
}

main();
