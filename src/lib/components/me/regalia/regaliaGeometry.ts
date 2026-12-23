/**
 * The member's regalia on `/me`: the crown on their head, a laurel and a twisted
 * ring round their photo, a ribbon for their name, and where every stone goes.
 * The gold is made with the same bench as the heart's (`components/gold`).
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
  unit,
  WINE,
  type CrownSpec,
  type Vec3
} from '../../gold/shapes.js';
import type { StoneKey } from '$lib/me/regalia.js';

export const VIEW = { w: 500, h: 700 };

export const FACE = { x: 0, y: -28, r: 134 };
const RING = { major: 144, r: 12 };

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
    { y: 47, r: 7 }
  ],
  wire: 2.6,
  pearl: (k) => (k === 0 || k === 1 || k === 9 ? 0 : 7.5)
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
