import { describe, it, expect } from 'vitest';
import { applicationTerms, askedOver, askedPrice, resourcePeriods, resourceValue, roundTerms, sidesOf } from './value';

const year = { start: '2026-01-01T00:00:00Z', end: '2027-01-01T06:00:00Z' }; // 365.25 days

describe('what a resource is worth', () => {
  it('a whole price, units, months and years', () => {
    expect(resourceValue({ kindOf: 'total', price: 900, units: 4 })).toBe(900);
    expect(resourceValue({ kindOf: 'perUnit', price: 12.5, units: 4 })).toBe(50);
    expect(resourceValue({ kindOf: 'monthly', price: 100, ...year })).toBeCloseTo(1200, 9);
    expect(resourceValue({ kindOf: 'yearly', price: 100, ...year })).toBeCloseTo(100, 9);
  });

  it('no dates is one price, a reversed span is nothing, no kind is a whole price', () => {
    expect(resourcePeriods({ kindOf: 'monthly' })).toBeNull();
    expect(resourceValue({ kindOf: 'monthly', price: 100 })).toBe(100);
    expect(resourceValue({ kindOf: 'yearly', price: 100, start: year.end, end: year.start })).toBe(0);
    expect(resourceValue({ price: 70 })).toBe(70);
    expect(resourceValue({ kindOf: 'perUnit', price: 70, units: null })).toBe(0);
  });

});

describe('the number that is recorded is one somebody offered and the other side approved', () => {
  const open = { kindOf: 'total', easy: 60, price: 40 };
  const sp = { myp: 100, kindOf: 'total' };
  const r = (ordern: number, proposedBy: string, a: any) => ({ attributes: { ordern, proposedBy, ...a } });

  it('is the last round, or the rikma’s offer when nobody moved it — never one in between', () => {
    expect(applicationTerms({ sp, open }).price).toBe(60);
    expect(applicationTerms({ sp, open, round: { easy: 100 } }).price).toBe(100);
    expect(applicationTerms({ sp, open, round: { kindOf: 'total' } }).price).toBe(60);
    expect(applicationTerms({ sp, open: { price: 40 } }).price).toBe(40);
  });

  it('takes a zero for an answer: "nothing for it" does not fall back to the price', () => {
    expect(roundTerms({ easy: 0 })).toEqual({ easy: 0, price: 0 });
    expect(applicationTerms({ sp, open, round: { easy: 0 } }).price).toBe(0);
  });

  it('an ask that differs is a round of its own; the same number is none', () => {
    expect(askedOver({ open, sp })).toEqual({ easy: 100 });
    expect(askedOver({ open, sp: { myp: 30 } })).toEqual({ easy: 30 });
    expect(askedOver({ open, sp: { myp: 60 } })).toBeNull();
    expect(askedOver({ open, sp, value: 60 })).toBeNull();
    expect(askedOver({ open, sp, value: 0 })).toEqual({ easy: 0 });
    expect(askedOver({ open: { kindOf: 'total' }, sp })).toEqual({ easy: 100 });
  });

  it('reads the giver’s own value only when it is counted the same way, and set', () => {
    expect(askedPrice({ open: { ...open, kindOf: 'monthly' }, sp })).toBe(60);
    expect(askedPrice({ open, sp: { myp: 0 } })).toBe(60);
  });

  it('offers the units there are, when they are fewer than were asked for', () => {
    const chairs = { kindOf: 'perUnit', easy: 20, hm: 10 };
    expect(askedOver({ open: chairs, sp: { myp: 20, unit: 4 } })).toEqual({ hm: 4 });
    expect(askedOver({ open: chairs, sp: { myp: 20, unit: 50 } })).toBeNull();
  });

  it('says who named which number, the last each of them named', () => {
    expect(sidesOf({ open, sp })).toEqual({ asked: 100, offered: 60 });
    expect(sidesOf({ open, sp: null })).toEqual({ asked: null, offered: 60 });
    // A member's own opening is written as 'project'; round 0 is always the giver's.
    const rounds = [r(2, 'candidate', { easy: 90 }), r(1, 'project', { easy: 80 }), r(0, 'project', { easy: 100 })];
    expect(sidesOf({ open, sp, rounds })).toEqual({ asked: 90, offered: 80 });
  });
});
