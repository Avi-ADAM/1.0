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

type Vec2 = [number, number];
type Vec3 = [number, number, number];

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

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (v: Vec3): Vec3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];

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

/** position 3 · facet normal 3, with the girdle at radius 1 and -y up. */
export const GEM_STRIDE = 6;

/** One eight-fold brilliant cut; every diamond on the heart is an instance of it. */
export function buildGem(): Float32Array {
  const ring = (n: number, r: number, y: number, turn = 0): Vec3[] =>
    Array.from({ length: n }, (_, i) => {
      const a = ((i + turn) / n) * Math.PI * 2;
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    });
  const table = ring(8, 0.56, -0.36);
  const girdle = ring(16, 1, 0);
  const belly = ring(8, 0.52, 0.5);
  const culet: Vec3 = [0, 0.98, 0];
  const tris: [Vec3, Vec3, Vec3][] = [];
  for (let i = 0; i < 8; i++) {
    const n = (i + 1) % 8;
    const g = (k: number) => girdle[(2 * i + k + 16) % 16];
    tris.push([[0, -0.36, 0], table[i], table[n]]);
    tris.push([table[i], g(1), table[n]]);
    tris.push([table[i], g(-1), g(0)], [table[i], g(0), g(1)]);
    tris.push([belly[i], g(-1), g(0)], [belly[i], g(0), g(1)]);
    tris.push([belly[i], g(1), belly[n]], [belly[i], belly[n], culet]);
  }
  const out: number[] = [];
  for (const [a, b, c] of tris) {
    let n = unit(cross(sub(b, a), sub(c, a)));
    const away = (a[0] + b[0] + c[0]) * n[0] + (a[1] + b[1] + c[1]) * n[1] + (a[2] + b[2] + c[2]) * n[2];
    const flip = away < 0;
    if (flip) n = [-n[0], -n[1], -n[2]];
    // Wound so that `gl_FrontFacing` tells the near side from the far one.
    for (const v of flip ? [a, c, b] : [a, b, c]) out.push(...v, ...n);
  }
  return new Float32Array(out);
}

/** position 3 · normal 3 · colour 3 · finish 1 (0 enamel … 1 metal, 2 glass) */
export const GOLDWORK_STRIDE = 10;

const GOLD: Vec3 = [1, 0.76, 0.28];
const ROSE: Vec3 = [1, 0.28, 0.6];
const WINE: Vec3 = [0.42, 0.01, 0.23];
const RUBY: Vec3 = [0.96, 0.02, 0.44];
const VELVET: Vec3 = [0.62, 0.02, 0.32];
const PEARL: Vec3 = [1, 0.9, 0.86];

/** One corner of a surface: where it is, which way it faces, what it is made of. */
type Skin = { p: Vec3; n: Vec3; c: Vec3; finish: number };

/**
 * The photo's ring, the glass over the photo, and the crown. The crown starts at
 * vertex `crownFrom`: it grows under the pointer and the rest does not.
 */
