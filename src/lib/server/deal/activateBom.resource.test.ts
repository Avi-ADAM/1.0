/**
 * A deal's resource line opens a maap only for somebody who agreed to bring it, and
 * that maap can be approved to the end: from the line, through the provider saying it
 * was brought (proposeDelivery) and every member's vote (voteOnMaap), to the Rikmash, at the number `applicationTerms` gives.
 *
 * It used to open one with no `Sp`, which voteOnMaap refuses, so nobody could approve it.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/server/actions/index.js', () => ({ actionService: { executeAction: vi.fn() } }));
vi.mock('$lib/server/stake/quorum', () => ({ quorumIds: async (_e: unknown, _p: unknown, ids: string[]) => ids }));
vi.mock('$lib/server/resources/grantBooking.js', () => ({ openGrantBooking: async () => {} }));

import { applicationTerms, resourceValue } from '$lib/resources/value';
import { voteOnMaapConfig } from '$lib/server/actions/configs/voteOnMaap';
import { proposeDeliveryConfig } from '$lib/server/actions/configs/proposeDelivery';
import { measureOf } from '$lib/resources/delivery';
import { qids } from '../../../routes/api/send/qids.js';
import { activateBom } from './activateBom';

const PROVIDER = '7';
const PARTNER = '8';
const rel = (id: string | null, attributes: any = {}) => ({ data: id ? { id, attributes } : null });

/** The rows the deal and the votes write and read back. */
let db: { pmash: Record<string, any>; sps: any[]; maaps: any[]; rikmash: any[] };

const execute = async (qid: string, vars: any): Promise<any> => {
  switch (qid) {
    case 'negoUpdatePmash':
      Object.assign(db.pmash[vars.id], vars.data);
      return { data: { updatePmash: { data: { id: vars.id } } } };
    case '218createSelfNomSp': {
      const { userId, publishedAt: _at, ...sp } = vars;
      db.sps.push({ ...sp, users_permissions_user: rel(userId) });
      return { data: { createSp: { data: { id: String(db.sps.length) } } } };
    }
    case 'mrFindOpenSelfAcceptanceMaap':
      return { data: { maaps: { data: [] } } };
    case '141createMaap':
      db.maaps.push({ ...vars.data, vots: [] });
      return { data: { createMaap: { data: { id: String(db.maaps.length) } } } };
    case '151getMaapForVote':
    case 'deliveryRead': {
      const m = db.maaps[Number(vars.id) - 1];
      return {
        data: {
          maap: {
            data: {
              id: vars.id,
              attributes: { ...m, vots: m.vots.map((v: any) => ({ ...v, users_permissions_user: rel(v.users_permissions_user) })), project: rel('51', { user_1s: { data: [{ id: PROVIDER }, { id: PARTNER }] } }), sp: rel(m.sp ?? null, db.sps[Number(m.sp) - 1]), pmash: rel(m.pmash ?? null, db.pmash[m.pmash]), open_mashaabim: rel(null) }
            }
          }
        }
      };
    }
    case 'mrUpdateCycleMaap':
      Object.assign(db.maaps[Number(vars.id) - 1], vars.data);
      return {};
    case 'mrCreateRikmash':
      db.rikmash.push(vars.data);
      return { data: { createRikmash: { data: { id: 'rk1' } } } };
    case 'mrCreateCycleTimegrama':
      return { data: { createTimegrama: { data: { id: 'tg1' } } } };
    case 'mrLinkMaapTimegrama':
    case 'mrSetTimegramaDone':
      return {};
    default:
      throw new Error(`unexpected qid ${qid}`);
  }
};
const exec = vi.fn(execute);

const act = async (config: any, userId: string, params: any) =>
  (
    await config.graphqlOperation(
      { askId: '1', projectId: '51', ...params },
      { userId, jwt: 'j', fetch: async () => ({ ok: true, json: async () => ({ data: {} }) }) },
      { strapi: { execute } }
    )
  ).data;

/** A line of the product, its pmash as the deal reads it. */
const deal = (spec: any, line: any = {}) => {
  db.pmash['30'] = spec;
  return activateBom(exec, {
    projectId: '51',
    fallbackSellerId: PARTNER,
    matanot: {
      id: '80',
      attributes: {
        name: 'חבילה',
        matanot_recipe_missions: { data: [] },
        matanot_recipe_resources: {
          data: [{ id: 'r1', attributes: { mode: 'createNew', assignedMember: rel(PROVIDER), mashabetahalich: rel(null), pmash: rel('30', { ...spec }), ...line } }]
        }
      }
    }
  });
};

