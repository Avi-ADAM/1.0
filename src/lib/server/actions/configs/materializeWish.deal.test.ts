/**
 * Closing a wish hands each provider the part they agreed to: a mission in progress, or
 * the resource waiting to be confirmed. The whole way runs here — she invites, the
 * provider approves, she closes — because the break was between the steps: the spec of a
 * part is stored `archived: false` (the schema's default), which `activateBom` read as a
 * vote still open, so the deal opened with no work in it.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/server/concierge/rikmaPicture.js', () => ({ resolveRikmaPictureId: async () => null }));
const told = vi.hoisted(() => vi.fn());
vi.mock('$lib/server/wishPlan/tell.js', async (real) => ({ ...(await real<object>()), planTeller: () => told }));

import type { ActionExecutionHandler } from '../types';
import { acceptWishOfferConfig } from './acceptWishOffer';
import { materializeWishConfig } from './materializeWish';
import { requestWishMissionConfig } from './requestWishMission';
import { requestWishResourceConfig } from './requestWishResource';
import { buyersVersion } from '$lib/server/wish/payers';

const WISHER = '10';
const BUILDER = '20';
const LENDER = '21';
const NEIGHBOUR = '11';
const WEAVE = '300';
/** The wish, planned together: whoever pays joined by the plan's link. */
const WISH = { name: 'חתונה בחצר', ai_meta: { plan: { session: '9', taken: [], off: [] } } };
const rel = (id: unknown, attributes: any = {}) => ({ data: id == null ? null : { id: String(id), attributes } });

function world() {
  let next = 100;
  const t = { pendm: {}, pmash: {}, missionLine: {}, resourceLine: {}, proposal: {} } as Record<string, Record<string, any>>;
  const made = { missions: [] as any[], acts: [] as any[], sps: [] as any[], maaps: [] as any[], members: [] as string[], deals: [] as any[] };
  const payers: { userId: string; ceiling: number; signed: string }[] = [];
  const add = (table: string, row: any) => {
    const id = String(next++);
    t[table][id] = { ...row };
    return id;
  };
  const answer = (op: string, id: string) => ({ data: { [op]: { data: { id } } } });

  // The specs as the backend returns them: a relation nobody set reads null.
  const lines = (table: 'missionLine' | 'resourceLine', key: 'pendm' | 'pmash') => ({
    data: Object.entries(t[table]).map(([id, l]) => {
      const spec = t[key][l[key]];
      return {
        id,
        attributes: {
          ...l,
          assignedMember: rel(l.assignedMember),
          mesimabetahalich: rel(null),
          mashabetahalich: rel(null),
          [key]: rel(l[key], {
            ...spec, project: rel(spec.project), rishon: rel(spec.rishon), mission: rel(null),
            open_mission: rel(null), open_mashaabim: rel(null), askm: rel(null), maap: rel(null)
          })
        }
      };
    })
  });
  const product = () => ({
    name: 'חתונה בחצר', pricingMode: 'quote',
    matanot_recipe_missions: lines('missionLine', 'pendm'),
    matanot_recipe_resources: lines('resourceLine', 'pmash')
  });

  const execute = vi.fn(async (qid: string, v: any): Promise<any> => {
    switch (qid) {
      case '105queryRatsonWithProposals':
        return {
          data: {
            ratson: rel('16', { ...WISH, status_ratson: 'negotiating', users_permissions_users: { data: [{ id: WISHER }] }, derivedComplexMatanot: rel('7') }),
            ratsonProposals: {
              data: Object.entries(t.proposal).map(([id, p]) => ({ id, attributes: { ...p, proposer_users: { data: p.proposer_users.map((u: string) => ({ id: u })) } } }))
            }
          }
        };
      // `archived` is not sent for a wish's part: the schema fills it with false.
      case '137createPendmForRecipe':
        return answer('createPendm', add('pendm', { archived: false, ...v }));
      case '138createPmashForRecipe':
        return answer('createPmash', add('pmash', { archived: false, ...v }));
      case '125createMatanotRecipeMission':
        return answer('createMatanotRecipeMission', add('missionLine', v));
      case '128createMatanotRecipeResource':
        return answer('createMatanotRecipeResource', add('resourceLine', v));
      case '101createRatsonProposal':
        return answer('createRatsonProposal', add('proposal', v));
      case '168wishRecipeForMaterialize':
        return { data: { matanot: rel('7', product()) } };
      case '126updateMatanotRecipeMission':
      case '143assignRecipeMissionMember':
        Object.assign(t.missionLine[v.id], v);
        return {};
      case '129updateMatanotRecipeResource':
      case '144assignRecipeResourceMember':
        Object.assign(t.resourceLine[v.id], v);
        return {};
      case 'negoUpdatePendm':
        Object.assign(t.pendm[v.id], v.data);
        return answer('updatePendm', v.id);
      case 'negoUpdatePmash':
        Object.assign(t.pmash[v.id], v.data);
        return answer('updatePmash', v.id);
      case '112commitWishWillingness':
        t.proposal[v.id].status_proposal = v.status_proposal;
        return {};
      case '166crWishWeave':
        made.members = v.members;
        return answer('createProject', WEAVE);
      case '71createSheirutpend':
        return answer('createSheirutpend', '42');
      case '72getSheirutpendById':
        return { data: { sheirutpend: rel('42', { price: 900, total: 900, quant: 1, matanots: { data: [{ id: '7', attributes: product() }] } }) } };
      case '497wishPayers':
        return {
          data: {
            ratsonShares: {
              data: payers.map((p, i) => ({
                id: String(800 + i),
                attributes: { maxContribution: p.ceiling, signedVersion: p.signed, users_permissions_user: rel(p.userId, { username: `u${p.userId}` }) }
              }))
            }
          }
        };
      case '87createSheirut':
        made.deals.push(v.data ?? v);
        return answer('createSheirut', '77');
      case '139createMesimabetahalich':
        made.missions.push(v.data);
        return answer('createMesimabetahalich', String(500 + made.missions.length));
      case '140createAct':
        made.acts.push(v.data);
        return {};
      case '218createSelfNomSp':
        made.sps.push(v);
        return answer('createSp', String(600 + made.sps.length));
      case '141createMaap':
        made.maaps.push(v.data);
        return answer('createMaap', '700');
      default:
        return {};
    }
  });
  const run = async (cfg: any, params: any, userId: string) =>
    ((await (cfg.graphqlOperation as ActionExecutionHandler)(params, { userId, jwt: 'j', fetch: undefined, lang: 'he' } as any, { strapi: { execute } } as any)) as any).data;
  return { t, made, run, payers };
}

