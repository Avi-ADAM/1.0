/**
 * The member's regalia on `/me`: the crown on their head, a laurel and a twisted
 * ring round their photo, a ribbon for their name, and where every stone goes.
 * The gold is made with the same bench as the heart's (`components/gold`).
 *
 * The crown is painted after the drawn one that stood here first: turquoise
 * enamel paling to blush at the foot of its points, a fleur-de-lis on every
 * point, and orchids. Here the heart and the stones are the fleurs' middle leaf.
 *
 * Units: the badge's box is 500 × 700, measured from its middle, y down and z at
 * the viewer. The page gives the badge a 5:7 box (`BADGE_ASPECT`).
 */
import { heartOutline } from '../../lev/heart/heartGeometry.js';
import {
  crownTip,
  crownWall,
  GOLD,
  goldsmith,
  cross,
  PEARL,
  unit,
  WINE,
  type CrownSpec,
  type Vec2,
  type Vec3
} from '../../gold/shapes.js';
import type { StoneKey } from '$lib/me/regalia.js';

export const VIEW = { w: 500, h: 700 };

export const FACE = { x: 0, y: -28, r: 134 };
const RING = { major: 144, r: 12 };

/** The drawn crown's own colours. */
const MINT: Vec3 = [0.1, 0.84, 0.68];
const AQUA: Vec3 = [0.36, 0.95, 0.86];
const BLUSH: Vec3 = [0.98, 0.86, 0.98];
const ORCHID: Vec3 = [1, 0.4, 0.92];
const TEAL: Vec3 = [0.01, 0.56, 0.54];
const ROYAL: Vec3 = [0.04, 0.26, 0.58];
const PLUM: Vec3 = [0.46, 0.06, 0.5];

/** From the first colour to the last, evenly. */
const blend =
  (...stops: Vec3[]) =>
  (t: number): Vec3 => {
    const at = Math.max(0, Math.min(1, t)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(at));
    return stops[i].map((v, k) => v + (stops[i + 1][k] - v) * (at - i)) as Vec3;
  };

/** Ten points; the front one carries the heart and its neighbours a stone each. */
export const CROWN: CrownSpec = {
  x: 0,
  y: -206,
  z: 45,
  half: 104,
  reach: 70,
  arc: 14,
  top: 0,
  bottom: 47,
  points: 10,
  rise: 54,
  peak: (k) => (k === 0 ? 1.2 : 1),
  flare: 0.2,
  rims: [
    { y: 0, r: 5.5 },
    { y: 47, r: 7, twists: 22, strand: AQUA }
  ],
  wire: 2.6,
  // A fleur-de-lis is on every one of them instead.
  pearl: () => 0,
  paint: { band: blend(TEAL, ROYAL, PLUM), point: blend(BLUSH, AQUA, MINT, MINT), velvet: [0.5, 0.02, 0.4] }
};

type Seat = { x: number; y: number; z: number };
const seat = ([x, y, z]: Vec3): Seat => ({ x, y, z });

/** The heart on the front point: the way to the lev page. */
export const HEART = { ...seat(crownTip(CROWN, 0, 20)), size: 0.08 };

/** Two stones on the points beside the heart, two set in the band. */
export const SEATS: Record<Exclude<StoneKey, 'money'>, Seat> = {
  people: seat(crownTip(CROWN, -1, 12)),
  waiting: seat(crownTip(CROWN, 1, 12)),
  hours: seat(crownWall(CROWN, -0.5, 23, 1.1)),
  done: seat(crownWall(CROWN, 0.5, 23, 1.1))
};
/** Girdle radius of a stone at rest, and of the diamond. */
export const STONE_R = 20;
export const DIAMOND = { x: 0, y: 178, z: 40, r: 144, tilt: 0.24 };

/** The name's ribbon: its middle, half its height, and the arc it bends along. */
export const RIBBON = { y: 72, half: 21, bend: 140, sweep: 0.8, sag: 12, z: 26 };
const ribbonAt = (q: number, dy: number): Vec3 => [
  Math.sin(q) * RIBBON.bend,
  RIBBON.y + dy - RIBBON.sag * (1 - Math.cos(q)) * 3,
  RIBBON.z + Math.cos(q) * 34
];
export const RIBBON_FRONT = RIBBON.z + 34;

