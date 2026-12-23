/** The heart's geometry is sound, and every diamond is set on it. */
import { describe, expect, it } from 'vitest';
import {
  CROWN,
  DEPTH,
  GEM_STRIDE,
  GOLDWORK_STRIDE,
  HEART_STRIDE,
  PORTRAIT,
  VIEW_H,
  VIEW_W,
  buildGem,
  buildGoldwork,
  buildHeart,
  heartOutline,
  surfaceDepth
} from './heartGeometry.js';
import { GEMS } from './heartGems.js';

const KINDS = ['sugg', 'pend', 'asks', 'welc', 'betaha', 'desi', 'fiap', 'ppmash', 'pmashs', 'pmaap', 'askmap'];

describe('geometry', () => {
  it('is whole triangles of finite numbers, with unit normals', () => {
    const goldwork = buildGoldwork();
    for (const [data, stride] of [
      [buildHeart(), HEART_STRIDE],
      [buildGem(), GEM_STRIDE],
      [goldwork.data, GOLDWORK_STRIDE]
    ] as const) {
      expect(data.length % (stride * 3)).toBe(0);
      expect(data.every(Number.isFinite)).toBe(true);
      for (let i = 0; i < data.length; i += stride)
        expect(Math.hypot(data[i + 3], data[i + 4], data[i + 5])).toBeCloseTo(1, 4);
    }
    expect(goldwork.crownFrom % 3).toBe(0);
  });

  it('is symmetric, stays in its box, and comes to a point', () => {
    const outline = heartOutline();
    for (const [x, y] of outline) {
      expect(Math.abs(x)).toBeLessThanOrEqual(VIEW_W / 2);
      expect(Math.abs(y)).toBeLessThanOrEqual(VIEW_H / 2);
      expect(outline.some(([a, b]) => Math.hypot(a + x, b - y) < 1e-6)).toBe(true);
    }
    expect(outline[outline.length / 2]).toEqual([0, 318]);
  });

  it('swells towards the middle', () => {
    expect(surfaceDepth(0, -20)).toBe(DEPTH);
    expect(surfaceDepth(0, 318)).toBeLessThan(5);
    expect(surfaceDepth(100, 0)).toBeGreaterThan(surfaceDepth(240, 0));
  });

  it('keeps the crown clear of the photo and of the diamonds beside it', () => {
    const { data, crownFrom } = buildGoldwork();
    let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let i = crownFrom * GOLDWORK_STRIDE; i < data.length; i += GOLDWORK_STRIDE) {
      [left, right] = [Math.min(left, data[i]), Math.max(right, data[i])];
      [top, bottom] = [Math.min(top, data[i + 1]), Math.max(bottom, data[i + 1])];
    }
    expect(left).toBeCloseTo(-right, 0);
    expect(right).toBeGreaterThan(CROWN.half);
    expect(top).toBeGreaterThan(PORTRAIT.y + PORTRAIT.r);
    for (const g of GEMS) {
      const beside = g.y > top && g.y < bottom;
      if (beside) expect(Math.abs(g.x) - 42, g.key).toBeGreaterThan(right - 5);
      else expect(g.y < top || g.y - 42 > bottom, g.key).toBe(true);
    }
  });

  it('engraves a different sign on every diamond', () => {
    expect(GEMS.every((g) => g.icon)).toBe(true);
    expect(new Set(GEMS.map((g) => g.icon)).size).toBe(GEMS.length);
  });

  it('sets a diamond for every kind, on the heart and apart from the others', () => {
    expect(GEMS.map((g) => g.key).sort()).toEqual([...KINDS].sort());
    for (const g of GEMS) {
      expect(surfaceDepth(g.x, g.y), g.key).toBeGreaterThan(20);
      for (const other of GEMS)
        if (other !== g) expect(Math.hypot(g.x - other.x, g.y - other.y)).toBeGreaterThan(90);
    }
  });
});
