/**
 * A resource's number, from the offer to the books: what is filed is a number one side
 * put on the table and the other approved — the last round — and never one in between
 * ($lib/resources/value). The real actions run here one after another over one small
 * store, so a step that reads its number elsewhere fails.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ strapi: null as any }));
vi.mock('$lib/server/actions', () => ({ strapiClient: { execute: (...a: any[]) => db.strapi.execute(...a) } }));
vi.mock('$lib/server/stake/quorum', () => ({
  quorumIds: async (_e: unknown, _p: unknown, ids: any[]) => ids.map(String),
  isStakeSigner: async () => false
}));
vi.mock('$lib/server/deal/offerDeal.js', () => ({
  loadOfferDeal: async () => null,
  loadCandidacyDeal: async () => null,
  notifyDealClients: async () => {},
  notifyDealClientsOfCounter: async () => {}
}));
vi.mock('../../nego/timegrama.js', () => ({
  ensureCandidacyTimegrama: async () => 'tg1',
  ensureCandidacyClock: async () => ({ id: 'tg1', created: false, deadline: null })
}));
vi.mock('$lib/server/resources/grantBooking.js', () => ({ openGrantBooking: async () => {} }));
vi.mock('$lib/server/fulfillment/stock', () => ({ receiptValueOf: async () => null }));
vi.mock('$lib/server/recurring/settleCycleMaap', () => ({ settleCycleMaap: vi.fn() }));
vi.mock('$lib/server/notifications/matured', () => ({ tellMatured: async () => {} }));

import { createMashaabimRequestConfig } from './createMashaabimRequest.js';
import { counterOnAskmConfig } from './counterOnAskm.js';
import { acceptCounterOnAskmConfig } from './acceptCounterOnAskm.js';
import { finalizeAskmAcceptanceConfig } from './finalizeAskmAcceptance.js';
import { voteOnMaapConfig } from './voteOnMaap.js';
import { proposeDeliveryConfig } from './proposeDelivery.js';
import { measureOf } from '$lib/resources/delivery';
import { extractAskedResources, extractWegets } from '$lib/utils/levDataExtractors';
import { resourceValue } from '$lib/resources/value';
import { Askm } from '../../../../routes/api/timegrama/askm.svelte';

const rel = (id: string, attributes: any = {}) => ({ data: { id, attributes } });
const list = (rows: any[]) => ({ data: rows });

/** Rikma 3 of members 1 and 2 needs a projector (open resource 9); 7 brings one (Sp 5). */
function rikma({ offer = {} as any, mine = {} as any, members = ['1', '2'] } = {}) {
  const open: any = { name: 'Projector', kindOf: 'total', archived: false, ...offer };
  const sp: any = { kindOf: 'total', unit: 1, ...mine, users_permissions_user: rel('7', { username: 'Noa' }) };
  const askm: any = { vots: [], rounds: [] as any[], archived: false, exists: false };
  const maap: any = { vots: [], exists: false };
  const filed: number[] = [];
  let failRound = false;

  const askmRow = () => ({
    id: '40',
    attributes: {
      archived: askm.archived,
      vots: askm.vots.map((v: any) => ({ ...v, users_permissions_user: rel(String(v.users_permissions_user)) })),
      users_permissions_user: rel('7', { username: 'Noa' }),
      sp: rel('5', sp),
      project: rel('3', { restime: 'feh', user_1s: list(members.map((id) => ({ id }))) }),
      open_mashaabim: rel('9', open),
      nego_mashes: list([...askm.rounds].sort((a, b) => b.ordern - a.ordern).map((attributes) => ({ attributes })))
    }
  });
  const maapRow = () => ({
    id: '12',
    attributes: {
      name: open.name,
      quantityDelivered: maap.quantityDelivered,
      project: rel('3', { restime: 'feh', user_1s: list(members.map((id) => ({ id }))) }),
      vots: maap.vots.map((v: any) => ({ ...v, users_permissions_user: rel(String(v.users_permissions_user)) })),
      sp: rel('5', sp),
      open_mashaabim: rel('9', open)
    }
  });
  const answers: Record<string, (vars: any) => any> = {
    getResourceAskTerms: () => ({ openMashaabim: rel('9', open), sp: rel('5', sp) }),
    '128getProjectMembersAndRestime': () => ({ project: rel('3', { restime: 'feh', user_1s: list(members.map((id) => ({ id }))) }) }),
    '125createAskm': (vars) => {
      Object.assign(askm, { exists: true, vots: vars.vots ?? [], archived: vars.archived === true });
      return { createAskm: rel('40') };
    },
    negoCreateNegoMashRound: (vars) => {
      if (failRound) throw new Error('Strapi is away');
      askm.rounds.push({ ...vars });
      return {};
    },
    '131bArchiveAskm': () => ((askm.archived = true), {}),
    '133addVoteToAskm': (vars) => ((askm.vots = vars.vots), {}),
    '132archiveAskmWithVotes': (vars) => (Object.assign(askm, { archived: true, vots: vars.vots }), {}),
    getAskmForFinalize: () => ({ askm: { data: askmRow() } }),
    getAskmNegoRounds: () => ({ askm: { data: askmRow() } }),
    applyRoundToOpenMashaabim: (vars) => (Object.assign(open, vars.data), {}),
    '74addUserToProject': (vars) => ((members = vars.userIds.map(String)), {}),
    '151getMaapForVote': () => ({ maap: { data: maapRow() } }),
    '3projectJSONQue': () => ({ project: rel('3', { user_1s: list(members.map((id) => ({ id }))) }) }),
    deliveryRead: () => ({ maap: { data: maapRow() } }),
    mrUpdateCycleMaap: (vars) => (Object.assign(maap, vars.data), {}),
    mrCreateCycleTimegrama: () => ({ createTimegrama: rel('tg2') }),
    mrLinkMaapTimegrama: () => ({}),
    mrCreateRikmash: (vars) => (filed.push(vars.data.total), { createRikmash: rel('rk1') })
  };
  const strapi = {
    execute: async (qid: string, vars: any) => {
      if (answers[qid]) return { data: answers[qid](vars) };
      if (/create.*maap/i.test(qid)) {
        maap.exists = true;
        return { data: { createMaap: rel('12') } };
      }
      if (/maap/i.test(qid) && Array.isArray(vars?.vots)) maap.vots = vars.vots;
      return { data: {} };
    }
  };
  db.strapi = strapi;
  const fetch = async () => ({ ok: true, json: async () => ({ data: {} }) });
  const run = async (config: any, userId: string, params: any) =>
    (await config.graphqlOperation({ projectId: '3', ...params }, { userId, jwt: 'j', fetch }, { strapi, notifier: {} }) as any).data;
  const heart = (attributes: any) => ({ id: '1', attributes: { projects_1s: list([{ id: '3', attributes: { user_1s: list(members.map((id) => ({ id }))), ...attributes } }]) } });

  return {
    askm,
    maap,
    apply: (params: any = {}) => run(createMashaabimRequestConfig, '7', { openMashaabimId: '9', spId: '5', ...params }),
    counter: (by: string, newValues: any) =>
      run(counterOnAskmConfig, by, { askmId: '40', openMashaabimId: '9', ordern: askm.rounds.length ? Math.max(...askm.rounds.map((r: any) => r.ordern)) : 0, newValues, users: askm.vots }),
    accept: () => run(acceptCounterOnAskmConfig, '7', { askmId: '40', ordern: Math.max(...askm.rounds.map((r: any) => r.ordern)), users: askm.vots }),
    approve: (by: string) => run(finalizeAskmAcceptanceConfig, by, { askmId: '40', variant: 'partial', missionName: 'Projector' }),
    silence: () => Askm('40', 'tg1', fetch as any),
    /** What the members' card says will be recorded, before they approve. */
    card: () => extractAskedResources(heart({ askms: list([askmRow()]) }) as any)[0],
    /** The receipt: its card's number, everyone's yes to it, and what the books got. */
    receive: async () => {
      const shown = (extractWegets(heart({ maaps: list([maapRow()]) }) as any)[0] as any).standing;
      // Noa says it was brought, which is her yes; then the others.
      let last = await run(proposeDeliveryConfig, '7', { askId: '12', amount: measureOf(shown).full });
      for (const by of members.filter((id) => id !== '7')) last = await run(voteOnMaapConfig, by, { askId: '12', what: true });
      return { shown: resourceValue(shown), signed: last.terms.value, filed };
    },
    breakRounds: () => (failRound = true)
  };
}