const LEAVES = 13;
const LEAF = 52;

type Smith = ReturnType<typeof goldsmith>;
/** A flat place to work on: across it, up it, and out of it. */
type Bench = { o: Vec3; across: Vec3; up: Vec3; out: Vec3 };
const on = ({ o, across, up, out }: Bench, x: number, y: number, z: number): Vec3 => [
  o[0] + across[0] * x + up[0] * y + out[0] * z,
  o[1] + across[1] * x + up[1] * y + out[1] * z,
  o[2] + across[2] * x + up[2] * y + out[2] * z
];

/** The crown's own surface at `a` round it, `h` above the band, standing `off` it. */
function benchAt(a: number, h: number, off = 0): Bench {
  // The points lean out; the band below them stands straight.
  const wall = (b: number, k: number) =>
    crownWall(CROWN, b, CROWN.top - k, 1 + (Math.max(0, k) / CROWN.rise) * CROWN.flare);
  const toward = (p: Vec3, q: Vec3) => unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
  const across = toward(wall(a - 0.01, h), wall(a + 0.01, h));
  const up = toward(wall(a, h), wall(a, h + 1));
  const out = unit(cross(up, across));
  const o = wall(a, h);
  return { o: [o[0] + out[0] * off, o[1] + out[1] * off, o[2] + out[2] * off], across, up, out };
}

/**
 * A petal of enamel along `spine`, round on both sides, `wide` across its middle
 * at each step; `wire` is the gold along its two edges, and `steps` how finely it
 * is made: there are many of them and most are small.
 */
function petal(
  smith: Smith,
  bench: Bench,
  spine: (t: number) => Vec2,
  wide: (t: number) => number,
  { thick, color, wire, steps }: { thick: number; color: (t: number) => Vec3; wire: number; steps: number }
) {
  const flat: Bench = { ...bench, o: [0, 0, 0] };
  // The surface and both wires ask for the same few places again and again.
  const known = new Map<number, { x: number; y: number; ax: number; ay: number; w: number; t: number; u: Vec3 }>();
  /** At `s` of its length: where, which way is across, and how wide it is there. */
  const at = (s: number) => {
    const had = known.get(s);
    if (had) return had;
    // Closer steps towards the end, which is where it is round. `tube` looks half
    // a step past both ends to find its slope there, so it is held to 0..1.
    const t = 1 - (1 - Math.max(0, Math.min(1, s))) ** 1.6;
    const [x, y] = spine(t);
    const [a, b] = [spine(Math.max(0, t - 0.01)), spine(Math.min(1, t + 0.01))];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ax, ay] = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
    const place = { x, y, ax, ay, w: wide(t), t, u: on(flat, ax, ay, 0) };
    known.set(s, place);
    return place;
  };
  const SIDES = 8;
  smith.cover(steps, SIDES, (i, j) => {
    const { x, y, ax, ay, w, t } = at(i / steps);
    const b = (j / SIDES) * Math.PI * 2;
    const [c, s] = [Math.cos(b), Math.sin(b)];
    const deep = Math.min(thick, w);
    const side = (c * deep) / (w || 1);
    return {
      p: on(bench, x + ax * c * w, y + ay * c * w, s * deep),
      n: unit(on(flat, ax * side, ay * side, s)),
      c: color(t),
      finish: 0.12
    };
  });
  if (!wire) return;
  for (const edge of [-1, 1])
    smith.tube(
      (s) => {
        const { x, y, ax, ay, w, u } = at(s);
        return { mid: on(bench, x + ax * w * edge, y + ay * w * edge, 0), u, v: bench.out };
      },
      { steps, sides: 4, r: wire }
    );
}

const curve = ([a, b, c, d]: Vec2[], t: number): Vec2 => {
  const u = 1 - t;
  return [0, 1].map(
    (k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]
  ) as Vec2;
};
/** A fleur's side petal: up and out, over, and curled back in. */
const CURL: Vec2[][] = [
  [[0.04, -0.1], [0.16, 0.5], [0.5, 0.98], [0.9, 0.8]],
  [[0.9, 0.8], [1.26, 0.62], [1.22, 0.1], [0.84, 0.18]]
];

