import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  process.env.OAUTH_SECRET = 'test-secret-that-is-at-least-32-characters-long';
});

const tell = vi.hoisted(() => vi.fn());
vi.mock('../wishPlan/tell.js', () => ({ planTeller: () => tell }));

import { withCustomerParts } from './payerShares';
import type { Suppliers } from './suppliers';
import { buyersVersion, requireOnePayer, requirePayers, signaturesFollow, takePayStep, type PayScene } from './payers';

const attrs = { name: 'Playground', entryCurrency: 'ILS', ai_meta: { plan: { session: '4', taken: [], off: [] } }, extracted_missions: [{ name: 'Build', importance: 'must', hoursEst: 10 }], extracted_resources: [] };
const version = buyersVersion(attrs);
const now = new Date('2026-12-25T10:00:00Z');

/** ratson-share rows, and the plan (session 4) whose estimate tops out at 900. */
function backend(rows: { id: string; user: string; ceiling: number; signed: string | null }[], refuse?: unknown, proposals: any[] = []) {
  let shares: any[] = rows.map((r) => ({ ...r, status: 'active' }));
  return {
    shares: () => shares,
    calls: [] as string[],
    async execute(qid: string, vars: any): Promise<any> {
      this.calls.push(qid);
      if (qid === '497wishPayers') {
        if (refuse) throw refuse;
        const data = shares.filter((s) => s.status === 'active').map((s) => ({
          id: s.id,
          attributes: { maxContribution: s.ceiling, signedVersion: s.signed, users_permissions_user: { data: { id: s.user, attributes: { username: `U${s.user}` } } } }
        }));
        return { data: { ratsonShares: { data } } };
      }
      if (qid === '498createWishPayer') {
        const id = `n${shares.length}`;
        shares = [...shares, { id, user: vars.data.users_permissions_user, ceiling: vars.data.maxContribution, signed: vars.data.signedVersion, status: vars.data.status_share, role: vars.data.role, publishedAt: vars.data.publishedAt }];
        return { data: { createRatsonShare: { data: { id } } } };
      }
      if (qid === '499updateWishPayer') {
        shares = shares.map((s) =>
          s.id !== vars.id ? s : { ...s, status: vars.data.status_share ?? s.status, ceiling: vars.data.maxContribution ?? s.ceiling, signed: vars.data.signedVersion ?? s.signed }
        );
        return { data: { updateRatsonShare: { data: { id: vars.id } } } };
      }
      if (qid === '364getAssistantSession') {
        const state = { v: 1, fields: {}, items: [{ key: 'w1', group: 'wishMissions', label: 'Build', status: 'kept', spec: { idx: 0, importance: 'must', low: 500, high: 900 } }], plan: { v: 1 } };
        return { data: { assistantSession: { data: { id: '4', attributes: { kind: 'wish', status_session: 'active', status: 'active', version: 1, state, user: { data: { id: '1' } }, ratson: { data: { id: '7' } }, shareExpiresAt: '2027-12-01T00:00:00.000Z' } } } } };
      }
      if (qid === '105queryRatsonWithProposals') return { data: { ratson: { data: { id: '7', attributes: attrs } }, ratsonProposals: { data: proposals } } };
      throw new Error(`unexpected ${qid}`);
    }
  };
}
const gate = (b: any, price?: Parameters<typeof requirePayers>[4], a: any = attrs) => requirePayers(b, { userId: '1', lang: 'en' }, '7', a, price);

beforeEach(() => tell.mockClear());

