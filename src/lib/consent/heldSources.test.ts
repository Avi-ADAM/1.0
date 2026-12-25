// Whose hands the money is in, from the first sale to the last transfer. The splits here
// are the split screen's own arithmetic (splitPreview), not numbers made to fit.

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { givesToMember, splitPreview } from '$lib/revenue/splitPreview';
import { heldBooks, heldSources, type HeldRows, type HeldSale, type HeldSplit } from './heldSources';
import { sourcesToTotals } from './shadowCompare';

const agorot = (n: number) => BigInt(Math.round(n * 100));
const rel = (id: string | null) => ({ data: id === null ? null : { id } });
const sale = (id: number, holder: string | null, amount: number, more: Partial<HeldSale> = {}): HeldSale => ({
  id: String(id), holder, amount: agorot(amount), open: false, ...more
});
const held = (rows: HeldRows) => Object.fromEntries(sourcesToTotals(heldSources(rows)));

/** The split the site would propose over these sales, with its transfers. */
function propose(id: string, users: string[], value: Record<string, number>, sales: HeldSale[], partner = 0): HeldSplit {
  const plan = splitPreview({
    users: users.map((u) => ({ id: u, attributes: { username: u } })),
    fmiData: users.map((u) => ({ attributes: { total: value[u], users_permissions_user: rel(u) } })),
    rikmashes: partner ? [{ attributes: { total: partner, owner_project: { data: { id: '77' } } } }] : [],
    sales: sales.map((s) => ({ attributes: { in: Number(s.amount) / 100, splited: false, users_permissions_user: rel(s.holder) } }))
  });
  let n = 0;
  return {
    id,
    finished: false,
    sales,
    entries: plan.rows
      .filter((r) => r.x > 0)
      .map((r) => ({ member: String(r.uid), amount: r.x, noten: givesToMember(r), mekabel: r.meca > 0 })),
    transfers: plan.rows.flatMap((r) =>
      r.le.map((l) => ({
        id: `${id}${++n}`,
        from: String(r.uid),
        to: l.toProject ? null : String(l.toId),
        amount: agorot(l.amount),
        confirmed: false,
        outside: l.toProject ? ('rikma' as const) : null
      }))
    )
  };
}

describe('the held book', () => {
  it('a sale is with its holder until it is divided, and a claim nobody agreed to is not money', () => {
    const rows: HeldRows = {
      sales: [sale(1, '5', 120), sale(2, '5', 30.5), sale(3, '6', 40, { silent: true }), sale(4, '6', 999, { open: true }), sale(5, null, 7)],
      splits: []
    };
    expect(held(rows)).toEqual({ 'held/user:5': 15050n, 'held/user:6': 4000n, 'held/none': 700n });
    expect(heldSources(rows).find((r) => r.source === 'sale:3')?.silent).toBe(true);
  });

  it('follows one split: agreed, half received, received', () => {
    const sales = [sale(1, '5', 900), sale(2, '6', 0)];
    const split = propose('9', ['5', '6', '7'], { 5: 1, 6: 1, 7: 1 }, sales.slice(0, 1));
    const rows = (s: HeldSplit): HeldRows => ({ sales: s.finished ? [] : sales, splits: [s] });
    expect(held(rows(split))).toEqual({ 'held/user:5': 90000n }); // proposed: nothing moved
    split.finished = true;
    expect(held(rows(split))).toEqual({ 'held/user:5': 90000n }); // agreed: still all with 5
    split.transfers[0].confirmed = true;
    expect(held(rows(split))).toEqual({ 'held/user:5': 60000n, [`held/user:${split.transfers[0].to}`]: 30000n });
    split.transfers[1].confirmed = true;
    expect(held(rows(split))).toEqual({}); // credited to all three
    expect(heldBooks(rows(split))).toMatchObject({ income: 90000n, paid: 90000n, held: 0n, gaps: [] });
  });

  it("a partner rikma's share stays with the giver after the members closed", () => {
    const split = propose('9', ['5', '6'], { 5: 1, 6: 1 }, [sale(1, '5', 400)], 2);
    split.finished = true;
    for (const t of split.transfers) t.confirmed = t.outside === null;
    expect(held({ sales: [], splits: [split] })).toEqual({ 'held/user:5': 20000n });
    for (const t of split.transfers) t.confirmed = true;
    expect(heldBooks({ sales: [], splits: [split] })).toMatchObject({ held: 0n, out: 20000n, paid: 20000n, gaps: [] });
  });

  it('an old split that names no sales still says who holds what', () => {
    const split = propose('9', ['5', '6'], { 5: 1, 6: 1 }, [sale(1, '5', 100)]);
    const old = { ...split, finished: true, sales: [] };
    expect(held({ sales: [], splits: [old] })).toEqual({ 'held/user:5': 10000n });
  });

  it('money a closed split lost is reported by the books, on nobody\'s name', () => {
    const split = propose('9', ['5', '6'], { 5: 1, 6: 1 }, [sale(1, '5', 100)]);
    const rows = { sales: [], splits: [{ ...split, finished: true, sales: [sale(1, '5', 150)], transfers: split.transfers.map((t) => ({ ...t, confirmed: true })) }] };
    expect(held(rows)).toEqual({});
    expect(heldBooks(rows).gaps).toEqual([{ split: '9', amount: 5000n }]);
  });

  it('income = held + credited + out, at every step of any rikma', () => {
    const users = ['1', '2', '3', '4'];
    const money = fc.integer({ min: 1, max: 5_000_00 }).map((n) => n / 100);
    fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.constantFrom(...users), money), { minLength: 1, maxLength: 6 }),
        fc.array(fc.integer({ min: 0, max: 1000 }), { minLength: 4, maxLength: 4 }).filter((v) => v.some((n) => n > 0)),
        fc.integer({ min: 0, max: 500 }),
        fc.array(fc.nat(), { maxLength: 12 }),
        (list, values, partner, order) => {
          const sales = list.map(([who, amount], i) => sale(i + 1, who, amount));
          const split = propose('9', users, Object.fromEntries(users.map((u, i) => [u, values[i]])), sales, partner);
          const total = sales.reduce((t, s) => t + s.amount, 0n);
          const check = () => {
            const rows = { sales, splits: [split] };
            const b = heldBooks(rows);
            expect(b.gaps).toEqual([]);
            expect(b.income).toBe(total);
            const off = b.income - b.held - b.paid - b.out;
            expect(off < 0n ? -off : off).toBeLessThanOrEqual(BigInt(split.entries.length + split.transfers.length));
            // Nobody owes the book anything beyond rounding.
            for (const n of sourcesToTotals(heldSources(rows)).values()) expect(n).toBeGreaterThan(0n);
          };
          check();
          split.finished = true;
          check();
          const left = [...split.transfers];
          for (const n of [...order, ...left.map(() => 0)]) {
            if (!left.length) break;
            left.splice(n % left.length, 1)[0].confirmed = true;
            check();
          }
        }
      ),
      { numRuns: 300 }
    );
  });
});
