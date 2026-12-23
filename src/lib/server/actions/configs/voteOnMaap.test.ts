/**
 * A yes on a resource is a yes on one number (PLAN_VALUE_LEDGER V2ב): every vote
 * returns the amount the server stands behind, and a corrected amount never rides on
 * a yes that was given to another one.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

const { executeAction, settle } = vi.hoisted(() => ({
  executeAction: vi.fn(async (_key: string, _params: any) => ({ success: true, data: { order: 1, terms: { holder: '1', value: 250 } } })),
  settle: vi.fn(async (..._args: any[]) => ({ rikmashId: 'rk1' }))
}));
vi.mock('$lib/server/actions/index.js', () => ({ actionService: { executeAction } }));
vi.mock('$lib/server/stake/quorum', () => ({ quorumIds: async (_e: unknown, _p: unknown, ids: string[]) => ids }));
vi.mock('$lib/server/fulfillment/stock', () => ({ receiptValueOf: async () => null }));
vi.mock('$lib/server/resources/grantBooking.js', () => ({ openGrantBooking: async () => {} }));
vi.mock('$lib/server/recurring/settleCycleMaap', () => ({ settleCycleMaap: settle }));

import { voteOnMaapConfig } from './voteOnMaap.js';

const user = (id: string) => ({ data: { id, attributes: {} } });
const vot = (id: string, order = 0) => ({ what: true, order, users_permissions_user: user(id) });
let maap: any;
let saved: any[];
let posted: string[];

const strapi = {
  async execute(qid: string, vars: any) {
    if (qid === '151getMaapForVote') return { data: { maap: { data: { id: '12', attributes: maap } } } };
    if (qid === '3projectJSONQue') return { data: { project: { data: { attributes: { user_1s: { data: [{ id: '1' }, { id: '2' }] } } } } } };
    saved.push({ qid, ...vars });
    return {};
  }
};
const fetchFn = async (_url: string, init: any) => {
  posted.push(JSON.parse(init.body).query);
  return { json: async () => ({ data: { createRikmash: { data: { id: 'rk1' } } } }) };
};
const vote = async (userId: string, params: any = {}) =>
  ((await (voteOnMaapConfig.graphqlOperation as any)(
    { askId: '12', projectId: '3', what: true, ...params },
    { userId, jwt: 'j', fetch: fetchFn },
    { strapi }
  )) as any).data;

beforeEach(() => {
  saved = [];
  posted = [];
  executeAction.mockClear();
  settle.mockClear();
});

describe('a one-off resource', () => {
  beforeEach(() => {
    maap = {
      name: 'chairs',
      vots: [],
      sp: { data: { id: '5', attributes: { myp: 30, unit: 10, users_permissions_user: user('1') } } },
      open_mashaabim: { data: { id: '9', attributes: { name: 'chairs', kindOf: 'perUnit', easy: 20, price: 40 } } }
    };
  });

  it('says what it is worth on the first yes, and files the same on the last', async () => {
    // The rikma's 20 per unit is what stood when everyone agreed. What the giver first
    // valued it at (30) is not a second price to average with.
    const worth = { holder: '1', value: 200, units: 10, price: 20 };
    expect(await vote('1')).toMatchObject({ consensus: false, terms: worth });
    maap.vots = [vot('1')];
    expect(await vote('2')).toMatchObject({ consensus: true, terms: worth });
    expect(posted[0]).toContain('total: 200,');
  });
});

describe('a member’s own proposal, with no open resource', () => {
  const sp = { myp: 30, unit: 10, kindOf: 'perUnit', users_permissions_user: user('1') };
  const pmash = (over: any = {}) => ({ data: { id: '7', attributes: { name: 'chairs', kindOf: 'perUnit', hm: 10, easy: 30, price: 40, ...over } } });
  const round = (ordern: number, a: any) => ({ attributes: { ordern, ...a } });

  it('ten units are ten, not one', async () => {
    maap = { name: 'chairs', vots: [vot('1')], sp: { data: { id: '5', attributes: sp } }, pmash: pmash() };
    expect(await vote('2')).toMatchObject({ consensus: true, terms: { holder: '1', value: 300, units: 10, price: 30 } });
    expect(posted[0]).toContain('total: 300,');
    expect(posted[0]).toContain('kindOf: perUnit,');
  });

  it('the last counter is what everyone signed', async () => {
    const askm = { data: { attributes: { nego_mashes: { data: [round(2, { easy: 20 }), round(1, { easy: 25, hm: 8 })] } } } };
    maap = { name: 'chairs', vots: [], sp: { data: { id: '5', attributes: sp } }, pmash: pmash({ askm }) };
    expect(await vote('1')).toMatchObject({ terms: { value: 200, units: 10, price: 20 } });
  });

  it('a row from before the link counts by the giver’s own resource', async () => {
    maap = { name: 'chairs', vots: [], sp: { data: { id: '5', attributes: sp } } };
    expect(await vote('1')).toMatchObject({ terms: { value: 300 } });
  });
});

describe('a month of a recurring resource', () => {
  beforeEach(() => {
    maap = {
      name: 'rent',
      cycleIndex: 3,
      quantityDelivered: 200,
      vots: [vot('1')],
      mashabetahalich: { data: { id: '40', attributes: { pricePerUnit: 200, users_permissions_user: user('1') } } }
    };
  });

  it('another member approves the reported amount, and cannot change it with a yes', async () => {
    expect(await vote('2', { amount: 999 })).toMatchObject({ consensus: true, terms: { holder: '1', value: 200 } });
    expect(settle.mock.calls[0][2]).toMatchObject({ spend: 200 });
  });

  it('correcting an amount someone already approved opens a new round', async () => {
    maap.vots = [vot('1'), vot('2')];
    const data = await vote('1', { amount: 250 });
    expect(executeAction.mock.calls[0].slice(0, 2)).toEqual(['submitNegoMaap', { askId: '12', projectId: '3', newAmount: 250 }]);
    expect(data).toMatchObject({ consensus: false, order: 1, terms: { value: 250 } });
    expect(settle).not.toHaveBeenCalled();
    expect(saved).toEqual([]);
  });

  it('correcting one nobody else approved yet just changes it', async () => {
    expect(await vote('1', { amount: 250 })).toMatchObject({ consensus: false, order: 0, terms: { value: 250 } });
    expect(executeAction).not.toHaveBeenCalled();
    expect(saved[0]).toMatchObject({ qid: 'mrUpdateCycleMaap', data: { quantityDelivered: 250 } });
  });
});
