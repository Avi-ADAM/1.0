/**
 * What was covered so far, read off the splits themselves
 * (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md §4).
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { coveredBefore, openingPoint, type CoveringSplit, type OldSplit } from './covered';
import { splitPreview } from './splitPreview';

const by = (id: string) => ({ data: { id } });
const users = [
  { id: '1', attributes: { username: 'dana' } },
  { id: '2', attributes: { username: 'avi' } }
];
const work = (id: string, total: number) => ({ attributes: { total, users_permissions_user: by(id) } });
const sale = (holder: string, amount: number) => ({ attributes: { in: amount, users_permissions_user: by(holder) } });
const split = (id: string, cover: unknown, planState: string | null = null): CoveringSplit => ({ id, cover, planState });

describe('coveredBefore', () => {
  it('is the opening point plus the cover of every split; surplus never counts', () => {
    expect(
      coveredBefore({
        opening: { splits: [], covered: { 'user:1': 100.1, 'rikma:7': 40 } },
        splits: [
          split('1', { 'user:1': { cover: 0.2, surplus: 900 }, 'user:2': { cover: 5, surplus: 0 } }),
          split('2', { 'rikma:7': { cover: 10, surplus: 3 } })
        ]
      })
    ).toEqual({ 'user:1': 100.3, 'user:2': 5, 'rikma:7': 50 });
  });

  it('a proposal counts as soon as it is made; one that was called off, or divided nothing, does not', () => {
    const got = (cover: number) => ({ 'user:1': { cover, surplus: 0 } });
    expect(
      coveredBefore({ splits: [split('1', got(1)), split('2', got(10), 'waiting'), split('3', got(100), 'cancelled'), split('4', got(1000), 'empty')] })
    ).toEqual({ 'user:1': 11 });
  });

  it('a split computed again does not count itself', () => {
    expect(coveredBefore({ splits: [split('1', { 'user:1': { cover: 7, surplus: 0 } })], except: '1' })).toEqual({});
  });

  it('a rikma that never divided starts from nothing, also with a run already waiting', () => {
    expect(coveredBefore({ splits: [] })).toEqual({});
    expect(coveredBefore({ splits: [split('1', null, 'waiting'), split('2', null, 'empty')] })).toEqual({});
  });

  it('a rikma that divided before the rule is not known until its opening point is written', () => {
    const old = [split('1', null), split('2', null, 'ran')];
    expect(coveredBefore({ splits: old })).toBeNull();
    expect(coveredBefore({ splits: old, opening: { splits: ['1', '2'], covered: { 'user:1': 30 } } })).toEqual({ 'user:1': 30 });
    // Everyone's opening may be zero; it was still written.
    expect(coveredBefore({ splits: old, opening: { splits: ['1', '2'], covered: {} } })).toEqual({});
    // Another one was made while the rule was off: the opening point does not know of it.
    expect(coveredBefore({ splits: old, opening: { splits: ['1'], covered: { 'user:1': 30 } } })).toBeNull();
  });
});

describe('openingPoint', () => {
  const VALUE: Record<string, number> = { 'user:1': 1000, 'user:2': 300, 'rikma:9': 100 };
  /** One old split: `due` of each, and all but the first are paid by transfer. */
  const oldSplit = (id: string, due: [string, number][], over: Partial<OldSplit> = {}): OldSplit => {
    const rows = due.map(([who, amount]) => ({ who, amount }));
    return { id, finished: true, due: rows, received: rows.slice(1), ...over };
  };
  const sold = (amount: number, ...splits: string[]) => ({ amount, divided: true, splits });
  const open = (splits: OldSplit[], sales: ReturnType<typeof sold>[]) => openingPoint({ splits, sales, valueOf: (w) => VALUE[w] ?? 0 });

  it('what the old splits gave is cover, up to what each one brought', () => {
    expect(
      open([oldSplit('1', [['user:1', 200], ['user:2', 250]]), oldSplit('2', [['user:1', 200], ['user:2', 150], ['rikma:9', 40]])], [sold(450, '1'), sold(390, '2')])
    ).toEqual({ splits: ['1', '2'], covered: { 'user:1': 400, 'user:2': 300, 'rikma:9': 40 } });
  });

  it('money divided twice is counted once: off whoever was holding it, not off those who were paid', () => {
    // 100 went into both splits and is linked to the second alone.
    const splits = [oldSplit('1', [['user:1', 240], ['user:2', 60]]), oldSplit('2', [['user:1', 80], ['user:2', 20]])];
    expect(open(splits, [sold(200, '1'), sold(100, '2')]).covered).toEqual({ 'user:1': 220, 'user:2': 80 });
  });

  it('cents lost to rounding are not money divided twice', () => {
    expect(open([oldSplit('1', [['user:1', 66.67], ['user:2', 33.34]])], [sold(100, '1')]).covered).toEqual({ 'user:1': 66.67, 'user:2': 33.34 });
  });

  it('leaves out what divided nothing yet, and the sales that wait for it', () => {
    const agreed = oldSplit('2', [['user:1', 70]], { finished: false, closesAt: '2027-01-01T00:00:00Z' });
    const waiting = oldSplit('3', [['user:1', 70]], { planState: 'waiting' });
    const byTheRule = oldSplit('4', [['user:1', 70]], { cover: { 'user:1': { cover: 70, surplus: 0 } } });
    expect(open([oldSplit('1', [['user:1', 50]]), agreed, waiting, byTheRule], [sold(50, '1'), sold(70, '2'), sold(70, '4')])).toEqual({
      splits: ['1', '2'],
      covered: { 'user:1': 50 }
    });
  });
});

