/**
 * The heart's shapes, as plain numbers: the faceted body, one cut diamond, and
 * the goldwork (the ring round the member's photo, the crown with their name).
 *
 * Everything is generated here instead of drawn, so there is no artwork to
 * download. The heart this replaced was a 380KB SVG.
 *
 * Units are that SVG's viewBox units, measured from its centre, so the diamonds
 * stand where members already know them. y points DOWN and z at the viewer, the
 * axes CSS uses, because the canvas and the HTML laid over it share a transform.
 */
import {
  buildGem,
  cross,
  crownTip,
  GEM_STRIDE,
  goldsmith,
  RUBY,
  sub,
  unit,
  type CrownSpec,
  type Vec2,
  type Vec3
} from '../../gold/shapes.js';

export { buildGem, GEM_STRIDE, GOLDWORK_STRIDE } from '../../gold/shapes.js';

export const VIEW_W = 641.46;
export const VIEW_H = 671.02;

/** How far the body swells towards the viewer. */
export const DEPTH = 122;

/** The photo's place, and the hole the body leaves for it. */
export const PORTRAIT = { x: 0, y: -16, r: 72, ring: 11 };
/**
 * The crown that carries the member's name: its middle, half its width, how far
 * its front stands out, and the band (top and bottom, from `y`) the name is on.
 */
export const CROWN = { x: 0, y: 128, half: 93, reach: 24, top: 0, bottom: 44 };
/** Where the crown's front is, so the name lies on it. */
export const CROWN_FRONT = DEPTH - 4 + CROWN.reach * 2;

/** The point every ring of facets shrinks towards. */
const HUB: Vec2 = [0, -20];
const SEGMENTS = 56;
/** Rings of facets, from the outline (1) in to the photo. */
const RINGS = [1, 0.945, 0.83, 0.7, 0.57, 0.44, 0.31, 0.18];

/** Repeatable noise in -1..1, so the cut is irregular but never changes. */
const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

/** Half the heart, cleft to tip, as cubic curves: full lobes, straight flanks. */
const HALF: [Vec2, Vec2, Vec2, Vec2][] = [
  [[0, -176], [16, -272], [78, -326], [158, -326]],
  [[158, -326], [250, -326], [314, -258], [314, -166]],
  [[314, -166], [314, -52], [172, 118], [0, 318]]
];

function outlinePoint(t: number): Vec2 {
  const at = Math.min(HALF.length - 1, Math.floor(t * HALF.length));
  const k = t * HALF.length - at;
  const u = 1 - k;
  const [a, b, c, d] = HALF[at];
  const along = (i: 0 | 1) =>
    u * u * u * a[i] + 3 * u * u * k * b[i] + 3 * u * k * k * c[i] + k * k * k * d[i];
  return [along(0), along(1)];
}

/**
 * The outline, evenly spaced along its length. Both halves are walked from the
 * cleft to the tip, so those two points are always corners and never rounded off.
 */
export function heartOutline(segments = SEGMENTS): Vec2[] {
  const STEPS = 600;
  const walk = Array.from({ length: STEPS + 1 }, (_, i) => outlinePoint(i / STEPS));
  const length = [0];
  for (let i = 1; i <= STEPS; i++)
    length.push(
      length[i - 1] + Math.hypot(walk[i][0] - walk[i - 1][0], walk[i][1] - walk[i - 1][1])
    );
  const half = segments / 2;
  const right: Vec2[] = [];
  for (let k = 0, i = 0; k <= half; k++) {
    const want = (length[STEPS] * k) / half;
    while (i < STEPS && length[i] < want) i++;
    right.push(walk[i]);
  }
  const left = right.slice(1, -1).reverse().map(([x, y]): Vec2 => [-x, y]);
  return [...right, ...left];
}

const swell = (s: number) => DEPTH * Math.sqrt(Math.max(0, 1 - s ** 2.6));

const OUTLINE = heartOutline(240);

/** Height of the body's surface at a point: where a diamond is set. */
export function surfaceDepth(x: number, y: number): number {
  const [dx, dy] = [x - HUB[0], y - HUB[1]];
  const reach = Math.hypot(dx, dy);
  if (reach < 1e-6) return DEPTH;
  let best = -2;
  let edge = 1;
  for (const [ox, oy] of OUTLINE) {
    const [ex, ey] = [ox - HUB[0], oy - HUB[1]];
    const len = Math.hypot(ex, ey);
    const along = (ex * dx + ey * dy) / (len * reach);
    if (along > best) [best, edge] = [along, len];
  }
  return swell(Math.min(1, reach / edge));
}

/** position 3 · facet normal 3 · smooth normal 3 · gradient 1 · facet centre 2 */
export const HEART_STRIDE = 12;

/**
 * The faceted body, as loose triangles. Every facet runs its own gold-to-pink
 * gradient from its top to its bottom, which is what gave the drawn heart its
 * scales, and carries two normals: its own for the flat face, and the rounded
 * body's for the thin bevel where facets meet.
 */