/**
 * The lily on point `k`, standing `off` it; `leaf` is its middle one, where no
 * heart or stone is.
 */
function fleur(smith: Smith, k: number, size: number, { leaf = false, off = -1 } = {}) {
  const bench = benchAt((k / CROWN.points) * Math.PI * 2, CROWN.rise * CROWN.peak(k) - 3, off);
  const wire = 1.5;
  const steps = Math.round(4 + size * 0.45);
  for (const side of [-1, 1])
    petal(
      smith,
      bench,
      (t) => {
        const [x, y] = t < 0.5 ? curve(CURL[0], t * 2) : curve(CURL[1], t * 2 - 1);
        return [x * size * side, y * size];
      },
      // Slim where it is tied, full over the top, and its end rounded off.
      (t) =>
        size *
        (0.06 + 0.17 * Math.sin(Math.PI * t * 0.9) ** 0.8) *
        Math.sqrt(1 - Math.min(1, Math.max(0, (t - 0.86) / 0.14)) ** 2),
      { thick: 3.6, color: blend(MINT, AQUA, MINT), wire, steps }
    );
  if (leaf) {
    const tall = size * 1.45;
    petal(smith, bench, (t) => [0, tall * t], (t) => size * 0.3 * Math.sin(Math.PI * t ** 0.75), {
      thick: 4.5,
      color: blend(MINT, AQUA, ORCHID),
      wire,
      steps: 9
    });
  }
  // The knot that ties the petals to the point.
  smith.ball(on(bench, 0, 1, 1 - off), 4.6, GOLD);
}

/** An orchid lying on the crown: six petals, pale in the middle, and a pearl. */
function orchid(smith: Smith, a: number, h: number, size: number, turn = 0) {
  const bench = benchAt(a, h, 1.5);
  for (let i = 0; i < 6; i++) {
    const way = turn + (i / 6) * Math.PI * 2;
    const [c, s] = [Math.sin(way), Math.cos(way)];
    petal(
      smith,
      bench,
      (t) => [c * size * (0.12 + 0.88 * t), s * size * (0.12 + 0.88 * t)],
      (t) => size * 0.25 * Math.sin(Math.PI * t ** 0.8),
      { thick: 2.4, color: blend(BLUSH, ORCHID, ORCHID), wire: 0, steps: 6 }
    );
  }
  smith.ball(on(bench, 0, 0, 2), size * 0.2, PEARL);
}

/**
 * Everything but the stones, as loose triangles. The heart starts at vertex
 * `heartFrom`: it beats and grows under the pointer, and the rest does not.
 */