describe('closing a wish opens the work its providers agreed to', () => {
  let w: ReturnType<typeof world>;
  const mission = { ratsonId: '16', targetUserId: BUILDER, name: 'הקמת חופה', hours: 6, ratePerHour: 100 };
  const resource = { ratsonId: '16', targetUserId: LENDER, name: 'כיסאות', quantity: 30, price: 10 };
  beforeEach(() => {
    w = world();
  });

  it('a mission for the one who does it, and a resource for the one who brings it', async () => {
    const m = await w.run(requestWishMissionConfig, mission, WISHER);
    const r = await w.run(requestWishResourceConfig, resource, WISHER);
    await w.run(acceptWishOfferConfig, { ratsonId: '16', proposalId: m.proposalId }, BUILDER);
    await w.run(acceptWishOfferConfig, { ratsonId: '16', proposalId: r.proposalId }, LENDER);

    const deal = await w.run(materializeWishConfig, { ratsonId: '16' }, WISHER);
    expect(deal).toMatchObject({ success: true, weaveId: WEAVE, serviceId: '77', providerCount: 2 });
    expect([...w.made.members].sort()).toEqual([BUILDER, LENDER]);

    expect(w.made.missions).toHaveLength(1);
    expect(w.made.missions[0]).toMatchObject({ project: WEAVE, name: 'הקמת חופה', hoursassinged: 6, perhour: 100, users_permissions_user: BUILDER });
    expect(w.made.acts).toHaveLength(1);
    expect(w.made.acts[0]).toMatchObject({ my: BUILDER, mesimabetahaliches: '501' });

    expect(w.made.sps).toHaveLength(1);
    expect(w.made.sps[0]).toMatchObject({ userId: LENDER, name: 'כיסאות', unit: 30, price: 10 });
    expect(w.made.maaps).toHaveLength(1);
    expect(w.made.maaps[0]).toMatchObject({ project: WEAVE, sp: '601' });
  });

  it('nothing opens, and no deal closes, while a provider has not agreed', async () => {
    await w.run(requestWishMissionConfig, mission, WISHER);
    await expect(w.run(materializeWishConfig, { ratsonId: '16' }, WISHER)).rejects.toThrow();
    expect(w.made.missions).toEqual([]);
    expect(w.made.members).toEqual([]);
  });

  // 900 in all: 6 hours at 100, and 30 chairs at 10.
  describe('when two people pay for it', () => {
    const signed = buyersVersion(WISH);
    beforeEach(async () => {
      told.mockClear();
      const m = await w.run(requestWishMissionConfig, mission, WISHER);
      const r = await w.run(requestWishResourceConfig, resource, WISHER);
      await w.run(acceptWishOfferConfig, { ratsonId: '16', proposalId: m.proposalId }, BUILDER);
      await w.run(acceptWishOfferConfig, { ratsonId: '16', proposalId: r.proposalId }, LENDER);
    });

    it('both are its customers, and the one who did not close it hears', async () => {
      w.payers.push({ userId: NEIGHBOUR, ceiling: 400, signed }, { userId: WISHER, ceiling: 500, signed });
      await w.run(materializeWishConfig, { ratsonId: '16' }, WISHER);
      expect(w.made.deals).toHaveLength(1);
      expect(w.made.deals[0].users_permissions_users).toEqual([WISHER, NEIGHBOUR]);
      expect(told).toHaveBeenCalledWith(expect.objectContaining({ what: 'closed', uids: [NEIGHBOUR], path: '/deals/77' }));
    });

    it.each([
      ['their ceilings do not reach the price', 399, signed, { waiting: 0, short: 1 }],
      ['one signed another version', 400, 'b1:older', { waiting: 1 }]
    ])('nothing is created while %s', async (_why, ceiling, version, details) => {
      w.payers.push({ userId: WISHER, ceiling: 500, signed }, { userId: NEIGHBOUR, ceiling, signed: version });
      await expect(w.run(materializeWishConfig, { ratsonId: '16' }, WISHER)).rejects.toMatchObject({ code: 'PAYERS_NOT_READY', details });
      expect(w.made.deals).toEqual([]);
      expect(w.made.members).toEqual([]);
      expect(w.made.missions).toEqual([]);
    });
  });
});
