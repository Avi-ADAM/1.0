/**
 * The goldsmith's bench: the shapes the site's 3D gold is made of. The heart on
 * the lev page and the crown on `/me` are both built here, so they are one set
 * of jewellery and share every vertex format with the shaders in `stage.ts`.
 *
 * Everything is generated instead of drawn, so there is no artwork to download.
 * y points DOWN and z at the viewer, the axes CSS uses, because a canvas and the
 * HTML laid over it share one transform.
 */

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const unit = (v: Vec3): Vec3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];

/** position 3 · facet normal 3, with the girdle at radius 1 and -y up. */
export const GEM_STRIDE = 6;

/** One eight-fold brilliant cut; every stone is an instance of it. */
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

export const GOLD: Vec3 = [1, 0.76, 0.28];
export const ROSE: Vec3 = [1, 0.28, 0.6];
export const WINE: Vec3 = [0.42, 0.01, 0.23];
export const RUBY: Vec3 = [0.96, 0.02, 0.44];
export const VELVET: Vec3 = [0.62, 0.02, 0.32];
export const PEARL: Vec3 = [1, 0.9, 0.86];

/** One corner of a surface: where it is, which way it faces, what it is made of. */
export type Skin = { p: Vec3; n: Vec3; c: Vec3; finish: number };

/** A crown: a round wall, a little squashed, seen a little from above. */
export type CrownSpec = {
  /** The middle of the wall, at the band's own zero. */
  x: number;
  y: number;
  z: number;
  /** Half its width, and how far its front stands out from its middle. */
  half: number;
  reach: number;
  /** How far the near side drops below the middle: the look from above. */
  arc: number;
  /** The band, from `y`. */
  top: number;
  bottom: number;
  points: number;
  rise: number;
  /** How tall point `k` is, as a share of `rise`; 0 is the front one. */
  peak: (k: number) => number;
  /** How much the points lean out at `rise`. */
  flare: number;
  /** Gold round the band: where, how thick, and twisted with rose (or `strand`) or not. */
  rims: { y: number; r: number; twists?: number; strand?: Vec3 }[];
  /** The wire along the points' edge. */
  wire: number;
  /** The pearl on point `k`; 0 where something else sits. */
  pearl: (k: number) => number;
  /**
   * Its enamel. Without it: a wine band, points of plain gold and rose velvet.
   * `band` runs 0..1 down the band, `point` 0..1 from the foot of a point up.
   */
  paint?: { band: (down: number) => Vec3; point: (up: number) => Vec3; velvet: Vec3 };
};

/** A place on a crown's wall: `a` round it from the front, `y` down, `flare` outwards. */
export const crownWall = (c: CrownSpec, a: number, y: number, flare = 1): Vec3 => [
  c.x + Math.sin(a) * c.half * flare,
  c.y + y + Math.cos(a) * c.arc,
  c.z + Math.cos(a) * c.reach * flare
];

/** Just above the tip of point `k`, where its pearl or its stone sits. */
export const crownTip = (c: CrownSpec, k: number, gap: number): Vec3 => {
  const rise = c.rise * c.peak(k);
  return crownWall(c, (k / c.points) * Math.PI * 2, c.top - rise - gap, 1 + c.flare);
};