export function buildRegalia(): { data: Float32Array; heartFrom: number } {
  const smith = goldsmith();
  smith.rope(FACE.x, FACE.y, 4, RING.major, RING.r, 30, 260);
  // Fainter than on the heart: this photo is large, and the face is the point.
  smith.glass(FACE.x, FACE.y, 2, FACE.r + 2, [0.4, 0.55, 0]);

  // The laurel: from the ribbon up both sides to the crown, in pairs of leaves.
  const R = 168;
  const FIRST = 0.36;
  const EACH = 0.158;
  for (const side of [-1, 1]) {
    /** Round the wreath from its bottom: where, which way it grows, and outwards. */
    const at = (turn: number) => {
      const [c, s] = [Math.sin(turn), Math.cos(turn)];
      return { out: [side * c, s] as const, grow: [side * s, -c] as const };
    };
    smith.tube(
      (t) => {
        const { out } = at(FIRST - 0.1 + t * (LEAVES * EACH));
        const p: Vec3 = [FACE.x + out[0] * R, FACE.y + out[1] * R, -8];
        return { mid: p, u: [out[0], out[1], 0], v: [0, 0, 1] };
      },
      { steps: 48, sides: 6, r: 3 }
    );
    for (let i = 0; i < LEAVES; i++) {
      const { out, grow } = at(FIRST + i * EACH);
      const long = LEAF * (0.95 - i * 0.018);
      for (const lean of [-0.5, 0.62]) {
        const [c, s] = [Math.cos(lean), Math.sin(lean)];
        const along = [grow[0] * c + out[0] * s, grow[1] * c + out[1] * s];
        const across = [-along[1], along[0]];
        // A leaf: widest a third of the way up, ridged down its middle, its tip
        // bending back. The two halves face apart, so one is lit and one is not.
        for (const half of [-1, 1])
          smith.cover(8, 2, (u, v) => {
            const t = u / 8;
            const wide = long * 0.2 * Math.sin(Math.PI * t ** 0.8) * (v / 2) * half;
            const lift = Math.sin(Math.PI * t) * 7 - Math.abs(wide) * 0.45;
            return {
              p: [
                FACE.x + out[0] * R + along[0] * long * t + across[0] * wide,
                FACE.y + out[1] * R + along[1] * long * t + across[1] * wide,
                (lean > 0 ? -4 : 2) + lift
              ],
              n: unit([
                across[0] * half * 0.6 - along[0] * (0.5 - t) * 0.9,
                across[1] * half * 0.6 - along[1] * (0.5 - t) * 0.9,
                1
              ]),
              c: GOLD,
              finish: 1
            };
          });
      }
    }
  }

  // The ribbon the name is on: wine enamel between two gold edges.
  const { half, sweep } = RIBBON;
  smith.cover(28, 4, (i, j) => {
    const q = (i / 28 - 0.5) * 2 * sweep;
    return {
      p: ribbonAt(q, (j / 2 - 1) * half),
      n: unit([Math.sin(q) * 0.6, (j / 2 - 1) * 0.5, Math.cos(q)]),
      c: WINE,
      finish: 0
    };
  });
  for (const edge of [-half, half])
    smith.tube(
      (t) => {
        const q = (t - 0.5) * 2 * sweep;
        return { mid: ribbonAt(q, edge), u: unit([Math.sin(q), 0, Math.cos(q)]), v: [0, 1, 0] };
      },
      { steps: 40, sides: 8, r: 4 }
    );
  // The ribbon's ends are closed with a pin, or its gold edges would stop in mid air.
  for (const q of [-sweep, sweep])
    smith.tube(
      (t) => ({ mid: ribbonAt(q, (t - 0.5) * 2 * half), u: [1, 0, 0], v: [0, 0, 1] }),
      { steps: 4, sides: 8, r: 4 }
    );

  smith.crown(CROWN);
  // Behind the heart, so its petals open from under it.
  fleur(smith, 0, 35, { off: -9 });
  for (const side of [-1, 1]) {
    fleur(smith, side, 27, { off: -4 });
    fleur(smith, side * 2, 25, { leaf: true });
    fleur(smith, side * 3, 17, { leaf: true });
    fleur(smith, side * 4, 17, { leaf: true });
  }
  fleur(smith, CROWN.points / 2, 17, { leaf: true });
  // One under the heart between the two stones of the band, and one past each.
  orchid(smith, 0, -23.5, 17);
  orchid(smith, 0, 19, 11);
  for (const side of [-1, 1]) {
    orchid(smith, side * 1.02, -23.5, 13, 0.3);
    orchid(smith, (side * Math.PI * 2) / CROWN.points, 16, 9);
  }

  // The heart: the lev page's own outline, puffed up, with a gold edge.
  const heartFrom = smith.count();
  const outline = heartOutline(72).map(([x, y]) => [x * HEART.size, y * HEART.size]);
  const PUFF = 13;
  smith.cover(72, 8, (i, j) => {
    const [x, y] = outline[i % 72];
    const s = 1 - j / 8;
    const up = Math.sqrt(1 - s * s);
    const reach = Math.hypot(x, y) || 1;
    return {
      p: [HEART.x + x * s, HEART.y + y * s, HEART.z + PUFF * up],
      n: unit([(x / reach) * s, (y / reach) * s, 0.25 + up]),
      c: [1, 0.1, 0.46],
      finish: 0.3
    };
  });
  smith.tube(
    (t) => {
      const [x, y] = outline[Math.round(t * 72) % 72];
      const reach = Math.hypot(x, y) || 1;
      return { mid: [HEART.x + x, HEART.y + y, HEART.z], u: [x / reach, y / reach, 0], v: [0, 0, 1] };
    },
    { steps: 72, sides: 7, r: 2.4 }
  );

  return { data: smith.done(), heartFrom };
}
