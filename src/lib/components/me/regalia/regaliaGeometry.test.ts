/** The regalia is sound, stays in its box, and leaves room for a finger. */
import { describe, expect, it } from 'vitest';
import { GOLDWORK_STRIDE } from '../../gold/shapes.js';
import { DIAMOND, FACE, HEART, RIBBON, SEATS, VIEW, buildRegalia } from './regaliaGeometry.js';

const { data, heartFrom } = buildRegalia();

describe('regalia geometry', () => {
  it('is whole triangles of finite numbers, inside its box', () => {
    expect(data.length % (GOLDWORK_STRIDE * 3)).toBe(0);
    expect(heartFrom % 3).toBe(0);
    expect(data.every(Number.isFinite)).toBe(true);
    let [x, top] = [0, 0];
    for (let i = 0; i < data.length; i += GOLDWORK_STRIDE) {
      x = Math.max(x, Math.abs(data[i]));
      top = Math.min(top, data[i + 1]);
    }
    expect(x).toBeLessThan(VIEW.w / 2);
    // Room above the heart, or a tilt would push it off the top of the screen.
    expect(top).toBeGreaterThan(-VIEW.h / 2 + 20);
  });

  it('keeps every stone a finger away from the next and off the photo', () => {
    const places = [HEART, ...Object.values(SEATS)];
    for (const a of places) {
      expect(Math.hypot(a.x - FACE.x, a.y - FACE.y)).toBeGreaterThan(FACE.r);
      for (const b of places)
        if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(70);
    }
  });

  it('keeps the diamond below the name', () => {
    const top = DIAMOND.y - DIAMOND.r * (0.36 * Math.cos(DIAMOND.tilt) + 0.56 * Math.sin(DIAMOND.tilt));
    expect(top).toBeGreaterThan(RIBBON.y + RIBBON.half + 4);
  });
});
