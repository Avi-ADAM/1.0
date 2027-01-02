// The heart of the name 1💗1, as a font of one character: `node scripts/gen-heart-font.mjs`.
// The emoji is pink whatever the page does, and Business has no pink. There the character is
// drawn from static/fonts/heart.ttf, so it takes the colour of the words around it (app.postcss).
import fs from 'node:fs';

const CODE = 0x1f497;
const EM = 1000;
const WIDTH = 1060;

// Cubic curves on a 24-unit grid, y down, as in an SVG path: the tip, one lobe, the dip, the other.
const TIP = [12, 21];
const HEART = [
  [[6, 16.2], [2, 12.6], [2, 8.4]],
  [[2, 5.3], [4.4, 3], [7.4, 3]],
  [[9.2, 3], [10.9, 3.9], [12, 5.3]],
  [[13.1, 3.9], [14.8, 3], [16.6, 3]],
  [[19.6, 3], [22, 5.3], [22, 8.4]],
  [[22, 12.6], [18, 16.2], TIP]
];
const place = ([x, y]) => [90 + (x - 2) * 44, 740 - (y - 3) * 44];

// TrueType has quadratic curves only: four of them follow each cubic one closely enough.
const points = [];
let from = TIP;
for (const [a, b, to] of HEART) {
  const at = (t) => [0, 1].map((i) => (1 - t) ** 3 * from[i] + 3 * (1 - t) ** 2 * t * a[i] + 3 * (1 - t) * t * t * b[i] + t ** 3 * to[i]);
  const slope = (t) => [0, 1].map((i) => 3 * (1 - t) ** 2 * (a[i] - from[i]) + 6 * (1 - t) * t * (b[i] - a[i]) + 3 * t * t * (to[i] - b[i]));
  for (let k = 0; k < 4; k++) {
    const [p, q, s, e] = [at(k / 4), at((k + 1) / 4), slope(k / 4), slope((k + 1) / 4)];
    points.push({ on: true, at: place(p) });
    points.push({ on: false, at: place([0, 1].map((i) => (p[i] + q[i]) / 2 + (s[i] - e[i]) / 16)) });
  }
  from = to;
}
const xy = points.map((p) => p.at.map(Math.round));
const box = [0, 1].map((i) => [Math.min(...xy.map((p) => p[i])), Math.max(...xy.map((p) => p[i]))]);

const u16 = (...v) => Buffer.from(v.flatMap((n) => [(n >> 8) & 255, n & 255]));
const u32 = (...v) => Buffer.concat(v.map((n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; }));
const join = (...b) => Buffer.concat(b);
const pad = (b) => join(b, Buffer.alloc((4 - (b.length % 4)) % 4));

const step = (i) => xy.map((p, n) => p[i] - (n ? xy[n - 1][i] : 0));
const glyf = pad(join(
  u16(1, box[0][0], box[1][0], box[0][1], box[1][1], points.length - 1, 0),
  Buffer.from(points.map((p) => (p.on ? 1 : 0))),
  u16(...step(0)),
  u16(...step(1))
));

const utf16 = (s) => Buffer.from(s, 'utf16le').swap16();
const names = [[1, '1lev1 Heart'], [2, 'Regular'], [3, '1lev1 Heart'], [4, '1lev1 Heart'], [5, 'Version 1.0'], [6, '1lev1-Heart']].map(([id, s]) => [id, utf16(s)]);
let used = 0;
const nameRows = names.map(([id, s]) => { const row = u16(3, 1, 0x409, id, s.length, used); used += s.length; return row; });

const tables = {
  'OS/2': join(
    u16(4, WIDTH, 400, 5, 0, 650, 700, 0, 140, 650, 700, 0, 480, 50, 260, 0), Buffer.alloc(10), u32(0, 1 << 25, 0, 0), Buffer.from('1LV1'),
    u16(0x40, 0xffff, 0xffff, 800, -200, 0, 800, 200), u32(0, 0), u16(500, 700, 0, 32, 0)
  ),
  cmap: join(
    u16(0, 2, 3, 1), u32(20), u16(3, 10), u32(44),
    u16(4, 24, 0, 2, 2, 0, 0, 0xffff, 0, 0xffff, 1, 0),
    u16(12, 0), u32(28, 0, 1, CODE, CODE, 1)
  ),
  glyf,
  head: join(u32(0x00010000, 0x00010000, 0, 0x5f0f3cf5), u16(3, EM), Buffer.alloc(16), u16(box[0][0], box[1][0], box[0][1], box[1][1], 0, 8, 2, 1, 0)),
  hhea: join(u32(0x00010000), u16(800, -200, 0, WIDTH, 0, WIDTH - box[0][1], box[0][1], 1, 0, 0, 0, 0, 0, 0, 0, 2)),
  hmtx: u16(500, 0, WIDTH, box[0][0]),
  loca: u32(0, 0, glyf.length),
  maxp: join(u32(0x00010000), u16(2, points.length, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)),
  name: join(u16(0, names.length, 6 + names.length * 12), ...nameRows, ...names.map(([, s]) => s)),
  post: join(u32(0x00030000, 0), u16(-100, 50), u32(0, 0, 0, 0, 0))
};

const sum = (b) => { let n = 0; for (let i = 0; i < b.length; i += 4) n = (n + b.readUInt32BE(i)) >>> 0; return n; };
const tags = Object.keys(tables).sort();
let offset = 12 + tags.length * 16;
const rows = tags.map((tag) => { const b = tables[tag]; const row = join(Buffer.from(tag), u32(sum(pad(b)), offset, b.length)); offset += pad(b).length; return row; });
const font = join(u32(0x00010000), u16(tags.length, 128, 3, tags.length * 16 - 128), ...rows, ...tags.map((t) => pad(tables[t])));
const head = 12 + tags.indexOf('head') * 16 + 8;
font.writeUInt32BE((0xb1b0afba - sum(font)) >>> 0, font.readUInt32BE(head) + 8);

fs.writeFileSync(new URL('../static/fonts/heart.ttf', import.meta.url), font);
console.log('static/fonts/heart.ttf', font.length, 'bytes');
