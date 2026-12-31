import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { spread, stepFor } from './bidLine';

describe('the numbers on one line', () => {
  it('keeps them in order, apart, and inside the line', () => {
    fc.assert(
      fc.property(fc.uniqueArray(fc.integer({ min: 0, max: 100_000 }), { minLength: 2, maxLength: 9 }), (raw) => {
        const at = spread([...raw].sort((a, b) => a - b));
        const least = Math.min(15, 86 / (raw.length - 1));
        expect(at[0]).toBeGreaterThanOrEqual(7 - 1e-6);
        expect(at.at(-1)).toBeLessThanOrEqual(93 + 1e-6);
        for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(least - 1e-6);
      })
    );
  });

  it('one number stands in the middle', () => expect(spread([80])).toEqual([50]));

  it.each([[0, 1], [12, 1], [100, 5], [500, 20], [2500, 100], [60_000, 2000]])('a step from %i is %i', (v, s) =>
    expect(stepFor(v)).toBe(s)
  );
});
