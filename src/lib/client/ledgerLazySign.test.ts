import { describe, it, expect, vi, beforeEach } from 'vitest';
import { emptyState, applyEvent, type ProjectState } from '$lib/consent/projection';
import { ledgerTotals } from '$lib/consent/ledger';
import type { ValueSourceRow } from '$lib/consent/specs/ledgerLazy';

const h = vi.hoisted(() => ({ sign: vi.fn() }));
vi.mock('./shadowSign', () => ({ shadowSignFromCookie: h.sign }));
const { bringLedger, _resetLedgerSigner } = await import('./ledgerLazySign');

const row = (id: number, amount: string): ValueSourceRow => ({ account: 'value/user:7', source: `rikmash:${id}`, amount });
let state: ProjectState;
let events: Map<string, any>;
let answer: any;
const replica = (epoch = -1) => ({ state: { epoch, eventsById: events }, projectFor: () => state }) as any;
const ask = vi.fn(async () => ({ ok: true, json: async () => answer })) as any;
const bring = (uid: string | null = '7', r = replica()) => bringLedger('5', uid, r, ask);
const total = () => Number(ledgerTotals(state.ledger).get('value/user:7') ?? 0n);

beforeEach(() => {
  _resetLedgerSigner();
  state = { ...emptyState('5'), members: new Set(['7']) };
  events = new Map();
  answer = { sources: [row(1, '100'), row(2, '50')] };
  ask.mockClear();
  h.sign.mockReset().mockImplementation(async (spec: any, params: any) => {
    const ev = { id: `e${events.size}`, actor: '7', action: spec.action, subject: { type: 'project', id: '5' }, predicate: spec.predicateFromParams(params), parents: [], ts: 1 };
    events.set(ev.id, ev);
    state = applyEvent(state, ev as any);
    return { ok: true };
  });
});

describe('bringLedger', () => {
  it('opens the ledger, then has nothing to sign', async () => {
    expect((await bring())?.signed).toBe(1);
    expect(total()).toBe(150);
    expect((await bring())?.signed).toBe(0);
    expect(h.sign).toHaveBeenCalledTimes(1);
  });

  it('asked again while it signs, it answers with a round that has nothing left', async () => {
    const [first, second, third] = await Promise.all([bring(), bring(), bring()]);
    expect(first?.signed).toBe(1);
    expect(second).toEqual({ rows: answer.sources, held: null, signed: 0 });
    expect(third).toBe(second);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(h.sign).toHaveBeenCalledTimes(1);
  });

  it('asks nothing for a stranger to the chain, in an encrypted space, or signed out', async () => {
    expect(await bring('8')).toBeNull();
    expect(await bring('7', replica(0))).toBeNull();
    expect(await bring(null)).toBeNull();
    expect(ask).not.toHaveBeenCalled();
  });

  it('an answer that is not a list signs nothing: it is not a rikma worth zero', async () => {
    await bring();
    for (const bad of [{}, { sources: null }]) {
      answer = bad;
      expect(await bring()).toBeNull();
    }
    ask.mockResolvedValueOnce({ ok: false });
    expect(await bring()).toBeNull();
    expect(total()).toBe(150);
  });

  it('splits a long opening, and every part counts', async () => {
    answer = { sources: Array.from({ length: 950 }, (_, i) => row(i + 1, '2')) };
    expect((await bring())?.signed).toBe(3);
    expect(new Set([...events.values()].map((e) => e.predicate.order)).size).toBe(3);
    expect(total()).toBe(1900);
  });

  it('keeps the held book beside it, with the word of whoever holds the money', async () => {
    const held = (who: number, id: number, amount: string) => ({ account: `held/user:${who}`, source: `sale:${id}`, amount });
    answer.held = [held(7, 1, '900'), held(8, 2, '40')];
    expect((await bring())?.signed).toBe(2); // the entries, and my own word on the 900
    const confirms = () => [...events.values()].filter((e) => e.action === 'held.confirm');
    expect(confirms().map((e) => e.predicate.holds)).toEqual([[{ source: 'sale:1', amount: '900' }]]);
    expect(await bring()).toEqual({ rows: answer.sources, held: answer.held, signed: 0 });
    // divided: the book empties. A server that did not list it says nothing about it.
    const divided = answer.held;
    delete answer.held;
    expect((await bring())?.signed).toBe(0);
    expect(ledgerTotals(state.ledger, 'held/').size).toBe(2);
    answer.held = divided.slice(0, 0);
    expect((await bring())?.signed).toBe(1);
    expect(ledgerTotals(state.ledger, 'held/').size).toBe(0);
    expect(total()).toBe(150);
  });

  it('a gap that signing did not close is reported, not signed again', async () => {
    h.sign.mockImplementation(async () => ({ ok: true })); // signed, and the chain did not take it
    expect((await bring())?.signed).toBe(1);
    expect((await bring())?.signed).toBe(0);
    expect(h.sign).toHaveBeenCalledTimes(1);
  });

  it('a server that is ahead of a signature that already landed adds nothing', async () => {
    const r = replica();
    ask.mockImplementationOnce(async () => {
      await h.sign({ action: 'ledger.post', predicateFromParams: (p: any) => ({ order: 1, entries: p.entries }) }, {
        entries: [
          { account: 'value/user:7', source: 'rikmash:1', from: '0', to: '100' },
          { account: 'value/user:7', source: 'rikmash:2', from: '0', to: '50' }
        ]
      });
      return { ok: true, json: async () => answer };
    });
    expect(await bringLedger('5', '7', r, ask)).toBeNull();
    expect(h.sign).toHaveBeenCalledTimes(1);
    expect(total()).toBe(150);
  });
});
