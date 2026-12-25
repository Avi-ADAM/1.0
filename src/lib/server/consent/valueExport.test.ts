// What the server tells the device that keeps the value ledger: the same money the
// split page divides by, or nothing at all.

import { describe, it, expect, vi } from 'vitest';
import { fetchValueRows } from './valueExport';
import { valueSources, type ValueRows } from '$lib/consent/ledgerRows';
import { sourcesToTotals } from '$lib/consent/shadowCompare';
import { memberShares } from '$lib/revenue/memberShares';

const rel = (id: number | null, attributes: any = {}) => ({ data: id === null ? null : { id, attributes } });
const rels = (...ids: number[]) => ({ data: ids.map((id) => ({ id, attributes: {} })) });
const row = (id: number, attributes: any) => ({ id, attributes });
const stage = (id: number, perhour = 100) => rel(id, { perhour });

const ROWS: ValueRows = {
  missions: [
    // two approvals grew this one, at the mission's rate
    row(55, { total: 1500, noofhours: 15, perhour: 100, users_permissions_user: rel(1), mesimabetahalich: stage(31), finiapruvals: rels() }),
    // the same mission after its rate changed
    row(56, { total: 240, noofhours: 2, perhour: 120, users_permissions_user: rel(1), mesimabetahalich: stage(31), finiapruvals: rels() }),
    // a finish names its own approval
    row(57, { total: 50, noofhours: 0.5, perhour: 100, users_permissions_user: rel(2), mesimabetahalich: stage(32), finiapruvals: rels(93) }),
    // an old total typed by hand, and its owner is gone
    row(58, { total: 999.99, noofhours: 3, perhour: 100, users_permissions_user: rel(null), mesimabetahalich: rel(null), finiapruvals: rels() }),
    row(59, { total: null, users_permissions_user: rel(1), mesimabetahalich: rel(null), finiapruvals: rels() })
  ],
  resources: [
    row(12, { total: 300.5, users_permissions_user: rel(2), owner_project: rel(null), maaps: rels(4, 6) }),
    row(13, { total: 700, users_permissions_user: rel(1), owner_project: rel(8), maaps: rels() })
  ],
  stipends: [row(7, { equityCredit: 200, equityDebit: 150, funder: rel(2), recipient: rel(1) })],
  approvals: [
    row(91, { perhour: null, mesimabetahalich: stage(31), timer: rel(null) }),
    row(92, { perhour: 100, mesimabetahalich: stage(31), timer: rel(null) }),
    row(94, { perhour: null, mesimabetahalich: stage(31), timer: rel(3, { rate: 120 }) }),
    row(93, { perhour: 100, mesimabetahalich: stage(32), timer: rel(null) })
  ]
};

describe('valueSources', () => {
  const out = valueSources(ROWS);
  const of = (source: string) => out.filter((r) => r.source === source);

  it('gives each account exactly what the split page gives it', () => {
    const { rows, net, partnerRows, others } = memberShares({
      users: [1, 2].map((id) => ({ id, attributes: { username: `u${id}` } })),
      fmiData: ROWS.missions as any,
      rikmashes: ROWS.resources as any,
      stipendPayments: ROWS.stipends as any,
      partners: [{ id: 8, attributes: { projectName: 'p' } }]
    });
    const totals = sourcesToTotals(out);
    expect(Object.fromEntries([...totals].map(([k, v]) => [k, Number(v) / 100]))).toEqual({
      'value/user:1': rows[0].total,
      'value/user:2': rows[1].total,
      'value/rikma:8': partnerRows[0].total,
      'value/none': Math.round(others * 100) / 100
    });
    expect([...totals.values()].reduce((a, b) => a + b, 0n)).toBe(BigInt(Math.round(net * 100)));
  });

  it('names the approvals behind a row, by the rate they were filed at', () => {
    expect(of('finnished-mission:55')[0].because).toEqual(['finiapruval:91', 'finiapruval:92']);
    expect(of('finnished-mission:56')[0].because).toEqual(['finiapruval:94']);
    expect(of('finnished-mission:57')[0].because).toEqual(['finiapruval:93']);
    expect(of('rikmash:12')[0].because).toEqual(['maap:4', 'maap:6']);
  });

  it('says hours × rate only where it is true', () => {
    expect(of('finnished-mission:55')[0].basis).toEqual({ minutes: 900, perhour: 100 });
    expect(of('finnished-mission:58')[0].basis).toBeUndefined();
  });

  it('a stipend moves both sides, and a row worth nothing is not listed', () => {
    expect(of('stipend-payment:7').map((r) => [r.account, r.amount])).toEqual([['value/user:2', '20000'], ['value/user:1', '-15000']]);
    expect(of('stipend-payment:7').map((r) => r.because)).toEqual([['stipend-payment:7'], ['stipend-payment:7']]);
    expect(of('finnished-mission:59')).toEqual([]);
  });
});

describe('fetchValueRows', () => {
  const page = (data: any[], pageCount: number) => ({ data, meta: { pagination: { pageCount } } });

  it('reads every page, and every language of a localized table', async () => {
    const get = vi.fn(async (q: string) =>
      q.startsWith('/api/finnished-missions') ? page([row(q.includes('[page]=2') ? 2 : 1, {})], 2) : page([], 1)
    );
    const rows = await fetchValueRows('43', get);
    expect(rows.missions.map((r) => r.id)).toEqual([1, 2]);
    const asked = get.mock.calls.map((c) => c[0]);
    expect(asked.filter((q) => q.startsWith('/api/finnished-missions')).every((q) => q.includes('locale=all'))).toBe(true);
    expect(asked.find((q) => q.startsWith('/api/stipend-payments'))).toContain('filters[status][$eq]=confirmed');
  });

  it('fails whole: half a list would look like value that is gone', async () => {
    await expect(fetchValueRows('43', async (q) => (q.includes('rikmashes') ? {} : page([], 1)))).rejects.toThrow('rikmashes');
    await expect(
      fetchValueRows('43', async (q) => {
        if (q.includes('[page]=2')) throw new Error('502');
        return page([], 2);
      })
    ).rejects.toThrow('502');
  });
});
