import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CubicBezierCurve3, PerspectiveCamera, TubeGeometry, Vector3 } from 'three';
import {
  HEART_RATIO,
  HEART_SCALE,
  THREAD_COLORS,
  frameHeart,
  heart,
  mirrorKnot,
  pageToWorld,
  strandAngle,
  writeTube
} from './heartThreads.js';

const FOV = 34;

/** Where a world point lands on the canvas, in CSS pixels, by three's own camera. */
function project(canvas: { w: number; h: number }, cam: ReturnType<typeof frameHeart>, p: Vector3) {
  const camera = new PerspectiveCamera(FOV, canvas.w / canvas.h, 0.1, 2000) as PerspectiveCamera & {
    position: Vector3;
  };
  camera.position.set(cam.x, cam.y, cam.z);
  camera.updateMatrixWorld();
  const v = p.clone().project(camera);
  return { x: ((v.x + 1) / 2) * canvas.w, y: ((1 - v.y) / 2) * canvas.h };
}

describe('frameHeart', () => {
  const cases = [
    { canvas: { w: 1440, h: 920 }, box: { x: 720, y: 440, w: 416 } },
    { canvas: { w: 390, h: 1400 }, box: { x: 195, y: 330, w: 300 } },
    { canvas: { w: 1100, h: 900 }, box: { x: 318, y: 610, w: 250 } }
  ];

  it.each(cases)('puts the heart exactly over its box ($canvas.w wide)', ({ canvas, box }) => {
    const cam = frameHeart(canvas, box, FOV);
    let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let k = 0; k < 720; k++) {
      const { x, y } = project(canvas, cam, heart((k / 720) * Math.PI * 2, new Vector3()));
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    expect(left).toBeCloseTo(box.x - box.w / 2, 0);
    expect(right).toBeCloseTo(box.x + box.w / 2, 0);
    const height = box.w / HEART_RATIO;
    expect(Math.abs(top - (box.y - height / 2))).toBeLessThan(2);
    expect(Math.abs(bottom - (box.y + height / 2))).toBeLessThan(2);
  });

  it('brings a page point back to the same pixel', () => {
    const { canvas, box } = cases[0];
    const cam = frameHeart(canvas, box, FOV);
    const [x, y] = pageToWorld(canvas, cam, 338, 402);
    const back = project(canvas, cam, new Vector3(x, y, 0));
    expect(back.x).toBeCloseTo(338, 3);
    expect(back.y).toBeCloseTo(402, 3);
  });
});

describe('mirrorKnot', () => {
  const knots = [0, 1, 2, 3].flatMap((strand) =>
    [0.1, 0.4, 0.835].map((u) => ({ strand, u, dir: 1 as const, from: 180, pull: 0.3, pull2: 0.6 }))
  );

  it.each(knots)('leaves the heart at the mirrored point (strand $strand, u $u)', (knot) => {
    const m = mirrorKnot(knot);
    const a = heart(strandAngle(knot.u, knot.strand), new Vector3());
    const b = heart(strandAngle(m.u, m.strand), new Vector3());
    expect(b.x).toBeCloseTo(-a.x, 9);
    expect(b.y).toBeCloseTo(a.y, 9);
    // and peels off the mirrored way
    const a2 = heart(strandAngle(knot.u + 0.01 * knot.dir, knot.strand), new Vector3());
    const b2 = heart(strandAngle(m.u + 0.01 * m.dir, m.strand), new Vector3());
    expect(b2.x).toBeCloseTo(-a2.x, 9);
  });

  it('swaps the side a thread arrives from, and leaves "from above" alone', () => {
    expect(mirrorKnot({ ...knots[0], from: 180 }).from).toBe(0);
    expect(mirrorKnot({ ...knots[0], from: 0 }).from).toBe(180);
    expect(mirrorKnot({ ...knots[0], from: 90 }).from).toBe(90);
  });
});

describe('writeTube', () => {
  const SEG = 24;
  const RAD = 6;
  const b = [1, 0.8, 0.1, 2, 1.1, 0.05, 3, -0.4, 0, 4, -0.4, 0];
  const curve = new CubicBezierCurve3(
    new Vector3(1, 0.8, 0.1),
    new Vector3(2, 1.1, 0.05),
    new Vector3(3, -0.4, 0),
    new Vector3(4, -0.4, 0)
  );
  const pos = new Float32Array((SEG + 1) * (RAD + 1) * 3);
  const nor = new Float32Array(pos.length);
  writeTube(b, 0.02, SEG, RAD, pos, nor);

  it('fills the same buffers TubeGeometry would', () => {
    const tube = new TubeGeometry(curve as never, SEG, 0.02, RAD, false);
    expect(tube.attributes.position.array.length).toBe(pos.length);
  });

  it('keeps every vertex one radius from the curve, with its normal pointing out', () => {
    for (let i = 0; i <= SEG; i++) {
      const centre = curve.getPoint(i / SEG);
      for (let j = 0; j <= RAD; j++) {
        const k = (i * (RAD + 1) + j) * 3;
        const out = new Vector3(pos[k], pos[k + 1], pos[k + 2]).sub(centre);
        const normal = new Vector3(nor[k], nor[k + 1], nor[k + 2]);
        expect(out.length()).toBeCloseTo(0.02, 5);
        expect(normal.length()).toBeCloseTo(1, 5);
        expect(out.normalize().dot(normal)).toBeCloseTo(1, 4);
      }
    }
  });

  it('winds its faces outward, the side the shader draws', () => {
    const index = new TubeGeometry(curve as never, SEG, 0.02, RAD, false).index!.array;
    const at = (n: number) => new Vector3(pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]);
    const normalAt = (n: number) => new Vector3(nor[n * 3], nor[n * 3 + 1], nor[n * 3 + 2]);
    for (let f = 0; f < index.length; f += 3) {
      const [p, q, r] = [index[f], index[f + 1], index[f + 2]];
      const face = at(q).sub(at(p)).cross(at(r).sub(at(p)));
      expect(face.dot(normalAt(p))).toBeGreaterThan(0);
    }
  });
});

describe('the page and the scene use one palette', () => {
  const css = readFileSync('src/lib/components/main/fpage.svelte', 'utf8');
  /** The `--hm-t0..3` declared in the first block that opens with `selector {`. */
  const tokens = (selector: string) => {
    const start = css.indexOf(`\n  ${selector} {`);
    const block = css.slice(start, css.indexOf('\n  }', start));
    return [0, 1, 2, 3].map((i) => block.match(new RegExp(`--hm-t${i}: (#[0-9a-f]{6})`))?.[1]);
  };

  it.each([
    ['.hm', THREAD_COLORS.personal.light],
    [':global(html.dark) .hm', THREAD_COLORS.personal.dark],
    [':global(html.business) .hm', THREAD_COLORS.business.light],
    [':global(html.business.dark) .hm', THREAD_COLORS.business.dark]
  ])('%s', (selector, colors) => {
    expect(tokens(selector)).toEqual(colors);
  });
});

it('the heart is as wide as its scale says', () => {
  const xs = Array.from({ length: 720 }, (_, k) => heart((k / 720) * Math.PI * 2, new Vector3()).x);
  expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(2 * HEART_SCALE, 3);
});