// Strapi writes `archived: false` on a spec nobody votes on; it is not an open vote.
const wishSpec = (over: any = {}) => ({
  name: 'כיסאות', kindOf: 'total', hm: 1, price: 120, easy: 120, archived: false,
  project: rel(null), open_mashaabim: rel(null), askm: rel(null), maap: rel(null), ...over
});

beforeEach(() => {
  db = { pmash: {}, sps: [], maaps: [], rikmash: [] };
  exec.mockClear();
});

describe('a part of a wish, brought by the provider who agreed to it', () => {
  it.each([
    ['a whole price', { hm: 1, price: 120, easy: 120 }, 120, 'total'],
    ['ten units, authored as a whole price', { hm: 10, price: 20, easy: 20 }, 200, 'perUnit'],
    ['three units at a monthly price', { kindOf: 'monthly', hm: 3, price: 100, easy: 100 }, 300, 'monthly'],
    ['given for nothing', { hm: 2, price: 0, easy: 0 }, 0, 'perUnit']
  ])('%s: approved by everyone and registered at what was agreed', async (_name, terms, worth, kindOf) => {
    await deal(wishSpec(terms));
    expect(db.maaps).toHaveLength(1);
    expect(db.maaps[0]).toMatchObject({ project: '51', pmash: '30', sp: '1', name: 'כיסאות' });

    const agreed = applicationTerms({ sp: db.sps[0], pmash: db.pmash['30'] });
    expect(agreed.kindOf).toBe(kindOf);
    expect(resourceValue(agreed)).toBe(worth);

    // The provider says it was brought, and that is their yes.
    const all = measureOf(agreed).full;
    expect(await act(proposeDeliveryConfig, PROVIDER, { amount: all })).toMatchObject({ consensus: false, terms: { holder: PROVIDER, value: worth } });
    expect(db.rikmash).toEqual([]);
    expect(await act(voteOnMaapConfig, PARTNER, { what: true })).toMatchObject({ consensus: true, rikmashId: 'rk1', terms: { holder: PROVIDER, value: worth } });
    expect(db.rikmash).toEqual([expect.objectContaining({ total: worth, users_permissions_user: PROVIDER, sp: '1' })]);
  });

  it('opens nothing when the units could not be set right', async () => {
    exec.mockImplementationOnce(async () => ({ errors: [{ message: 'Forbidden' }] }));
    await deal(wishSpec({ hm: 10 }));
    expect(db.sps).toEqual([]);
    expect(db.maaps).toEqual([]);
  });
});

describe('nobody agreed to bring it here: no maap, and nothing under anyone’s name', () => {
  it.each([
    ['the rikma’s own product, a member only named on the line', wishSpec({ archived: true, project: rel('51') }), {}],
    ['approved and opened to others', wishSpec({ archived: true, project: rel('51'), open_mashaabim: rel('60') }), {}],
    ['still being voted on', wishSpec({ project: rel('51') }), {}],
    ['a part of a wish nobody took', wishSpec(), { assignedMember: rel(null) }],
    ['a part taken through its open resource', wishSpec({ open_mashaabim: rel('60') }), {}],
    ['already opened by an earlier deal', wishSpec({ maap: rel('12') }), {}],
    ['a candidacy already registers it', wishSpec({ askm: rel('13') }), {}]
  ])('%s', async (_name, spec, line) => {
    await deal(spec, line);
    expect(exec).not.toHaveBeenCalled();
  });
});

it.each(['72getSheirutpendById', 'offsiteDealProduct'])('%s reads what tells the two apart', (qid) => {
  const query: string = (qids as any)[qid];
  const mission = query.slice(query.indexOf('matanot_recipe_missions'), query.indexOf('matanot_recipe_resources'));
  expect(mission).toMatch(/assignedMember \{ data \{ id \} \}/);
  for (const f of ['archived', 'project {', 'open_mission {']) expect(mission.slice(mission.indexOf('pendm {'))).toContain(f);
  const line = query.slice(query.indexOf('matanot_recipe_resources'));
  expect(line).toMatch(/assignedMember \{ data \{ id \} \}/);
  const pmash = line.slice(line.indexOf('pmash {'), line.indexOf('mashabetahalich {'));
  for (const f of ['price', 'easy', 'hm', 'kindOf', 'project {', 'open_mashaabim {', 'askm {', 'maap {']) expect(pmash).toContain(f);
});
