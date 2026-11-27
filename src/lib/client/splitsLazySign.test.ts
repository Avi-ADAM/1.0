import { describe, it, expect, vi, beforeEach } from 'vitest';

const signed = vi.hoisted(() => [] as Array<[string, Record<string, unknown>]>);
vi.mock('./shadowSign', () => ({
  shadowSignFromCookie: async (spec: { action: string }, params: Record<string, unknown>) => {
    signed.push([spec.action, params]);
    return { ok: true };
  }
}));

const { signMaturedSplits, _resetMaturedSplits } = await import('./splitsLazySign');

const ev = (id: string, action: string, type: string, sid: string) =>
  ({ id, action, subject: { type, id: sid } }) as any;
const chain = [ev('t', 'tosplit.create', 'tosplit', '7'), ev('h', 'haluka.create', 'haluka', '11')];
const row = {
  tosplitId: '7', halukaIds: ['11'], maturedBy: 'silence', closingRound: 0,
  roundStart: 1, maturedAt: 3, expectedEnd: 2, counted: []
};

beforeEach(() => {
  signed.length = 0;
  _resetMaturedSplits();
});

describe('signMaturedSplits', () => {
  it('signs in order, once per page session per rikma', async () => {
    const fetchFn = vi.fn(async () => ({ ok: true, json: async () => ({ matured: [row] }) })) as any;
    expect(await signMaturedSplits('45', chain, fetchFn)).toBe(2);
    expect(fetchFn).toHaveBeenCalledWith('/api/consent/splits/45', { credentials: 'include' });
    expect(signed.map(([a, p]) => [a, p.tosplitId, p.halukaId])).toEqual([
      ['consensus.timeout', '7', undefined],
      ['haluka.approve', '7', '11']
    ]);
    expect(await signMaturedSplits('45', chain, fetchFn)).toBe(0);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('a refused or failed read signs nothing', async () => {
    expect(await signMaturedSplits('1', chain, (async () => ({ ok: false })) as any)).toBe(0);
    expect(await signMaturedSplits('2', chain, (async () => { throw new Error('net'); }) as any)).toBe(0);
    expect(signed).toEqual([]);
  });
});