describe('requirePayers', () => {
  it('lets a wish with one payer through, and does not even ask where there is no plan', async () => {
    expect(await gate(backend([{ id: 'a', user: '1', ceiling: 10, signed: null }]))).toEqual([]);
    const b = backend([]);
    expect(await gate(b, undefined, { ...attrs, ai_meta: {} })).toEqual([]);
    expect(b.calls).toEqual([]);
  });
  it('stops until everyone signed what stands now, and says who is missing', async () => {
    const b = backend([{ id: 'a', user: '1', ceiling: 500, signed: version }, { id: 'b', user: '2', ceiling: 500, signed: 'b1:old' }]);
    await expect(gate(b)).rejects.toMatchObject({ code: 'PAYERS_NOT_READY', message: expect.stringContaining('U2') });
  });
  it('stops while the ceilings do not reach the high estimate, or the price of the deal', async () => {
    const b = backend([{ id: 'a', user: '1', ceiling: 500, signed: version }, { id: 'b', user: '2', ceiling: 300, signed: version }]);
    await expect(gate(b)).rejects.toMatchObject({ code: 'PAYERS_NOT_READY', details: { short: 100 } });
    expect((await gate(b, 800)).map((p) => p.userId)).toEqual(['1', '2']);
    await expect(gate(b, 801)).rejects.toMatchObject({ details: { short: 1 } });
  });
  it('counts a price agreed with a supplier in place of the estimate, and someone about to be asked above it', async () => {
    const two = [{ id: 'a', user: '1', ceiling: 500, signed: version }, { id: 'b', user: '2', ceiling: 300, signed: version }];
    const agreed = (total_price: number) => [
      { id: '31', attributes: { kind: 'existing_project', status_proposal: 'accepted', open_mission: { data: { id: '5' } }, proposer_users: { data: [{ id: '20' }] }, covered_missions: [{ extracted_mission_idx: '0', hours: 10, price: total_price }] } }
    ];
    expect(await gate(backend(two, undefined, agreed(700)))).toHaveLength(2);
    await expect(gate(backend(two, undefined, agreed(850)))).rejects.toMatchObject({ details: { short: 50 } });
    // Another row on the list, asked for 200 on top of the 700 that is agreed.
    await expect(gate(backend(two, undefined, agreed(700)), { kind: 'mission', name: 'Paint', price: 200 })).rejects.toMatchObject({ details: { short: 100 } });
  });
  it('keeps a ready product for one payer: its deal knows one customer', async () => {
    const one = (rows: any[]) => requireOnePayer(backend(rows) as any, { userId: '1', lang: 'en' }, '7', attrs);
    await expect(one([{ id: 'a', user: '1', ceiling: 1, signed: version }])).resolves.toBeUndefined();
    await expect(one([{ id: 'a', user: '1', ceiling: 1, signed: version }, { id: 'b', user: '2', ceiling: 1, signed: version }])).rejects.toMatchObject({ code: 'PAYERS_PRODUCT' });
  });
  it('reads a backend without the field as one payer, and any other failure as a stop', async () => {
    expect(await gate(backend([], { errors: [{ message: 'Cannot query field "signedVersion" on type "RatsonShare".' }] }))).toEqual([]);
    expect(await gate(backend([], { errors: [{ message: 'Forbidden access' }] }))).toEqual([]);
    await expect(gate(backend([], new Error('timeout')))).rejects.toThrow('timeout');
  });
});

