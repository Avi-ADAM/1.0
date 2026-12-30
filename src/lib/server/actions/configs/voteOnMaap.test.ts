/**
 * A yes on a resource is a yes on one number (PLAN_VALUE_LEDGER V2ב): every vote
 * returns the amount the server stands behind, and a corrected amount never rides on
 * a yes that was given to another one. One-off resources: ../../resources/delivery.server.test.ts.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

const { executeAction, settle } = vi.hoisted(() => ({
  executeAction: vi.fn(async (_key: string, _params: any) => ({ success: true, data: { order: 1, terms: { holder: '1', value: 250 } } })),
  settle: vi.fn(async (..._args: any[]) => ({ rikmashId: 'rk1' }))
}));
vi.mock('$lib/server/actions/index.js', () => ({ actionService: { executeAction } }));
vi.mock('$lib/server/stake/quorum', () => ({ quorumIds: async (_e: unknown, _p: unknown, ids: string[]) => ids }));
vi.mock('$lib/server/fulfillment/stock', () => ({ receiptValueOf: async () => null }));
vi.mock('$lib/server/recurring/settleCycleMaap', () => ({ settleCycleMaap: settle }));

import { voteOnMaapConfig } from './voteOnMaap.js';

const user = (id: string) => ({ data: { id, attributes: {} } });
const vot = (id: string, order = 0) => ({ what: true, order, users_permissions_user: user(id) });
let maap: any;
let saved: any[];

const strapi = {
  async execute(qid: string, vars: any) {
    if (qid === '151getMaapForVote') return { data: { maap: { data: { id: '12', attributes: maap } } } };
    if (qid === '3projectJSONQue') return { data: { project: { data: { attributes: { user_1s: { data: [{ id: '1' }, { id: '2' }] } } } } } };
    saved.push({ qid, ...vars });
    return {};
  }
};
const fetchFn = async () => ({ json: async () => ({ data: {} }) });
const vote = async (userId: string, params: any = {}) =>
  ((await (voteOnMaapConfig.graphqlOperation as any)(
    { askId: '12', projectId: '3', what: true, ...params },
    { userId, jwt: 'j', fetch: fetchFn },
    { strapi }
  )) as any).data;

beforeEach(() => {
  saved = [];
  executeAction.mockClear();
  settle.mockClear();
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