const all = (n: number) => ({ shown: n, signed: n, filed: [n] });

describe('from the offer to the books', () => {
  let r: ReturnType<typeof rikma>;

  it('asked more than offered: nothing closes until the members approve that number', async () => {
    r = rikma({ offer: { easy: 60 }, mine: { myp: 100 } });
    await r.apply();
    expect(r.card()).toMatchObject({ standing: { price: 100 }, asked: 100, offered: 60 });
    expect(await r.approve('1')).toMatchObject({ materialized: false, pending: 'members' });
    expect(r.maap.exists).toBe(false);
    expect(await r.approve('2')).toMatchObject({ materialized: true });
    expect(await r.receive()).toEqual(all(100));
  });

  it('asked less than offered: closes on what was asked, not more', async () => {
    r = rikma({ offer: { easy: 60 }, mine: { myp: 40 } });
    await r.apply();
    expect(r.card()).toMatchObject({ standing: { price: 40 }, asked: 40, offered: 60 });
    await r.approve('1');
    await r.approve('2');
    expect(await r.receive()).toEqual(all(40));
  });

  it('the same number: no round, and it is what is recorded', async () => {
    r = rikma({ offer: { easy: 60, price: 45 }, mine: { myp: 60 } });
    await r.apply();
    expect(r.askm.rounds).toEqual([]);
    await r.approve('1');
    await r.approve('2');
    expect(await r.receive()).toEqual(all(60));
  });

  it('the giver chose the rikma’s number over their own', async () => {
    r = rikma({ offer: { easy: 60 }, mine: { myp: 100 } });
    await r.apply({ value: 60 });
    expect(r.askm.rounds).toEqual([]);
    await r.approve('1');
    await r.approve('2');
    expect(await r.receive()).toEqual(all(60));
  });

  it('a counter the giver accepted: that counter', async () => {
    r = rikma({ offer: { easy: 60 }, mine: { myp: 100 } });
    await r.apply();
    await r.counter('1', { easy: 75 });
    expect(r.card()).toMatchObject({ standing: { price: 75 }, asked: 100, offered: 75 });
    // The members alone cannot close it on the giver.
    expect(await r.approve('2')).toMatchObject({ materialized: false, pending: 'candidateConsent' });
    await r.accept();
    await r.approve('2');
    expect(await r.receive()).toEqual(all(75));
  });

  it('silence after one yes: the round that stood', async () => {
    r = rikma({ offer: { easy: 60 }, mine: { myp: 100 } });
    await r.apply();
    await r.silence();
    expect(r.maap.exists).toBe(false); // nobody of the rikma said yes yet
    await r.approve('1');
    await r.silence();
    expect(r.maap.exists).toBe(true);
    expect(await r.receive()).toEqual(all(100));
  });

  it('the rikma named no number: the giver’s, once the members approve it', async () => {
    r = rikma({ offer: {}, mine: { myp: 50 } });
    await r.apply();
    expect(r.card()).toMatchObject({ standing: { price: 50 }, asked: 50, offered: null });
    await r.approve('1');
    await r.approve('2');
    expect(await r.receive()).toEqual(all(50));
  });

  it('per unit: the price agreed times the units offered', async () => {
    r = rikma({ offer: { kindOf: 'perUnit', easy: 20, hm: 10 }, mine: { kindOf: 'perUnit', myp: 30, unit: 4 } });
    await r.apply();
    await r.approve('1');
    await r.approve('2');
    expect(await r.receive()).toEqual(all(120));
  });

  it('per month: the price agreed times the units and the months, on the card and in the books', async () => {
    r = rikma({ offer: { kindOf: 'monthly', easy: 500, hm: 5, sqadualed: '2026-01-01', sqadualedf: '2028-01-01' }, mine: { kindOf: 'monthly', myp: 500 } });
    await r.apply();
    await r.approve('1');
    await r.approve('2');
    expect(await r.receive()).toEqual(all(60_000));
  });

  it('an application whose number could not be written does not stand on another', async () => {
    r = rikma({ offer: { easy: 60 }, mine: { myp: 100 } });
    r.breakRounds();
    await expect(r.apply()).rejects.toThrow('Strapi is away');
    expect(r.askm.archived).toBe(true);
  });
});
