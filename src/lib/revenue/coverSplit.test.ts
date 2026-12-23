/**
 * The split rule: cover first, then surplus (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md).
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { coverSplit, shareIncome, type CoverSplitRow } from './coverSplit';
import { memberShares } from './memberShares';

const c = (n: number) => Math.round(n * 100);
const amounts = (income: number, rows: CoverSplitRow[]) => coverSplit({ income, rows }).rows.map((r) => r.amount);
const row = (who: string, value: number, covered = 0): CoverSplitRow => ({ who, value, covered });

describe('the rule, by the example the plan explains it with', () => {
  it('too little money: everyone gets the same percent of what they are missing', () => {
    const s = coverSplit({ income: 6000, rows: [row('user:dana', 8000), row('user:avi', 4000)] });
    expect(s).toMatchObject({ need: 12000, cover: 6000, surplus: 0 });
    expect(s.rows.map((r) => r.amount)).toEqual([4000, 2000]);
  });

  it('what an earlier split did not cover is remembered, and what it covered is not covered twice', () => {
    expect(amounts(9000, [row('user:dana', 8000, 4000), row('user:avi', 7000, 2000)])).toEqual([4000, 5000]);
  });

  it('what is left over goes by everything each one brought', () => {
    const s = coverSplit({ income: 12000, rows: [row('user:dana', 9000, 8000), row('user:avi', 10000, 7000)] });
    expect(s.rows).toEqual([
      { who: 'user:dana', cover: 1000, surplus: 3789.47, amount: 4789.47 },
      { who: 'user:avi', cover: 3000, surplus: 4210.53, amount: 7210.53 }
    ]);
  });

  it('a newcomer whose hours the money covers gets all of them, however much the others brought before', () => {
    const [, , noa] = coverSplit({
      income: 100000,
      rows: [row('user:dana', 1225000, 1200000), row('user:avi', 1025000, 1000000), row('user:noa', 25000)]
    }).rows;
    expect(noa.cover).toBe(25000);
  });

  it('nobody brought anything: nothing is divided, and nothing is NaN', () => {
    expect(amounts(100, [row('user:1', 0), row('user:2', 0)])).toEqual([0, 0]);
    expect(amounts(0, [row('user:1', 50)])).toEqual([0]);
    expect(coverSplit({ income: 100, rows: [] }).rows).toEqual([]);
  });

  it('value corrected below what was covered: nothing to cover, nothing to give back', () => {
    const s = coverSplit({ income: 100, rows: [row('user:1', 50, 80), row('user:2', 50)] });
    expect(s.rows.map((r) => r.cover)).toEqual([0, 50]);
    expect(s.rows.every((r) => r.amount >= 0)).toBe(true);
  });

  it('the odd cent does not depend on the order people are listed in', () => {
    const rows = [row('user:1', 100), row('user:2', 100), row('user:3', 100)];
    const by = (rs: CoverSplitRow[]) =>
      Object.fromEntries(coverSplit({ income: 100, rows: rs }).rows.map((r) => [r.who, r.amount]));
    expect(by([...rows].reverse())).toEqual(by(rows));
  });
});

describe('what holds for every rikma', () => {
  const money = (max: number) => fc.integer({ min: 0, max: max * 100 }).map((n) => n / 100);
  const people = fc.array(fc.tuple(money(500_000), fc.double({ min: 0, max: 1, noNaN: true })), { minLength: 1, maxLength: 8 });
  const build = (list: [number, number][], covered: boolean) =>
    list.map(([value, part], i) => row(`user:${i}`, value, covered ? Math.floor(value * part * 100) / 100 : 0));

  it('the money divided is the income, to the cent, and nobody is covered past what they brought', () => {
    fc.assert(
      fc.property(people, money(1_000_000), (list, income) => {
        const rows = build(list, true);
        fc.pre(rows.some((r) => r.value > 0));
        const s = coverSplit({ income, rows });
        expect(s.rows.reduce((t, r) => t + c(r.amount), 0)).toBe(c(income));
        s.rows.forEach((r, i) => {
          expect(r.cover).toBeGreaterThanOrEqual(0);
          expect(r.surplus).toBeGreaterThanOrEqual(0);
          expect(c(r.cover) + c(rows[i].covered!)).toBeLessThanOrEqual(c(rows[i].value));
        });
      })
    );
  });

  it('with nothing covered before, it is the share of the income it has always been', () => {
    fc.assert(
      fc.property(people, money(1_000_000), (list, income) => {
        const rows = build(list, false);
        const net = rows.reduce((t, r) => t + r.value, 0);
        fc.pre(net > 0);
        amounts(income, rows).forEach((x, i) => expect(Math.abs(x - (rows[i].value / net) * income)).toBeLessThan(0.0101));
      })
    );
  });

  it('the same money in one split or in two comes out the same', () => {
    fc.assert(
      fc.property(people, money(500_000), money(500_000), (list, first, second) => {
        const rows = build(list, true);
        fc.pre(rows.some((r) => r.value > 0));
        const one = amounts(first + second, rows);
        const a = coverSplit({ income: first, rows });
        const b = coverSplit({ income: second, rows: rows.map((r, i) => ({ ...r, covered: r.covered! + a.rows[i].cover })) });
        one.forEach((x, i) => expect(Math.abs(x - a.rows[i].amount - b.rows[i].amount)).toBeLessThan(0.031));
      })
    );
  });
});

describe('shareIncome', () => {
  const by = (id: string) => ({ data: { id } });
  const work = (id: string, total: number) => ({ attributes: { total, users_permissions_user: by(id) } });

  it('the part of people who left stays unassigned, as it always did', () => {
    const shares = memberShares({
      users: [{ id: '1', attributes: { username: 'noa' } }],
      fmiData: [work('1', 600), work('9', 200)],
      rikmashes: [{ attributes: { total: 200, users_permissions_user: null, owner_project: by('1') } }],
      partners: [{ id: '1', attributes: { projectName: 'Site' } }]
    });
    const s = shareIncome(1000, shares);
    expect(s.ofMember('1').amount).toBe(600);
    // A partner rikma with the member's own id is somebody else.
    expect(s.ofPartner('1').amount).toBe(200);
    expect(s.ofMember('9').amount).toBe(0);
  });

  it('remembers what was covered by the ledger’s own names', () => {
    const shares = memberShares({ users: [{ id: 1, attributes: { username: 'a' } }, { id: 2, attributes: { username: 'b' } }], fmiData: [work('x', 0), { attributes: { total: 100, users_permissions_user: { data: { id: 1 } } } }, { attributes: { total: 100, users_permissions_user: { data: { id: 2 } } } }] });
    const s = shareIncome(50, shares, { 'user:1': 100 });
    expect([s.ofMember(1).amount, s.ofMember(2).amount]).toEqual([0, 50]);
  });
});
