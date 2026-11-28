import { describe, expect, it } from 'vitest';
import { normalizeStakeTerms, signedOn, stakeTermsProblem, stakeValue, standingRound } from './terms';

describe('stake terms', () => {
  it('normalises unknown kinds to total and bad numbers to 0', () => {
    const t = normalizeStakeTerms({ name: ' land ', kindOf: 'weird' as any, price: 'x' as any });
    expect(t).toMatchObject({ name: 'land', kindOf: 'total', price: 0, hm: null });
  });

  it('says what is missing', () => {
    expect(stakeTermsProblem(normalizeStakeTerms({ price: 5 }))).toBe('nameRequired');
    expect(stakeTermsProblem(normalizeStakeTerms({ name: 'a' }))).toBe('priceRequired');
    expect(stakeTermsProblem(normalizeStakeTerms({ name: 'a', price: 5, kindOf: 'perUnit' }))).toBe('quantityRequired');
    expect(stakeTermsProblem(normalizeStakeTerms({ name: 'a', price: 5, kindOf: 'monthly' }))).toBe('periodRequired');
    expect(
      stakeTermsProblem(normalizeStakeTerms({ name: 'a', price: 5, kindOf: 'monthly', start: '2027-02-01', end: '2027-01-01' }))
    ).toBe('periodOrder');
    expect(stakeTermsProblem(normalizeStakeTerms({ name: 'a', price: 5 }))).toBeNull();
  });

  it('values a resource the way any received resource is valued', () => {
    expect(stakeValue(normalizeStakeTerms({ name: 'land', kindOf: 'total', price: 1_000_000 }))).toBe(1_000_000);
    expect(stakeValue(normalizeStakeTerms({ name: 'beds', kindOf: 'perUnit', price: 300, hm: 4 }))).toBe(1200);
    const year = stakeValue(
      normalizeStakeTerms({ name: 'rent', kindOf: 'monthly', price: 8000, start: '2027-01-01T00:00:00Z', end: '2028-01-01T00:00:00Z' })
    );
    expect(year).toBeGreaterThan(95_900);
    expect(year).toBeLessThan(96_100);
  });

  it('the standing round is the highest, and a vote belongs to its round', () => {
    const r = (ordern: number) => ({ ...normalizeStakeTerms({ name: 'a', price: 1 }), ordern });
    expect(standingRound([r(1), r(3), r(2)])?.ordern).toBe(3);
    expect(standingRound([])).toBeNull();
    const vots = [
      { userId: '1', order: 1, what: true },
      { userId: '2', order: 2, what: true },
      { userId: '2', order: 2, what: true }
    ];
    expect(signedOn(vots, 1)).toEqual(['1']);
    expect(signedOn(vots, 2)).toEqual(['2']);
  });
});
