import { describe, expect, it } from 'vitest';
import { eligibleSale, planAutoSplit, type AutoSplitSale } from './autoSplit';
import { splitPreview } from '$lib/revenue/splitPreview';

const user = (id: string, username: string) => ({ id, attributes: { username } });
const by = (id: string) => ({ data: { id } });
const work = (id: string, total: number) => ({ attributes: { total, users_permissions_user: by(id) } });
let n = 0;
const sale = (holder: string, amount: number, extra: Partial<AutoSplitSale['attributes']> = {}): AutoSplitSale => ({
  id: String(++n),
  attributes: { in: amount, users_permissions_user: by(holder), ...extra }
});

const users = [user('1', 'noa'), user('2', 'yossi'), user('3', 'shira')];
const fmiData = [work('1', 4500), work('2', 3500), work('3', 2000)];
const closesAt = new Date('2026-12-01T06:00:00Z');

describe('eligibleSale', () => {
  it('takes only effective, unsplit sales no other proposal holds, up to the closing instant', () => {
    expect(eligibleSale(sale('1', 10), closesAt)).toBe(true);
    expect(eligibleSale(sale('1', 10, { holderStatus: 'open' }), closesAt)).toBe(false);
    expect(eligibleSale(sale('1', 10, { splited: true }), closesAt)).toBe(false);
    expect(eligibleSale(sale('1', 10, { pending: true, tosplits: { data: [{ id: 9 }] } }), closesAt)).toBe(false);
    expect(eligibleSale(sale('1', 10, { date: '2026-12-02T00:00:00Z' }), closesAt)).toBe(false);
    expect(eligibleSale(sale('1', 0), closesAt)).toBe(false);
  });

  it('keeps the sales its own agreed-date proposal already linked', () => {
    const own = sale('1', 10, { pending: true, tosplits: { data: [{ id: 7 }] } });
    expect(eligibleSale(own, closesAt, '7')).toBe(true);
    expect(eligibleSale(own, closesAt, '8')).toBe(false);
  });
});

describe('planAutoSplit', () => {
  it('sends exactly the numbers the split screen would have proposed', () => {
    const sales = [sale('1', 2990), sale('2', 780), sale('3', 190)];
    const plan = planAutoSplit({ users, fmiData, sales, closesAt });
    const preview = splitPreview({ users, fmiData, sales });

    expect(plan.revach).toBe(3960);
    expect(plan.saleIds).toEqual(sales.map((s) => s.id));
    expect(plan.transfers).toEqual(
      preview.rows.flatMap((r) => r.le.map((t) => ({ from: r.uid, to: t.toId, amount: Math.round(t.amount * 100) / 100 })))
    );
    expect(plan.transfers.map((t) => t.from)).toEqual(['1', '1']);

    // hervachti flags drive hervachDeltasFrom: noa gives, the others receive.
    const byUid = Object.fromEntries(plan.hervachti.map((h) => [h.users_permissions_user, h]));
    expect(byUid[1].noten).toBe(true);
    expect(byUid[2].mekabel).toBe(true);
    expect(byUid[1].amount).toBeCloseTo(1782);
  });

  it('leaves out what came in after the closing instant', () => {
    const plan = planAutoSplit({
      users,
      fmiData,
      sales: [sale('1', 1000), sale('1', 5000, { date: '2026-12-20T00:00:00Z' })],
      closesAt
    });
    expect(plan.revach).toBe(1000);
  });

  it('has nothing to do when nothing was sold', () => {
    const plan = planAutoSplit({ users, fmiData, sales: [], closesAt });
    expect(plan).toEqual({ revach: 0, saleIds: [], transfers: [], hervachti: [], cover: {} });
  });
});
