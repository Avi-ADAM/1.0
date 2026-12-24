import { describe, expect, it } from 'vitest';
import { coverLine, coverPercent, coverStage } from './coverView';

describe('what a split screen says about the two steps', () => {
  it.each([
    [{ need: 0, cover: 0, surplus: 500 }, 'covered', 100],
    [{ need: 400, cover: 400, surplus: 100 }, 'over', 100],
    [{ need: 400, cover: 400, surplus: 0 }, 'exact', 100],
    [{ need: 2000, cover: 1000, surplus: 0 }, 'short', 50],
    [{ need: 124272.95, cover: 1000, surplus: 0 }, 'short', 0.8],
    // A hair short is not all of it.
    [{ need: 1000, cover: 999.99, surplus: 0 }, 'short', 99]
  ])('%o → %s, %s%%', (steps, stage, percent) => {
    expect(coverStage(steps)).toBe(stage);
    expect(coverPercent(steps)).toBe(percent);
  });

  it('a line of the calculation: covered for more than they brought is nothing missing', () => {
    expect(coverLine(10000, 7000)).toEqual({ value: 10000, before: 7000, missing: 3000 });
    expect(coverLine(100, 130)).toEqual({ value: 100, before: 100, missing: 0 });
    expect(coverLine(100, undefined)).toEqual({ value: 100, before: 0, missing: 100 });
  });
});