describe('takePayStep', () => {
  const suppliers: Suppliers = { cost: () => 900, nameOf: () => '' };
  const scene: PayScene = { ratsonId: '7', attrs, proposals: [], ownerId: '1', suppliers: async () => suppliers, asks: [] };
  const step = (b: any, s: any, uid: string) => takePayStep(b, scene, s, uid, now);
  const sign = (ceiling: unknown, v = version) => ({ do: 'sign', ceiling, version: v });

  it('opens with the owner alone, then others join by signing', async () => {
    const b = backend([]);
    expect(await step(b, sign(400), '2')).toEqual({ reason: 'notOpen' });
    expect(await step(b, sign(500), '1')).toMatchObject({ did: 'signed' });
    expect(await step(b, sign(300), '2')).toMatchObject({ did: 'signed', who: 'U2' });
    expect(await step(b, sign(400), '2')).toMatchObject({ did: 'ready' });
    expect(b.shares()).toMatchObject([{ role: 'initiator', publishedAt: now.toISOString() }, { role: 'joiner', ceiling: 400 }]);
  });
  it('signs only what was read, for an amount that is one', async () => {
    const b = backend([{ id: 'a', user: '1', ceiling: 500, signed: version }]);
    expect(await step(b, sign(300, 'b1:old'), '2')).toEqual({ reason: 'changed' });
    for (const bad of [0, -5, null, '300', NaN, Infinity]) expect(await step(b, sign(bad), '2')).toEqual({ reason: 'ceiling' });
    expect(await step(b, sign(0), '1')).toMatchObject({ did: 'signed' });
    expect(b.shares()).toHaveLength(1);
  });
  it('lets a payer leave, and the owner only when nobody else pays', async () => {
    const b = backend([{ id: 'a', user: '1', ceiling: 500, signed: version }, { id: 'b', user: '2', ceiling: 500, signed: version }]);
    expect(await step(b, { do: 'leave' }, '1')).toEqual({ reason: 'notAlone' });
    expect(await step(b, { do: 'leave' }, '9')).toEqual({ reason: 'gone' });
    expect(await step(b, { do: 'leave' }, '2')).toMatchObject({ did: 'left', who: 'U2', ready: true });
    expect(await step(b, { do: 'leave' }, '1')).toMatchObject({ did: 'left' });
  });
  it('goes on without someone who did not sign: only the owner, never someone who did', async () => {
    const b = backend([{ id: 'a', user: '1', ceiling: 500, signed: version }, { id: 'b', user: '2', ceiling: 500, signed: 'b1:old' }, { id: 'c', user: '3', ceiling: 500, signed: version }]);
    expect(await step(b, { do: 'without', id: 'b' }, '3')).toEqual({ reason: 'notOwner' });
    expect(await step(b, { do: 'without', id: 'c' }, '1')).toEqual({ reason: 'signed' });
    expect(await step(b, { do: 'without', id: 'b' }, '1')).toMatchObject({ did: 'without', userId: '2', ready: true });
  });
});

describe('signaturesFollow', () => {
  const after = { ...attrs, name: 'Pool' };
  const rows = [{ id: 'a', user: '1', ceiling: 1, signed: version }, { id: 'b', user: '2', ceiling: 1, signed: version }, { id: 'c', user: '3', ceiling: 1, signed: 'b1:older' }];
  it("keeps the owner's signature on their own change, and asks whoever had signed, once", async () => {
    const b = backend(rows);
    await signaturesFollow(b, { userId: '1' }, '7', attrs, after);
    expect(b.shares().map((s: any) => s.signed)).toEqual([buyersVersion(after), version, 'b1:older']);
    expect(tell.mock.calls).toMatchObject([[{ kind: 'pay', what: 'sign', uids: ['2'], title: 'Pool' }]]);
    expect(tell.mock.calls[0][0].path).toMatch(/^\/plan\/.+#plan-pay$/);
    await signaturesFollow(b, { userId: '1' }, '7', after, { ...after, name: 'Lake' });
    expect(tell).toHaveBeenCalledTimes(1);
  });
  it('asks the owner too when someone they chose made the change, and nobody when nothing did', async () => {
    const b = backend(rows);
    await signaturesFollow(b, { userId: '1' }, '7', attrs, after, 'editor');
    expect(tell.mock.calls[0][0].uids).toEqual(['1', '2']);
    await signaturesFollow(b, { userId: '1' }, '7', attrs, { ...attrs });
    expect(tell).toHaveBeenCalledTimes(1);
  });
});

describe('withCustomerParts', () => {
  const due = { due: 800, ratsonId: '7', customerIds: ['1', '2'], transfers: [{ senderId: '2', amount: 300 }] };
  it('divides a deal by what its customers signed; a deal with one customer is not read', async () => {
    const b = backend([{ id: 'a', user: '1', ceiling: 500, signed: version }, { id: 'b', user: '2', ceiling: 300, signed: version }]);
    const run = (q: string, v: any) => b.execute(q, v);
    expect((await withCustomerParts(due, run)) as any).toMatchObject({ customerParts: [{ userId: '1', part: 500, left: 500 }, { userId: '2', part: 300, left: 0 }] });
    const one = { ...due, customerIds: ['1'] };
    expect(await withCustomerParts(one, run)).toBe(one);
    expect(b.calls).toHaveLength(1);
  });
});
