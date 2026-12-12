import { describe, it, expect } from 'vitest';
import { compareRequirement } from './requirementCompare';

describe('compareRequirement', () => {
  it('hides the box when nothing was asked and nothing is held', () => {
    expect(compareRequirement([], []).mode).toBe('hidden');
    expect(compareRequirement(null, undefined).mode).toBe('hidden');
  });

  it('shows what the candidate brings as information when nothing was asked', () => {
    const r = compareRequirement([], ['design']);
    expect(r.mode).toBe('notRequired');
    expect(r.extra).toEqual(['design']);
    expect(r.noneHeld).toBe(false);
  });

  it('marks noneHeld when something was asked and the candidate holds none of it', () => {
    const r = compareRequirement(['a', 'b'], []);
    expect(r).toMatchObject({ mode: 'compare', matched: [], missing: ['a', 'b'], noneHeld: true });
    expect(compareRequirement(['a'], ['z'])).toMatchObject({ noneHeld: true, extra: ['z'] });
  });

  it('splits matched, missing and extra', () => {
    expect(compareRequirement(['a', 'b', 'c'], ['b', 'c', 'd'])).toEqual({
      mode: 'compare',
      matched: ['b', 'c'],
      missing: ['a'],
      extra: ['d'],
      noneHeld: false
    });
  });

  it('ignores blanks and duplicates', () => {
    expect(compareRequirement(['a', 'a', '', null], [' a ', undefined])).toMatchObject({
      matched: ['a'],
      missing: [],
      noneHeld: false
    });
  });
});