describe('one split after another', () => {
  /** Divide `income` after `splits`, and record it. */
  const next = (splits: CoveringSplit[], fmiData: ReturnType<typeof work>[], income: number) => {
    const p = splitPreview({ users, fmiData, sales: [sale('1', income)], covered: coveredBefore({ splits })! });
    splits.push(split(String(splits.length + 1), p.cover));
    return p;
  };

  it('comes out as the plan’s own example (§1)', () => {
    const splits: CoveringSplit[] = [];
    const x = (p: ReturnType<typeof next>) => p.rows.map((r) => [r.x, r.cover]);
    expect(x(next(splits, [work('1', 8000), work('2', 4000)], 6000))).toEqual([[4000, 4000], [2000, 2000]]);
    expect(x(next(splits, [work('1', 8000), work('2', 7000)], 9000))).toEqual([[4000, 4000], [5000, 5000]]);
    expect(x(next(splits, [work('1', 9000), work('2', 10000)], 12000))).toEqual([[4789.47, 1000], [7210.53, 3000]]);
  });

  it('what is written adds up to the income, and nobody is ever covered past what they brought', () => {
    const cents = (n: number) => Math.round(n * 100);
    const month = fc.record({ dana: fc.integer({ min: 0, max: 5000 }), avi: fc.integer({ min: 0, max: 5000 }), gone: fc.integer({ min: 0, max: 500 }), income: fc.integer({ min: 1, max: 1_500_000 }).map((n) => n / 100) });
    fc.assert(
      fc.property(fc.array(month, { minLength: 1, maxLength: 12 }), (months) => {
        const splits: CoveringSplit[] = [];
        const brought = { dana: 1, avi: 1, gone: 0 };
        for (const m of months) {
          brought.dana += m.dana;
          brought.avi += m.avi;
          brought.gone += m.gone;
          const p = next(splits, [work('1', brought.dana), work('2', brought.avi), work('9', brought.gone)], m.income);
          expect(Object.values(p.cover).reduce((t, c) => t + cents(c.cover) + cents(c.surplus), 0)).toBe(cents(m.income));
        }
        const covered = coveredBefore({ splits })!;
        expect(covered['user:1'] ?? 0).toBeLessThanOrEqual(brought.dana);
        expect(covered['user:2'] ?? 0).toBeLessThanOrEqual(brought.avi);
        // The value of someone who left is covered once, like anyone's.
        expect(covered.others ?? 0).toBeLessThanOrEqual(brought.gone);
      })
    );
  });

  it('someone who left takes along what was covered for them', () => {
    const fmiData = [work('1', 100), work('2', 100)];
    const covered = { 'user:1': 60, 'user:2': 100 };
    const p = splitPreview({ users: [users[0]], fmiData, sales: [sale('1', 40)], covered });
    // Avi's 100 were covered before he left, so all 40 go to what dana is missing.
    expect(p.rows[0].x).toBe(40);
  });
});
