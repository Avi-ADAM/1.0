/**
 * heartThreads.js — the geometry the homepage's heart shares with its page.
 *
 * `ThreadHeart.svelte` (WebGL) and `HeartStill.svelte` (the drawing shown when
 * there is no scene) draw the same four strands, and the scene's threads end
 * at real elements of the page. What both sides must agree on lives here, pure
 * and tested: the curve, the camera that puts the heart exactly over its box,
 * and the tube a thread is drawn as.
 *
 * World units: the heart is centred on the origin and is `2 * HEART_SCALE`
 * wide. Page units are CSS pixels from the canvas's top-left corner.
 */

export const TAU = Math.PI * 2;
export const HEART_SCALE = 1.12;
/** The heart's vertical middle in world units: its tip is longer than its lobes. */
export const HEART_MID_Y = -0.0565;
/** width / height of the heart; the page's box is laid out with this ratio. */
export const HEART_RATIO = 1.105;

/**
 * The strands' colours, by theme and mode. The page draws the beads and the
 * still heart with the same four as `--hm-t0..3` (fpage.svelte); a test holds
 * the two lists together.
 */
export const THREAD_COLORS = {
  personal: {
    light: ['#b98510', '#d6247f', '#c9a032', '#15849c'],
    dark: ['#f0c040', '#ff5cad', '#ffe7a0', '#3cc4de']
  },
  business: {
    light: ['#1d4ed8', '#64748b', '#94a3b8', '#0e7490'],
    dark: ['#60a5fa', '#cbd5e1', '#94a3b8', '#38bdf8']
  }
};

/** Thickness = share: the tube radius of a partner who holds `share` percent. */
export const radiusOf = (/** @type {number} */ share) => 0.0055 + 0.00032 * share;

/**
 * The classic parametric heart. `t = 0` is the notch, `t = π` the tip.
 * @template {{ set: (x: number, y: number, z: number) => any }} V
 * @param {number} t
 * @param {V} out
 * @returns {V}
 */
export function heart(t, out) {
  const s = Math.sin(t);
  const x = 16 * s * s * s;
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  out.set((x / 16) * HEART_SCALE, (y / 16) * HEART_SCALE + 0.12, 0);
  return out;
}

/** Where on the outline strand `i` is at `u`: they start a quarter turn apart. */
export const strandAngle = (/** @type {number} */ u, /** @type {number} */ i) =>
  TAU * (u + i * 0.25);

/** Each strand runs a little inside the last, so four read as a braid. */
export const strandInset = (/** @type {number} */ i) => 1 - i * 0.045;

/**
 * @typedef {Object} Knot where a thread leaves the heart and how it arrives
 * @property {number} strand 0..3
 * @property {number} u where on the strand it leaves
 * @property {1 | -1} dir which way along the strand it peels off
 * @property {number} from the side it reaches its bead from, in degrees:
 *   0 = from the right, 90 = from above, 180 = from the left
 * @property {number} pull how long it keeps the heart's direction (share of the way)
 * @property {number} pull2 how long it runs straight into the bead
 */

/**
 * The same knot seen in a mirror. The page's knots are written for a
 * right-to-left layout; a left-to-right one swaps the sides, and the heart is
 * symmetric, so the thread has to leave from the mirrored point of the curve.
 * @template {Knot} K
 * @param {K} knot
 * @returns {K}
 */
export function mirrorKnot(knot) {
  const u = -knot.u - knot.strand * 0.5;
  return {
    ...knot,
    u: ((u % 1) + 1) % 1,
    dir: /** @type {1 | -1} */ (-knot.dir),
    from: 180 - knot.from
  };
}

/**
 * The camera that shows the heart exactly over a box on the page.
 * @param {{ w: number, h: number }} canvas
 * @param {{ x: number, y: number, w: number }} box the heart's box: centre and width
 * @param {number} fov vertical field of view, degrees
 * @returns {{ unit: number, x: number, y: number, z: number }} px per world
 *   unit at z = 0, and the camera's position
 */
export function frameHeart(canvas, box, fov) {
  const unit = box.w / (2 * HEART_SCALE);
  return {
    unit,
    x: (canvas.w / 2 - box.x) / unit,
    y: (box.y - canvas.h / 2) / unit + HEART_MID_Y,
    z: canvas.h / unit / (2 * Math.tan((fov * Math.PI) / 360))
  };
}

/**
 * A page point on the world's z = 0 plane, for a camera from `frameHeart`.
 * @param {{ w: number, h: number }} canvas
 * @param {{ unit: number, x: number, y: number }} cam
 * @param {number} px
 * @param {number} py
 * @returns {[number, number]}
 */
export function pageToWorld(canvas, cam, px, py) {
  return [(px - canvas.w / 2) / cam.unit + cam.x, (canvas.h / 2 - py) / cam.unit + cam.y];
}

/**
 * Write a tube along a cubic Bézier into existing buffers, in TubeGeometry's
 * vertex order. The threads follow the turning heart, so they are rebuilt on
 * every frame, and a new TubeGeometry each time would be megabytes of garbage
 * a second. They lie almost flat on the page, which makes the frame simple:
 * one side vector in the page's plane, the other across it, never twisting.
 * @param {ArrayLike<number>} b twelve numbers: four control points
 * @param {number} r radius
 * @param {number} segments
 * @param {number} radial
 * @param {Float32Array} pos
 * @param {Float32Array} nor
 */
export function writeTube(b, r, segments, radial, pos, nor) {
  let k = 0;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const q = 1 - t;
    const c0 = q * q * q;
    const c1 = 3 * q * q * t;
    const c2 = 3 * q * t * t;
    const c3 = t * t * t;
    const d0 = 3 * q * q;
    const d1 = 6 * q * t;
    const d2 = 3 * t * t;
    const px = c0 * b[0] + c1 * b[3] + c2 * b[6] + c3 * b[9];
    const py = c0 * b[1] + c1 * b[4] + c2 * b[7] + c3 * b[10];
    const pz = c0 * b[2] + c1 * b[5] + c2 * b[8] + c3 * b[11];
    let tx = d0 * (b[3] - b[0]) + d1 * (b[6] - b[3]) + d2 * (b[9] - b[6]);
    let ty = d0 * (b[4] - b[1]) + d1 * (b[7] - b[4]) + d2 * (b[10] - b[7]);
    let tz = d0 * (b[5] - b[2]) + d1 * (b[8] - b[5]) + d2 * (b[11] - b[8]);
    const len = Math.hypot(tx, ty, tz) || 1;
    tx /= len;
    ty /= len;
    tz /= len;
    // n = t × z, m = t × n
    const flat = Math.hypot(tx, ty) || 1;
    const nx = ty / flat;
    const ny = -tx / flat;
    const mx = -tz * ny;
    const my = tz * nx;
    const mz = tx * ny - ty * nx;
    for (let j = 0; j <= radial; j++) {
      const v = (j / radial) * TAU;
      const s = Math.sin(v);
      const c = -Math.cos(v);
      const x = c * nx + s * mx;
      const y = c * ny + s * my;
      const z = s * mz;
      nor[k] = x;
      nor[k + 1] = y;
      nor[k + 2] = z;
      pos[k] = px + r * x;
      pos[k + 1] = py + r * y;
      pos[k + 2] = pz + r * z;
      k += 3;
    }
  }
}
