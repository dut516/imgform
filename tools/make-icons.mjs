// Generates icons/icon{16,32,48,128}.png with no dependencies.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(join(root, 'icons'), { recursive: true });

const BLUE = [61, 90, 254];
const SKY = [214, 224, 255];
const WHITE = [255, 255, 255];
const SUN = [255, 196, 61];
const MOUNT = [61, 90, 254];
const MOUNT2 = [140, 160, 255];

const roundRect = (x, y, x0, y0, x1, y1, r) => {
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r && x >= x0 && x <= x1 && y >= y0 && y <= y1;
};
const inTri = (x, y, [ax, ay], [bx, by], [cx, cy]) => {
  const s = (px, py, qx, qy, rx, ry) => (px - rx) * (qy - ry) - (qx - rx) * (py - ry);
  const d1 = s(x, y, ax, ay, bx, by), d2 = s(x, y, bx, by, cx, cy), d3 = s(x, y, cx, cy, ax, ay);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};

// Design: blue rounded square, white photo card (sun + two mountains), white down-arrow badge.
function shade(u, v) {
  if (!roundRect(u, v, 0, 0, 1, 1, 0.22)) return null;
  // arrow badge bottom-right
  if ((u - 0.74) ** 2 + (v - 0.74) ** 2 <= 0.2 ** 2) {
    if ((u - 0.74) ** 2 + (v - 0.74) ** 2 >= 0.165 ** 2) return BLUE;
    const shaft = u > 0.705 && u < 0.775 && v > 0.62 && v < 0.76;
    const head = inTri(u, v, [0.64, 0.73], [0.84, 0.73], [0.74, 0.85]);
    return shaft || head ? BLUE : WHITE;
  }
  if (roundRect(u, v, 0.16, 0.2, 0.78, 0.74, 0.07)) {
    if (!roundRect(u, v, 0.2, 0.24, 0.74, 0.7, 0.04)) return WHITE;
    if ((u - 0.6) ** 2 + (v - 0.36) ** 2 <= 0.055 ** 2) return SUN;
    if (inTri(u, v, [0.2, 0.7], [0.38, 0.42], [0.58, 0.7])) return MOUNT;
    if (inTri(u, v, [0.44, 0.7], [0.6, 0.5], [0.76, 0.7])) return MOUNT2;
    return SKY;
  }
  return BLUE;
}

function render(size) {
  const ss = 4;
  const px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const c = shade((x + (sx + 0.5) / ss) / size, (y + (sy + 0.5) / ss) / size);
          if (c) { r += c[0]; g += c[1]; b += c[2]; a++; }
        }
      }
      const i = (y * size + x) * 4;
      if (a) { px[i] = r / a; px[i + 1] = g / a; px[i + 2] = b / a; }
      px[i + 3] = Math.round((a / (ss * ss)) * 255);
    }
  }
  return png(size, size, px);
}

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const s of [16, 32, 48, 128]) writeFileSync(join(root, 'icons', `icon${s}.png`), render(s));
mkdirSync(join(root, "store"), { recursive: true });
writeFileSync(join(root, "store", "logo-300.png"), render(300));
console.log('icons written');
