import { describe, it, expect } from 'vitest';
import { compareShadow, exportBalancesToAgorot } from './shadowCompare';

const projection = {
  balances: new Map([
    ['7', 1000n],
    ['8', 50n]
  ]),
  timers: new Map(),
  settings: new Map()
} as any;
const events = [{ id: 'e1', action: 'mission.create', subject: { type: 'mission', id: '1' } }] as any;

describe('compareShadow', () => {
  it('is unsigned with no events, no projection or no Strapi side', () => {
    const strapi = { balances: new Map(), timers: new Map(), settings: null };
    expect(compareShadow(projection, [], strapi).status).toBe('unsigned');
    expect(compareShadow(null, events, strapi).status).toBe('unsigned');
    expect(compareShadow(projection, events, null).status).toBe('unsigned');
  });

  it('compares only members on both sides, at agorot resolution', () => {
    const strapi = { balances: exportBalancesToAgorot([{ id: 7, hervachti: 10 }]), timers: new Map(), settings: null };
    expect(compareShadow(projection, events, strapi)).toEqual({ status: 'signed', compared: 1, mismatches: [] });
    const off = { ...strapi, balances: exportBalancesToAgorot([{ id: 7, hervachti: 10.004 }, { id: 8, hervachti: 0.4 }]) };
    expect(compareShadow(projection, new Set<any>(events).values(), off)).toEqual({
      status: 'unverified',
      compared: 2,
      mismatches: [{ kind: 'balance', member: '8', chain: '50', strapi: '40' }]
    });
  });

  it('skips export rows without a number', () => {
    expect([...exportBalancesToAgorot([{ id: 1, hervachti: null }, { id: 2 }])]).toEqual([]);
  });
});