export function buildHeart(): Float32Array {
  const outline = heartOutline();
  const rows = RINGS.map((s, row) =>
    Array.from({ length: SEGMENTS }, (_, i): Vec3 => {
      // Odd rows sit half a step round, so facets interlock instead of lining up.
      const a = outline[i];
      const b = outline[(i + 1) % SEGMENTS];
      const mid = row % 2 ? 0.5 : 0;
      const id = row * SEGMENTS + i;
      const loose = row === 0 ? 0 : 0.2;
      const t = mid + (row === 0 ? 0 : noise(id) * loose);
      const p: Vec2 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const r = row === 0 ? 1 : s * (1 + noise(id + 999) * 0.045);
      const z = row === 0 ? 0 : swell(r) + noise(id + 555) * 5;
      return [HUB[0] + (p[0] - HUB[0]) * r, HUB[1] + (p[1] - HUB[1]) * r, z];
    })
  );

  const tris: [Vec3, Vec3, Vec3][] = [];
  for (let row = 0; row < rows.length - 1; row++) {
    const [outer, inner] = [rows[row], rows[row + 1]];
    for (let i = 0; i < SEGMENTS; i++) {
      const n = (i + 1) % SEGMENTS;
      if (row % 2 === 0) {
        tris.push([outer[i], outer[n], inner[i]], [outer[n], inner[n], inner[i]]);
      } else {
        tris.push([outer[i], inner[n], inner[i]], [outer[i], outer[n], inner[n]]);
      }
    }
  }
  const last = rows[rows.length - 1];
  const hub: Vec3 = [HUB[0], HUB[1], DEPTH];
  for (let i = 0; i < SEGMENTS; i++) tris.push([last[i], last[(i + 1) % SEGMENTS], hub]);

  const facing = tris.map(([a, b, c]) => {
    const n = unit(cross(sub(b, a), sub(c, a)));
    return n[2] < 0 ? (n.map((v) => -v) as Vec3) : n;
  });
  const smooth = new Map<Vec3, Vec3>();
  tris.forEach((tri, k) => {
    for (const v of tri) {
      const sum = smooth.get(v) ?? [0, 0, 0];
      smooth.set(v, [sum[0] + facing[k][0], sum[1] + facing[k][1], sum[2] + facing[k][2]]);
    }
  });

  const out: number[] = [];
  tris.forEach((tri, k) => {
    const ys = tri.map((v) => v[1]);
    const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
    const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3;
    const cy = (ys[0] + ys[1] + ys[2]) / 3;
    for (const v of tri)
      out.push(...v, ...facing[k], ...unit(smooth.get(v)!), (v[1] - top) / (bottom - top || 1), cx, cy);
  });
  return new Float32Array(out);
}

/** The crown under the photo: nine points, the front one taller. */
const CROWN_SHAPE: CrownSpec = {
  x: CROWN.x,
  y: CROWN.y,
  z: CROWN_FRONT - CROWN.reach,
  half: CROWN.half,
  reach: CROWN.reach,
  arc: 7,
  top: CROWN.top,
  bottom: CROWN.bottom,
  points: 9,
  rise: 38,
  peak: (k) => (k === 0 ? 1.18 : 1),
  flare: 0.07,
  rims: [
    { y: CROWN.top, r: 4.5 },
    { y: CROWN.bottom, r: 6, twists: 19 }
  ],
  wire: 2,
  // The front point carries a cut stone instead.
  pearl: (k) => (k === 0 ? 0 : 5.5)
};

/**
 * The photo's ring, the glass over the photo, and the crown. The crown starts at
 * vertex `crownFrom`: it grows under the pointer and the rest does not.
 */
export function buildGoldwork(): { data: Float32Array; crownFrom: number } {
  const smith = goldsmith();
  const ringZ = DEPTH - 2;
  smith.rope(PORTRAIT.x, PORTRAIT.y, ringZ, PORTRAIT.r + PORTRAIT.ring - 2, PORTRAIT.ring, 20, 160);
  smith.glass(PORTRAIT.x, PORTRAIT.y, ringZ, PORTRAIT.r + 2);

  const crownFrom = smith.count();
  smith.crown(CROWN_SHAPE);
  const stone = buildGem();
  const [sx, sy, sz] = crownTip(CROWN_SHAPE, 0, 4);
  for (let i = 0; i < stone.length; i += GEM_STRIDE) {
    const [x, y, z, nx, ny, nz] = stone.subarray(i, i + GEM_STRIDE);
    // Leaned forward like the big ones, so its flat top is seen.
    const lean = (b: number, c: number): [number, number] => [b * 0.8 + c * 0.6, c * 0.8 - b * 0.6];
    const [py, pz] = lean(y, z);
    const [my, mz] = lean(ny, nz);
    smith.put({ p: [sx + x * 15, sy + py * 15, sz + pz * 15], n: [nx, my, mz], c: RUBY, finish: 1 });
  }
  return { data: smith.done(), crownFrom };
}
