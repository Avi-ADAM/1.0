import { describe, expect, it } from 'vitest';
import { isPeriodic, nextSplitAt, normalizeSplitRule, ruleOf, sameRule, upcomingSplits } from './splitRule';

const iso = (d: Date | null) => d?.toISOString() ?? null;

describe('normalizeSplitRule', () => {
  it('reads absence as the legacy rule — every existing rikma stays on "when proposed"', () => {
    expect(normalizeSplitRule(null)).toEqual({ freq: 'onPropose' });
    expect(normalizeSplitRule(undefined)).toEqual({ freq: 'onPropose' });
    expect(isPeriodic(ruleOf(null))).toBe(false);
  });

  it('accepts each shape and refuses a malformed one', () => {
    expect(normalizeSplitRule({ freq: 'weekly', weekday: 3 })).toEqual({ freq: 'weekly', weekday: 3 });
    expect(normalizeSplitRule({ freq: 'monthly', day: '15' })).toEqual({ freq: 'monthly', day: 15 });
    expect(normalizeSplitRule('{"freq":"yearly","month":2,"day":29}')).toEqual({ freq: 'yearly', month: 2, day: 29 });
    expect(normalizeSplitRule({ freq: 'weekly', weekday: 7 })).toBeNull();
    expect(normalizeSplitRule({ freq: 'monthly', day: 0 })).toBeNull();
    expect(normalizeSplitRule({ freq: 'yearly', month: 4, day: 31 })).toBeNull();
    expect(normalizeSplitRule({ freq: 'hourly' })).toBeNull();
    expect(normalizeSplitRule('not json')).toBeNull();
    // Stored garbage still reads as the legacy rule.
    expect(ruleOf({ freq: 'hourly' })).toEqual({ freq: 'onPropose' });
  });

  it('compares rules by meaning', () => {
    expect(sameRule(null, { freq: 'onPropose' })).toBe(true);
    expect(sameRule({ freq: 'monthly', day: 1 }, { freq: 'monthly', day: 2 })).toBe(false);
  });
});

describe('nextSplitAt', () => {
  // Wednesday 2026-11-25, 10:00 UTC.
  const wed = new Date('2026-11-25T10:00:00Z');

  it('has no clock for "when proposed"', () => {
    expect(nextSplitAt({ freq: 'onPropose' }, wed)).toBeNull();
    expect(upcomingSplits(null, wed)).toEqual([]);
  });

  it('daily: today if the hour is still ahead, else tomorrow', () => {
    expect(iso(nextSplitAt({ freq: 'daily' }, new Date('2026-11-25T05:00:00Z')))).toBe('2026-11-25T06:00:00.000Z');
    expect(iso(nextSplitAt({ freq: 'daily' }, wed))).toBe('2026-11-26T06:00:00.000Z');
  });

  it('weekly: the next such weekday, never the run itself', () => {
    expect(iso(nextSplitAt({ freq: 'weekly', weekday: 0 }, wed))).toBe('2026-11-29T06:00:00.000Z');
    // Same weekday, hour passed → a week later.
    expect(iso(nextSplitAt({ freq: 'weekly', weekday: 3 }, wed))).toBe('2026-12-02T06:00:00.000Z');
    // Asked at the run's own instant → strictly after it.
    const run = new Date('2026-11-29T06:00:00Z');
    expect(iso(nextSplitAt({ freq: 'weekly', weekday: 0 }, run))).toBe('2026-12-06T06:00:00.000Z');
  });

  it('monthly: the 31st lands on a short month’s last day, and rolls over the year', () => {
    expect(iso(nextSplitAt({ freq: 'monthly', day: 1 }, wed))).toBe('2026-12-01T06:00:00.000Z');
    expect(iso(nextSplitAt({ freq: 'monthly', day: 31 }, new Date('2027-02-10T00:00:00Z')))).toBe(
      '2027-02-28T06:00:00.000Z'
    );
    expect(iso(nextSplitAt({ freq: 'monthly', day: 1 }, new Date('2026-12-05T00:00:00Z')))).toBe(
      '2027-01-01T06:00:00.000Z'
    );
  });

  it('yearly: this year if still ahead, else next; Feb 29 falls back to the 28th', () => {
    expect(iso(nextSplitAt({ freq: 'yearly', month: 12, day: 31 }, wed))).toBe('2026-12-31T06:00:00.000Z');
    expect(iso(nextSplitAt({ freq: 'yearly', month: 1, day: 1 }, wed))).toBe('2027-01-01T06:00:00.000Z');
    expect(iso(nextSplitAt({ freq: 'yearly', month: 2, day: 29 }, wed))).toBe('2027-02-28T06:00:00.000Z');
  });

  it('lists the coming runs in order', () => {
    expect(upcomingSplits({ freq: 'monthly', day: 15 }, wed, 3).map(iso)).toEqual([
      '2026-12-15T06:00:00.000Z',
      '2027-01-15T06:00:00.000Z',
      '2027-02-15T06:00:00.000Z'
    ]);
  });
});
