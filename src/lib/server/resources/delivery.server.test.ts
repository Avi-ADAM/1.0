/**
 * A one-off resource from "agreed" to the books, through the real writes: who may say
 * what, what is filed, that a need nobody fills opens again, and that a customer does not
 * pay for a part that never came.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ lastTie: false, ended: [] as string[], bookings: [] as any[] }));
vi.mock('$lib/server/stake/quorum', () => ({ quorumIds: async (_e: unknown, _p: unknown, ids: string[]) => ids }));
vi.mock('$lib/server/archive/membership.js', () => ({
  assessMembership: async () => ({ isLastTie: h.lastTie }),
  endMembership: async (_e: unknown, _p: string, uid: string) => (h.ended.push(uid), { removed: true, remainingMemberIds: [] })
}));
vi.mock('./bookingStore.js', () => ({
  bestEffort: async (_l: string, fn: () => Promise<unknown>) => fn(),
  findGrantRow: async () => 'b1',
  updateGrantRow: async (_e: unknown, id: string, a: any) => h.bookings.push({ move: id, ...a }),
  releaseBookings: async (_e: unknown, a: any) => h.bookings.push({ release: a.ids })
}));
vi.mock('./grantBooking.js', () => ({ openGrantBooking: async (_e: unknown, a: any) => h.bookings.push({ hold: a.terms.hm, maap: a.maapId }) }));
vi.mock('$lib/server/sheirut/dealTrack', () => ({
  loadDealTracks: async (_r: unknown, ids: string[]) => Object.fromEntries(ids.map((id) => [id, id === '91' ? 'fixed' : 'atCost']))
}));

import { matureDelivery, putVersion, signVersion, withdrawGiver } from './delivery';

const rel = (id: string | null, attributes: any = {}) => ({ data: id ? { id, attributes } : null });
const GIVER = '1';
const MEMBER = '2';
let maaps: Record<string, any>;
let world: { need: any; spec: any; others: any[] };
let log: Array<[string, any]>;
let fail: string | null;

const line = () =>
  ({
    data: [
      {
        id: 'L1',
        attributes: {
          quantityPerUnit: 10, pricePerUnit: 20, atCustomer: true, assignedMember: rel(GIVER),
          matanot: rel('80', {
            sheiruts: { data: [
              { id: '90', attributes: { quant: 1, total: 500, project: rel('3'), users_permissions_users: { data: [{ id: '70' }] } } },
              { id: '91', attributes: { quant: 1, total: 500, project: rel('3'), users_permissions_users: { data: [{ id: '71' }] } } },
              { id: '92', attributes: { quant: 1, total: 500, moneyTransfered: true, project: rel('3') } },
              { id: '93', attributes: { quant: 1, total: 500, project: rel('4') } }
            ] }
          })
        }
      }
    ]
  });

let ids = 0;
const run = async (qid: string, vars: any): Promise<any> => {
  log.push([qid, vars]);
  if (qid === fail) return { errors: [{ message: 'Forbidden' }] };
  switch (qid) {
    case 'deliveryRead': {
      const m = maaps[vars.id];
      if (!m) return { data: { maap: { data: null } } };
      return { data: { maap: rel(vars.id, {
        ...m,
        vots: m.vots.map((v: any) => ({ ...v, users_permissions_user: rel(String(v.users_permissions_user)) })),
        mashabetahalich: rel(m.engine ?? null),
        timegrama: rel(m.timegrama ?? null),
        rikmash: rel(m.rikmash ?? null),
        forum: rel(m.forum ?? null),
        project: rel('3', { projectName: 'R', restime: 'feh', user_1s: { data: [{ id: GIVER, attributes: { username: 'Dana' } }, { id: MEMBER, attributes: { username: 'Eli' } }] } }),
        sp: rel('5', { users_permissions_user: rel(GIVER, { username: 'Dana' }), unit: 10, kindOf: 'perUnit', myp: 20 }),
        open_mashaabim: world.need ? rel('9', world.need) : rel(null),
        pmash: world.spec ? rel('30', world.spec) : rel(null)
      }) } };
    }
    case 'deliveryOthers':
      return { data: { maaps: { data: world.others } } };
    case 'mrUpdateCycleMaap':
      Object.assign(maaps[vars.id], vars.data);
      return { data: {} };
    case 'mrLinkMaapTimegrama':
      maaps[vars.id].timegrama = vars.timegrama;
      return { data: {} };
    case 'mrCreateCycleTimegrama':
      return { data: { createTimegrama: rel('tg') } };
    case 'mrCreateRikmash':
      for (const id of vars.data.maaps) maaps[id].rikmash = 'rk';
      return { data: { createRikmash: rel('rk') } };
    case '141createMaap': {
      const id = `m${++ids}`;
      maaps[id] = { ...vars.data };
      return { data: { createMaap: rel(id) } };
    }
    case 'deliveryOpenNeed':
      return { data: { createOpenMashaabim: rel('om2') } };
    case 'deliveryCreateSpec':
      return { data: { createPmash: rel('p2') } };
    case '128createMatanotRecipeResource':
      return { data: { createMatanotRecipeResource: rel('L2') } };
    default:
      return { data: {} };
  }
};
const matchNeed = vi.fn(async () => {});
const onDealChanged = vi.fn(async () => {});
const deps = () => ({ run, exec: async () => ({ data: {} }), matchNeed, onDealChanged });
const base = { maapId: '12', projectId: '3' };
const wrote = (qid: string) => log.filter(([q]) => q === qid).map(([, v]) => v);
const filed = () => wrote('mrCreateRikmash').map((v) => v.data);
const writes = () => log.filter(([q]) => !['deliveryRead', 'deliveryOthers'].includes(q));

beforeEach(() => {
  ids = 0;
  log = [];
  fail = null;
  Object.assign(h, { lastTie: false, ended: [], bookings: [] });
  matchNeed.mockClear();
  onDealChanged.mockClear();
  maaps = { '12': { name: 'chairs', vots: [], quantityDelivered: null, forum: 'f1' } };
  world = { need: { name: 'chairs', kindOf: 'perUnit', easy: 20, hm: 10, archived: true }, spec: null, others: [] };
});

const brought = (amount = 10, more: any = {}) => putVersion(deps(), { ...base, me: GIVER, amount, ...more });

describe('who may say what', () => {
  it('nobody approves before the giver said it was brought', async () => {
    await expect(signVersion(deps(), { ...base, me: MEMBER })).rejects.toMatchObject({ code: 'CONFLICT' });
    await expect(putVersion(deps(), { ...base, me: MEMBER, amount: 10 })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(writes()).toEqual([]);
  });
  it('the rikma is read from the card, never from what was sent', async () => {
    for (const call of [
      () => brought(10, { projectId: '4' }),
      () => signVersion(deps(), { ...base, projectId: '4', me: MEMBER }),
      () => withdrawGiver(deps(), { ...base, projectId: '4', me: GIVER })
    ]) await expect(call()).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(writes()).toEqual([]);
  });
  it('a stranger neither proposes, signs nor withdraws, and a member does not withdraw for the giver', async () => {
    await expect(putVersion(deps(), { ...base, me: '99', amount: 0, rest: 'other', note: 'gone' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(signVersion(deps(), { ...base, me: '99' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(withdrawGiver(deps(), { ...base, me: MEMBER })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(writes()).toEqual([]);
  });
  it('a month of a recurring resource is not answered here', async () => {
    maaps['12'].engine = '40';
    await expect(brought()).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });
  it('a yes to a version that was replaced is refused', async () => {
    await brought();
    await putVersion(deps(), { ...base, me: MEMBER, amount: 8, rest: 'none', note: 'two broken', order: 1 });
    await expect(signVersion(deps(), { ...base, me: GIVER, order: 1 })).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(filed()).toEqual([]);
  });
  it('typed words cannot rewrite the version', async () => {
    await brought();
    await signVersion(deps(), { ...base, me: MEMBER, why: '📦 10→0 . | nothing' });
    expect(filed()[0]).toMatchObject({ total: 200 });
  });
});

describe('what is filed', () => {
  it('all of it: the giver says so, the member signs, the books get the agreed value', async () => {
    const r = await brought();
    expect(r).toMatchObject({ order: 1, outcome: null, terms: { holder: GIVER, value: 200, units: 10, price: 20 } });
    expect(maaps['12'].timegrama).toBe('tg');
    const s = await signVersion(deps(), { ...base, me: MEMBER, order: 1 });
    expect(s.outcome).toMatchObject({ then: 'done', rikmashId: 'rk' });
    expect(filed()).toEqual([expect.objectContaining({ total: 200, hm: 10, sp: '5', users_permissions_user: GIVER, project: '3' })]);
    expect(maaps['12'].archived).toBe(true);
    await expect(signVersion(deps(), { ...base, me: MEMBER })).rejects.toMatchObject({ code: 'ALREADY_RESOLVED' });
  });
  it('a member’s other version needs the giver’s yes, and the rest gets a card of its own', async () => {
    await brought();
    const c = await putVersion(deps(), { ...base, me: MEMBER, amount: 8, rest: 'more', note: 'two are on the way' });
    expect(c).toMatchObject({ order: 2, outcome: null });
    expect(wrote('mrResetTimegrama')).toHaveLength(1);
    const s = await signVersion(deps(), { ...base, me: GIVER, order: 2 });
    expect(s.outcome).toMatchObject({ then: 'next', nextMaapId: 'm1' });
    expect(filed()).toEqual([expect.objectContaining({ total: 160, hm: 8 })]);
    expect(maaps.m1).toMatchObject({ open_mashaabim: '9', forum: 'f1', archived: false });
    // The second card files the two that were left, and no more.
    await expect(putVersion(deps(), { ...base, maapId: 'm1', me: GIVER, amount: 3 })).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    await putVersion(deps(), { ...base, maapId: 'm1', me: GIVER, amount: 2 });
    await signVersion(deps(), { ...base, maapId: 'm1', me: MEMBER });
    expect(filed().map((d) => d.total)).toEqual([160, 40]);
  });
  it('silence settles what was said, and only that', async () => {
    expect(await matureDelivery(deps(), '12')).toBeNull();
    expect(writes()).toEqual([]);
    await brought();
    expect((await matureDelivery(deps(), '12'))?.outcome).toMatchObject({ then: 'done', value: 200 });
    expect(await matureDelivery(deps(), '12')).toBeNull();
    expect(filed()).toHaveLength(1);
  });
  it('nothing yet, still coming: the card waits again and the next answer is a new round', async () => {
    await brought();
    await putVersion(deps(), { ...base, me: MEMBER, amount: 0, rest: 'more', note: 'not here' });
    expect((await signVersion(deps(), { ...base, me: GIVER })).outcome).toMatchObject({ then: 'back' });
    expect(maaps['12']).toMatchObject({ quantityDelivered: null });
    expect(maaps['12'].archived).not.toBe(true);
    expect((await brought()).order).toBe(3);
  });
  it('a run that broke after the books files nothing twice', async () => {
    await brought();
    maaps['12'].rikmash = 'rk';
    await signVersion(deps(), { ...base, me: MEMBER });
    expect(filed()).toEqual([]);
    expect(maaps['12'].archived).toBe(true);
  });
});

describe('it never gets stuck', () => {
  it('“I can’t bring it”: off the giver, the same need open again and matched', async () => {
    const r = await withdrawGiver(deps(), { ...base, me: GIVER });
    expect(r).toMatchObject({ openMashaabimId: '9', endsMembership: false });
    expect(wrote('deliveryUpdateNeed')).toEqual([{ id: '9', data: { archived: false, declinedsps: ['5'] } }]);
    expect(maaps['12'].archived).toBe(true);
    expect(matchNeed).toHaveBeenCalledWith('9');
    expect(h.bookings).toEqual([{ release: ['b1'] }]);
  });
  it('the card stays when the need could not be opened', async () => {
    fail = 'deliveryUpdateNeed';
    await expect(withdrawGiver(deps(), { ...base, me: GIVER })).rejects.toThrow();
    expect(maaps['12'].archived).not.toBe(true);
  });
  it('a preview writes nothing, and says when the membership would end', async () => {
    h.lastTie = true;
    expect(await withdrawGiver(deps(), { ...base, me: GIVER, preview: true })).toMatchObject({ endsMembership: true });
    expect(writes()).toEqual([]);
    expect(h.ended).toEqual([]);
    await withdrawGiver(deps(), { ...base, me: GIVER });
    expect(h.ended).toEqual([GIVER]);
  });
  it('another promise of theirs keeps the membership', async () => {
    h.lastTie = true;
    world.others = [{ id: '13' }];
    await withdrawGiver(deps(), { ...base, me: GIVER });
    expect(h.ended).toEqual([]);
  });
  it('a giver who disappeared: a member proposes to look for someone else, and silence agrees', async () => {
    await putVersion(deps(), { ...base, me: MEMBER, amount: 0, rest: 'other', note: 'no answer for a month' });
    expect((await matureDelivery(deps(), '12'))?.outcome).toMatchObject({ then: 'reopen', openMashaabimId: '9' });
    expect(filed()).toEqual([]);
  });
  it('a claimed delivery is answered with a version, not by stepping back', async () => {
    await brought();
    await expect(withdrawGiver(deps(), { ...base, me: GIVER })).rejects.toMatchObject({ code: 'CONFLICT' });
  });
  it('a member’s own proposal has no open need: one is opened from what was agreed', async () => {
    world = { need: null, spec: { name: 'chairs', kindOf: 'perUnit', easy: 20, hm: 10 }, others: [] };
    await withdrawGiver(deps(), { ...base, me: GIVER });
    expect(wrote('deliveryOpenNeed')[0].data).toMatchObject({ hm: 10, price: 20, kindOf: 'perUnit', pmash: '30', project: '3', archived: false });
  });
});

describe('a part of a customer’s deal', () => {
  beforeEach(() => {
    world.need.pmash = rel('30', { matanot_recipe_resources: line() });
  });
  it('she does not pay for what never came; fixed, settled and other rikmas’ deals do not move', async () => {
    await brought(8, { rest: 'none', note: 'two broke' });
    await signVersion(deps(), { ...base, me: MEMBER });
    expect(wrote('415fillRecipeResource')).toEqual([{ id: 'L1', data: { quantityPerUnit: 8, pricePerUnit: 20 } }]);
    expect(wrote('213updateSheirut')).toEqual([{ id: '90', data: { total: 460, price: 460 } }]);
    expect(onDealChanged).toHaveBeenCalledTimes(1);
  });
  it('all of it reopened: the part has nobody on it, so the next one needs her yes', async () => {
    await withdrawGiver(deps(), { ...base, me: GIVER });
    expect(wrote('415fillRecipeResource')).toEqual([{ id: 'L1', data: { assignedMember: null } }]);
    expect(wrote('213updateSheirut')).toEqual([{ id: '90', data: { total: 300, price: 300 } }]);
  });
  it('a part reopened: a line of its own, still marked as at her place', async () => {
    await brought(8, { rest: 'other', note: 'I have only eight' });
    await signVersion(deps(), { ...base, me: MEMBER });
    expect(wrote('deliveryOpenNeed')[0].data).toMatchObject({ hm: 2, pmash: 'p2' });
    expect(wrote('128createMatanotRecipeResource')[0]).toMatchObject({ matanot: '80', pmash: 'p2', quantityPerUnit: 2, pricePerUnit: 20 });
    expect(wrote('415fillRecipeResource')).toContainEqual({ id: 'L2', data: { atCustomer: true } });
  });
  it('the rest still comes from the same person: the deal does not move', async () => {
    await brought(8, { rest: 'more', note: 'two tomorrow' });
    await signVersion(deps(), { ...base, me: MEMBER });
    expect(wrote('213updateSheirut')).toEqual([]);
    expect(wrote('415fillRecipeResource')).toEqual([]);
  });
});