/** Somewhere to put surfaces, and the tools that make them. */
export function goldsmith() {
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
   * across it. With `twists`, it is a gold strand and a rose one (or one of
   * `strand`) wound together.
   */
  const tube = (
    frame: (t: number) => { mid: Vec3; u: Vec3; v: Vec3 },
    {
      steps,
      sides,
      r,
      twists = 0,
      strand = ROSE
    }: { steps: number; sides: number; r: number; twists?: number; strand?: Vec3 }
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
      const second = twists > 0 && Math.cos(b + ((i / steps) * Math.PI * 2 * twists) / 2) <= 0;
      return { p: at(i, j), n: inward ? [-n[0], -n[1], -n[2]] : n, c: second ? strand : GOLD, finish: 1 };
    });
  };

  const ball = (mid: Vec3, r: number, c: Vec3) =>
    cover(10, 6, (i, j) => {
      const a = (i / 10) * Math.PI * 2;
      const b = (j / 6) * Math.PI;
      const n: Vec3 = [Math.cos(a) * Math.sin(b), -Math.cos(b), Math.sin(a) * Math.sin(b)];
      return { p: [mid[0] + n[0] * r, mid[1] + n[1] * r, mid[2] + n[2] * r], n, c, finish: 1 };
    });


  /** A gold band and a rose one twisted together in a circle that faces the viewer. */
  const rope = (x: number, y: number, z: number, major: number, r: number, twists: number, steps: number) =>
    tube(
      (t) => {
        const [c, s] = [Math.cos(t * Math.PI * 2), Math.sin(t * Math.PI * 2)];
        return { mid: [x + c * major, y + s * major, z], u: [c, s, 0], v: [0, 0, 1] };
      },
      { steps, sides: 14, r, twists }
    );

  /** A shallow dome of glass over a round photo: how strong its shine is, and its dark edge. */
  const glass = (x: number, y: number, z: number, r: number, strength: Vec3 = [1, 1, 0]) =>
    cover(40, 4, (i, ring) => {
      const a = (i / 40) * Math.PI * 2;
      const s = ring / 4;
      const rad = s * r;
      return {
        p: [x + Math.cos(a) * rad, y + Math.sin(a) * rad, z + 9 * (1 - s * s)],
        n: unit([Math.cos(a) * s * 0.8, Math.sin(a) * s * 0.8, 1]),
        c: strength,
        finish: 2
      };
    });

  /**
   * A real crown, all the way round: a band of enamel between its rims, its
   * points with a pearl on each, and velvet inside. Its rims are arcs and its far
   * points show between the near ones.
   */
  const crown = (spec: CrownSpec) => {
    const { half, reach, points, rise, top, bottom, paint } = spec;
    const wall = (a: number, y: number, flare = 1) => crownWall(spec, a, y, flare);
    const facing = (a: number): Vec3 => unit([Math.sin(a) / half, 0, Math.cos(a) / reach]);
    const round = (t: number) => t * Math.PI * 2;

    // The band is a little rounded from top to bottom, as fired enamel is.
    cover(72, 6, (i, j) => {
      const a = round(i / 72);
      const n = facing(a);
      return {
        p: wall(a, top + ((bottom - top) * j) / 6),
        n: unit([n[0], (j / 3 - 1) * 0.9, n[2]]),
        c: paint ? paint.band(j / 6) : WINE,
        finish: 0
      };
    });
    // Only the near side of its rims: the far one is behind something either way.
    for (const { y, r, twists, strand } of spec.rims)
      tube(
        (t) => {
          const a = round((t - 0.5) * 0.56);
          return { mid: wall(a, y), u: facing(a), v: [0, 1, 0] };
        },
        { steps: 100, sides: 8, r, twists, strand }
      );

    // The points: each a leaf with a ridge down its middle, so its two halves
    // catch the light in turn.
    const CELLS = 10;
    const height = (a: number) => {
      const phase = (a / (Math.PI * 2)) * points;
      const off = Math.abs(phase - Math.round(phase)) * 2;
      const k = ((Math.round(phase) % points) + points) % points;
      return 7 + (rise * spec.peak(k) - 7) * (1 - off) ** 1.7;
    };
    const flareAt = (h: number) => 1 + (h / rise) * spec.flare;
    // Enamel changes colour on its way up, so it needs corners on the way.
    const ROWS = paint ? 6 : 1;
    for (let i = 0; i < points * CELLS; i++) {
      const [a0, a1] = [i, i + 1].map((k) => round((k - CELLS / 2) / (points * CELLS)));
      const lean = i % CELLS < CELLS / 2 ? -0.75 : 0.75;
      const corner = (a: number, up: number): Skin => {
        const h = height(a) * up;
        const n = facing(a);
        return {
          p: wall(a, top - h, flareAt(h)),
          n: unit([n[0] + Math.cos(a) * lean, n[1] - 0.25, n[2] - Math.sin(a) * lean]),
          c: paint ? paint.point(h / rise) : GOLD,
          finish: paint ? 0.12 : 1
        };
      };
      for (let row = 0; row < ROWS; row++) {
        const [lo, hi] = [row / ROWS, (row + 1) / ROWS];
        const q = [corner(a0, lo), corner(a1, lo), corner(a1, hi), corner(a0, hi)];
        for (const k of [0, 1, 2, 0, 2, 3]) put(q[k]);
      }
    }
    // Gold wire along their edge, and a pearl at each tip.
    tube(
      (t) => {
        const a = round(t);
        const h = height(a);
        return { mid: wall(a, top - h, flareAt(h)), u: facing(a), v: [0, 1, 0] };
      },
      { steps: points * CELLS, sides: 5, r: spec.wire }
    );
    for (let k = 0; k < points; k++) {
      const r = spec.pearl(k);
      if (r) ball(crownTip(spec, k, 4), r, PEARL);
    }

    // Velvet, puffed up inside the points.
    cover(36, 6, (i, j) => {
      const a = round(i / 36);
      const b = (j / 6) * (Math.PI / 2);
      const [x, y, z] = wall(a, 0, Math.cos(b) * 0.96);
      return {
        p: [x, y - Math.sin(b) * rise * 0.62, z],
        n: unit([Math.sin(a) * Math.cos(b), -Math.sin(b) * 0.9, Math.cos(a) * Math.cos(b)]),
        c: paint?.velvet ?? VELVET,
        finish: 0
      };
    });
  };

  return {
    put,
    cover,
    tube,
    ball,
    rope,
    glass,
    crown,
    /** How many corners there are so far: where the next piece starts. */
    count: () => end / GOLDWORK_STRIDE,
    done: () => out.slice(0, end)
  };
}