export function buildGoldwork(): { data: Float32Array; crownFrom: number } {
  // Written straight into a typed array: pushing four hundred thousand numbers
  // one spread at a time was most of what this function cost.
  let out = new Float32Array(1 << 19);
  let end = 0;
  const put = ({ p, n, c, finish }: Skin) => {
    if (end + GOLDWORK_STRIDE > out.length) {
      const more = new Float32Array(out.length * 2);
      more.set(out);
      out = more;
    }
    for (let k = 0; k < 3; k++) {
      out[end + k] = p[k];
      out[end + 3 + k] = n[k];
      out[end + 6 + k] = c[k];
    }
    out[end + 9] = finish;
    end += GOLDWORK_STRIDE;
  };
  /** Covers a grid of `us` × `vs` cells with whatever `skin` says is at each corner. */
  const cover = (us: number, vs: number, skin: (u: number, v: number) => Skin) => {
    const at = Array.from({ length: us + 1 }, (_, i) =>
      Array.from({ length: vs + 1 }, (_, j) => skin(i, j))
    );
    for (let i = 0; i < us; i++)
      for (let j = 0; j < vs; j++) {
        const q = [at[i][j], at[i + 1][j], at[i + 1][j + 1], at[i][j + 1]];
        for (const k of [0, 1, 2, 0, 2, 3]) put(q[k]);
      }
  };

  /**
   * A tube along a path. `frame` gives the path's middle and the two directions
   * across it. With `twists`, it is a gold strand and a rose one wound together.
   */
  const tube = (
    frame: (t: number) => { mid: Vec3; u: Vec3; v: Vec3 },
    { steps, sides, r, twists = 0 }: { steps: number; sides: number; r: number; twists?: number }
  ) => {
    const at = (i: number, j: number): Vec3 => {
      const { mid, u, v } = frame(i / steps);
      const b = (j / sides) * Math.PI * 2;
      const thick = twists ? r * (0.86 + 0.16 * Math.cos(2 * b + (i / steps) * Math.PI * 2 * twists)) : r;
      const [c, s] = [Math.cos(b) * thick, Math.sin(b) * thick];
      return [mid[0] + u[0] * c + v[0] * s, mid[1] + u[1] * c + v[1] * s, mid[2] + u[2] * c + v[2] * s];
    };
    cover(steps, sides, (i, j) => {
      const b = (j / sides) * Math.PI * 2;
      const { u, v } = frame(i / steps);
      const round: Vec3 = [0, 1, 2].map((k) => u[k] * Math.cos(b) + v[k] * Math.sin(b)) as Vec3;
      const n = unit(cross(sub(at(i + 0.5, j), at(i - 0.5, j)), sub(at(i, j + 0.5), at(i, j - 0.5))));
      const inward = n[0] * round[0] + n[1] * round[1] + n[2] * round[2] < 0;
      const rose = twists > 0 && Math.cos(b + ((i / steps) * Math.PI * 2 * twists) / 2) <= 0;
      return { p: at(i, j), n: inward ? [-n[0], -n[1], -n[2]] : n, c: rose ? ROSE : GOLD, finish: 1 };
    });
  };

  const ball = (mid: Vec3, r: number, c: Vec3) =>
    cover(10, 6, (i, j) => {
      const a = (i / 10) * Math.PI * 2;
      const b = (j / 6) * Math.PI;
      const n: Vec3 = [Math.cos(a) * Math.sin(b), -Math.cos(b), Math.sin(a) * Math.sin(b)];
      return { p: [mid[0] + n[0] * r, mid[1] + n[1] * r, mid[2] + n[2] * r], n, c, finish: 1 };
    });

  // The ring: a gold band and a rose one twisted together round the photo.
  const ringZ = DEPTH - 2;
  tube(
    (t) => {
      const [c, s] = [Math.cos(t * Math.PI * 2), Math.sin(t * Math.PI * 2)];
      const major = PORTRAIT.r + PORTRAIT.ring - 2;
      return { mid: [PORTRAIT.x + c * major, PORTRAIT.y + s * major, ringZ], u: [c, s, 0], v: [0, 0, 1] };
    },
    { steps: 160, sides: 14, r: PORTRAIT.ring, twists: 20 }
  );

  // A shallow dome of glass over the photo.
  cover(40, 4, (i, ring) => {
    const a = (i / 40) * Math.PI * 2;
    const s = ring / 4;
    const rad = s * (PORTRAIT.r + 2);
    return {
      p: [PORTRAIT.x + Math.cos(a) * rad, PORTRAIT.y + Math.sin(a) * rad, ringZ + 9 * (1 - s * s)],
      n: unit([Math.cos(a) * s * 0.8, Math.sin(a) * s * 0.8, 1]),
      c: [1, 1, 1],
      finish: 2
    };
  });

  const crownFrom = end / GOLDWORK_STRIDE;
  // A real crown, all the way round: a band of wine enamel between two rims, nine
  // points with a pearl on each, and velvet inside. It is seen a little from
  // above, so its rims are arcs and its far points show between the near ones.
  const { half, reach } = CROWN;
  const midZ = CROWN_FRONT - reach;
  const ARC = 7;
  const POINTS = 9;
  const RISE = 38;
  /** How much taller the front point is. */
  const TALL = 1.18;
  /** On the crown's wall: `a` round it from the front, `y` down, `flare` outwards. */
  const wall = (a: number, y: number, flare = 1): Vec3 => [
    CROWN.x + Math.sin(a) * half * flare,
    CROWN.y + y + Math.cos(a) * ARC,
    midZ + Math.cos(a) * reach * flare
  ];
  const facing = (a: number): Vec3 => unit([Math.sin(a) / half, 0, Math.cos(a) / reach]);
  const round = (t: number) => t * Math.PI * 2;

  // The band is a little rounded from top to bottom, as fired enamel is.
  cover(72, 6, (i, j) => {
    const a = round(i / 72);
    const n = facing(a);
    return {
      p: wall(a, CROWN.top + ((CROWN.bottom - CROWN.top) * j) / 6),
      n: unit([n[0], (j / 3 - 1) * 0.9, n[2]]),
      c: WINE,
      finish: 0
    };
  });
  // Only the near side of its rims: the far one is inside the heart.
  for (const [y, r, twists] of [
    [CROWN.top, 4.5, 0],
    [CROWN.bottom, 6, 19]
  ])
    tube(
      (t) => {
        const a = round((t - 0.5) * 0.56);
        return { mid: wall(a, y), u: facing(a), v: [0, 1, 0] };
      },
      { steps: 100, sides: 8, r, twists }
    );

  // The points: each a leaf with a ridge down its middle, so its two halves
  // catch the light in turn. The front one stands taller.
  const CELLS = 10;
  const height = (a: number) => {
    const phase = (a / (Math.PI * 2)) * POINTS;
    const off = Math.abs(phase - Math.round(phase)) * 2;
    const tall = Math.round(phase) % POINTS === 0 ? TALL : 1;
    return 7 + (RISE * tall - 7) * (1 - off) ** 1.7;
  };
  const flareAt = (h: number) => 1 + (h / RISE) * 0.07;
  for (let i = 0; i < POINTS * CELLS; i++) {
    const [a0, a1] = [i, i + 1].map((k) => round((k - CELLS / 2) / (POINTS * CELLS)));
    const lean = i % CELLS < CELLS / 2 ? -0.75 : 0.75;
    const corner = (a: number, up: number): Skin => {
      const h = height(a) * up;
      const n = facing(a);
      return {
        p: wall(a, CROWN.top - h, flareAt(h)),
        n: unit([n[0] + Math.cos(a) * lean, n[1] - 0.25, n[2] - Math.sin(a) * lean]),
        c: GOLD,
        finish: 1
      };
    };
    const q = [corner(a0, 0), corner(a1, 0), corner(a1, 1), corner(a0, 1)];
    for (const k of [0, 1, 2, 0, 2, 3]) put(q[k]);
  }
  // Gold wire along their edge, and a pearl at each tip.
  tube(
    (t) => {
      const a = round(t);
      const h = height(a);
      return { mid: wall(a, CROWN.top - h, flareAt(h)), u: facing(a), v: [0, 1, 0] };
    },
    { steps: POINTS * CELLS, sides: 5, r: 2 }
  );
  for (let k = 1; k < POINTS; k++) {
    const a = round(k / POINTS);
    ball(wall(a, CROWN.top - RISE - 4, flareAt(RISE)), 5.5, PEARL);
  }

  // The front point carries a cut stone instead.
  const stone = buildGem();
  const [sx, sy, sz] = wall(0, CROWN.top - RISE * TALL - 4, flareAt(RISE));
  for (let i = 0; i < stone.length; i += GEM_STRIDE) {
    const [x, y, z, nx, ny, nz] = stone.subarray(i, i + GEM_STRIDE);
    // Leaned forward like the big ones, so its flat top is seen.
    const lean = (b: number, c: number): [number, number] => [b * 0.8 + c * 0.6, c * 0.8 - b * 0.6];
    const [py, pz] = lean(y, z);
    const [my, mz] = lean(ny, nz);
    put({ p: [sx + x * 15, sy + py * 15, sz + pz * 15], n: [nx, my, mz], c: RUBY, finish: 1 });
  }

  // Velvet, puffed up inside the points.
  cover(36, 6, (i, j) => {
    const a = round(i / 36);
    const b = (j / 6) * (Math.PI / 2);
    const [x, y, z] = wall(a, 0, Math.cos(b) * 0.96);
    return {
      p: [x, y - Math.sin(b) * RISE * 0.62, z],
      n: unit([Math.sin(a) * Math.cos(b), -Math.sin(b) * 0.9, Math.cos(a) * Math.cos(b)]),
      c: VELVET,
      finish: 0
    };
  });

  return { data: out.slice(0, end), crownFrom };
}
