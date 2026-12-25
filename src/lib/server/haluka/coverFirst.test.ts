/**
 * The server computes a split again before writing it, and writes what it
 * covered (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md §4) — in the proposal, in
 * its edit, and in the scheduled run.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({}) as Record<string, string | undefined>);
vi.mock('$env/dynamic/private', () => ({ env }));

import { createTosplitConfig } from '$lib/server/actions/configs/createTosplit';
import { updateTosplitProposalConfig } from '$lib/server/actions/configs/updateTosplitProposal';
import { getSplitCoverConfig } from '$lib/server/actions/configs/getSplitCover';
import { runPlannedSplit } from './splitSchedule';

const by = (id: string | null) => ({ data: id == null ? null : { id } });

/** Dana brought 9,000 and avi 10,000; 8,000 and 7,000 of it were covered: the plan's third split. */
function rikma(over: { hours?: any[]; opening?: unknown; splits?: any[]; sales?: any[]; legs?: any[]; standing?: any; plan?: any; coverRead?: any } = {}) {
  const calls: Array<{ qid: string; vars: any; jwt?: string }> = [];
  let next = 500;
  const books = {
    restime: 'feh',
    splitRule: { freq: 'monthly', day: 1 },
    user_1s: { data: [{ id: '1', attributes: { username: 'dana' } }, { id: '2', attributes: { username: 'avi' } }] },
    finnished_missions: { data: [{ attributes: { total: 9000, users_permissions_user: by('1') } }, { attributes: { total: 10000, users_permissions_user: by('2') } }] },
    rikmashes: { data: [] },
    stipend_payments: { data: [] },
    sales: { data: over.sales ?? [{ id: '11', attributes: { in: 12000, users_permissions_user: by('1') } }] }
  };
  const splits = over.splits ?? [
    { id: '30', attributes: { planState: null, cover: { 'user:1': { cover: 8000, surplus: 0 }, 'user:2': { cover: 7000, surplus: 50 } } } }
  ];
  const execute = async (qid: string, vars: any, jwt?: string) => {
    calls.push({ qid, vars, jwt });
    switch (qid) {
      case 'splitRunFinancials':
        return { data: { project: { data: { id: '7', attributes: books } } } };
      case 'splitCoverRead':
        if (over.coverRead instanceof Error) throw over.coverRead;
        return over.coverRead ?? { data: { project: { data: { id: '7', attributes: { coverOpening: over.opening ?? null, tosplits: { data: splits } } } } } };
      case 'splitHoursWaiting':
        return { data: { finiapruvals: { data: over.hours ?? [] } } };
      case 'splitLegsRead':
        return { data: { halukas: { data: over.legs ?? [{ id: '100', attributes: { amount: 7210.53, usersend: by('1'), userrecive: by('2'), recive_project: by(null) } }] } } };
      case 'saleClaimProjectInfo':
        return { data: { project: { data: { attributes: { restime: 'feh', user_1s: { data: [{ id: '1' }, { id: '2' }] } } } } } };
      case 'getTosplitForUpdate':
        return { data: { tosplit: { data: over.standing } } };
      case 'splitPlanRead':
        return { data: { tosplit: { data: over.plan } } };
      case 'splitWaitingOfProject':
        return { data: { tosplits: { data: [] } } };
      case '69createHaluka':
        return { data: { createHaluka: { data: { id: String(next++) } } } };
      case '70.5createTosplit':
        return { data: { createTosplit: { data: { id: '31' } } } };
      case '79approveTosplit':
        return { data: { updateTosplit: { data: { id: vars.tosplitId, attributes: { sales: { data: [] } } } } } };
      default:
        return { data: {} };
    }
  };
  const of = (qid: string) => calls.filter((c) => c.qid === qid);
  const wrote = () => calls.filter((c) => !/^(split(Run|Cover|Legs|Plan|Hours)|saleClaim|getTosplit)/.test(c.qid) || c.qid === 'splitPlanUpdate').map((c) => c.qid);
  return { strapi: { execute }, calls, of, wrote };
}

/** A split from before the rule: who got what of 15,000 that dana held. */
const old = ({ id = '30', due = [['1', 8000], ['2', 7000]] }: { id?: string; due?: [string, number][] } = {}) => ({
  id,
  attributes: {
    planState: null,
    finished: true,
    cover: null,
    hervachti: due.map(([uid, amount]) => ({ amount, users_permissions_user: by(uid) })),
    halukas: { data: due.filter(([uid]) => uid !== '1').map(([uid, amount]) => ({ attributes: { amount, userrecive: by(uid), recive_project: by(null) } })) }
  }
});
const soldThen = { id: '10', attributes: { in: 15000, splited: true, tosplits: { data: [{ id: '30' }] }, users_permissions_user: by('1') } };
const sold = { id: '11', attributes: { in: 12000, users_permissions_user: by('1') } };

const COVER = { 'user:1': { cover: 1000, surplus: 3789.47 }, 'user:2': { cover: 3000, surplus: 4210.53 } };
const hervachti = (dana = 4789.47, avi = 7210.53) => [
  { users_permissions_user: 1, amount: dana, mekabel: false, noten: true, nirsham: false },
  { users_permissions_user: 2, amount: avi, mekabel: true, noten: false, nirsham: false }
];

beforeEach(() => {
  env.COVER_FIRST = undefined;
});

describe('createTosplit', () => {
  const propose = (r: ReturnType<typeof rikma>, data: Record<string, unknown> = {}) =>
    (createTosplitConfig.graphqlOperation as any)(
      { data: { publishedAt: 'x', project: '7', vots: [{ what: true, users_permissions_user: '1' }], halukas: ['100'], hervachti: hervachti(), sales: [11], ...data } },
      { userId: '1', jwt: 'j', fetch: vi.fn() },
      { strapi: r.strapi }
    );

  it('writes what the split covered, computed here and read as the service', async () => {
    const r = rikma();
    await propose(r, { cover: { 'user:1': { cover: 999999, surplus: 0 } } });
    expect(r.of('70.5createTosplit')[0].vars.data.cover).toEqual(COVER);
    for (const qid of ['splitCoverRead', 'splitRunFinancials', 'splitLegsRead']) expect(r.of(qid)[0].jwt).toBeUndefined();
  });

  it.each([
    ['amounts of the old rule', { hervachti: hervachti(5684.21, 6315.79) }, 'amounts'],
    ['the same person on two lines', { hervachti: [...hervachti(), hervachti()[0]] }, 'amounts'],
    ['a sale that is not in the books', { sales: [11, 12] }, 'sales']
  ])('refuses %s, and writes nothing', async (_, data, what) => {
    const r = rikma();
    await expect(propose(r, data)).rejects.toMatchObject({ code: 'SPLIT_CHANGED', details: { what } });
    expect(r.wrote()).toEqual([]);
  });

  it('refuses transfers that do not bring each one their amount', async () => {
    const r = rikma({ legs: [{ id: '100', attributes: { amount: 6000, usersend: by('1'), userrecive: by('2'), recive_project: by(null) } }] });
    await expect(propose(r)).rejects.toMatchObject({ code: 'SPLIT_CHANGED', details: { what: 'transfers' } });
    expect(r.wrote()).toEqual([]);
  });

  it('refuses a sale another split already took', async () => {
    const r = rikma({ sales: [{ id: '11', attributes: { in: 12000, pending: true, tosplits: { data: [{ id: '30' }] }, users_permissions_user: by('1') } }] });
    await expect(propose(r)).rejects.toMatchObject({ code: 'SPLIT_CHANGED', details: { what: 'sales' } });
  });

  it('never takes "could not read" for "nothing was covered"', async () => {
    const r = rikma({ coverRead: { data: { project: { data: null } } } });
    await expect(propose(r)).rejects.toThrow(/was not read/);
    expect(r.wrote()).toEqual([]);
  });

  it('a rikma that divided before the rule opens where its old splits left it, and that is written with its first split', async () => {
    const r = rikma({ splits: [old()], sales: [soldThen, sold] });
    await propose(r);
    expect(r.of('splitOpeningWrite')[0].vars).toEqual({ id: '7', opening: { splits: ['30'], covered: { 'user:1': 8000, 'user:2': 7000 } } });
    expect(r.of('70.5createTosplit')[0].vars.data.cover).toEqual(COVER);
  });

  it('is not written again, nor with a split that was refused', async () => {
    const opening = { splits: ['30'], covered: { 'user:1': 8000, 'user:2': 7000 } };
    const again = rikma({ splits: [old()], opening });
    await propose(again);
    expect(again.of('splitOpeningWrite')).toEqual([]);
    expect(again.of('70.5createTosplit')[0].vars.data.cover).toEqual(COVER);

    const refused = rikma({ splits: [old()], sales: [soldThen, sold] });
    await expect(propose(refused, { hervachti: hervachti(5684.21, 6315.79) })).rejects.toMatchObject({ code: 'SPLIT_CHANGED' });
    expect(refused.wrote()).toEqual([]);
  });

  it('a split made while the rule was off joins the opening point', async () => {
    const opening = { splits: ['29'], covered: { 'user:1': 8000 } };
    const r = rikma({ splits: [old({ id: '29', due: [['1', 8000]] }), old({ due: [['2', 7000]] })], opening, sales: [soldThen, sold] });
    await propose(r);
    expect(r.of('splitOpeningWrite')[0].vars.opening).toEqual({ splits: ['29', '30'], covered: { 'user:1': 8000, 'user:2': 7000 } });
  });

  it('a 1.0b without the new fields: divides by the shares alone, and writes none of them', async () => {
    const refusal = Object.assign(new Error('HTTP 400: Bad Request'), {
      errors: [{ message: 'HTTP 400: Bad Request', extensions: { responseBody: { errors: [{ message: 'Cannot query field "coverOpening" on type "Project".' }] } } }]
    });
    const r = rikma({ coverRead: refusal });
    await propose(r, { hervachti: hervachti(5684.21, 6315.79) });
    expect(r.of('70.5createTosplit')[0].vars.data).not.toHaveProperty('cover');
    await expect(propose(rikma({ coverRead: new Error('fetch failed') }))).rejects.toThrow('fetch failed');
  });

  // Money divided twice: counted by the split and left out of its sales, or in two splits.
  // The rule does not matter here, so neither does the switch.
  it.each([
    ['money its holder has not agreed to', { sales: [{ id: '11', attributes: { in: 12000, holderStatus: 'open', users_permissions_user: by('1') } }] }, {}, 'sales'],
    ['a sale already divided', { sales: [{ id: '11', attributes: { in: 12000, splited: true, users_permissions_user: by('1') } }] }, {}, 'sales'],
    ['a sale of another open split', { sales: [{ id: '11', attributes: { in: 12000, pending: true, tosplits: { data: [{ id: '30' }] }, users_permissions_user: by('1') } }] }, {}, 'sales'],
    ['more money than its sales brought in', { sales: [{ id: '11', attributes: { in: 11000, users_permissions_user: by('1') } }] }, {}, 'amounts'],
    ['a split with no sales at all', {}, { sales: undefined }, 'amounts']
  ])('off too, it refuses %s', async (_, over, data, what) => {
    env.COVER_FIRST = 'off';
    const r = rikma(over as any);
    await expect(propose(r, data)).rejects.toMatchObject({ code: 'SPLIT_CHANGED', details: { what } });
    expect(r.wrote()).toEqual([]);
  });

  it('off: no new field is read or written, and what a client sends as cover is dropped', async () => {
    env.COVER_FIRST = 'off';
    const r = rikma();
    await propose(r, { hervachti: hervachti(1, 2), cover: COVER });
    expect(r.of('splitCoverRead')).toHaveLength(0);
    expect(r.of('70.5createTosplit')[0].vars.data).not.toHaveProperty('cover');
  });
});

describe('updateTosplitProposal', () => {
  const standing = {
    id: '30',
    attributes: {
      finished: false,
      project: by('7'),
      sales: { data: [{ id: '11' }] },
      halukas: { data: [{ id: '100', attributes: { amount: 5000, confirmed: false, usersend: by('1'), userrecive: by('2') } }] },
      siteShareHalukas: { data: [] }
    }
  };
  const sales = [{ id: '11', attributes: { in: 12000, pending: true, tosplits: { data: [{ id: '30' }] }, users_permissions_user: by('1') } }];
  const edit = (r: ReturnType<typeof rikma>, amounts = hervachti()) =>
    (updateTosplitProposalConfig.graphqlOperation as any)(
      { tosplitId: '30', projectId: '7', transfers: [{ from: '1', to: '2', amount: amounts[1].amount }], hervachti: amounts, newSaleIds: [] },
      { userId: '1', jwt: 'j', fetch: vi.fn() },
      { strapi: r.strapi }
    );
  const splits = (own: unknown) => [
    { id: '29', attributes: { planState: null, cover: { 'user:1': { cover: 8000, surplus: 0 }, 'user:2': { cover: 7000, surplus: 0 } } } },
    { id: '30', attributes: { planState: null, cover: own } }
  ];

  it('covers again from what the other splits covered, not from its own', async () => {
    const r = rikma({ standing, sales, splits: splits({ 'user:1': { cover: 1000, surplus: 1 }, 'user:2': { cover: 3000, surplus: 1 } }) });
    await edit(r);
    expect(r.of('68updateTosplit')[0].vars.data.cover).toEqual(COVER);
  });

  it('refuses stale numbers before touching a transfer', async () => {
    const r = rikma({ standing, sales, splits: splits({ 'user:1': { cover: 1000, surplus: 1 } }) });
    await expect(edit(r, hervachti(5684.21, 6315.79))).rejects.toMatchObject({ code: 'SPLIT_CHANGED' });
    expect(r.wrote()).toEqual([]);
  });

  it('a proposal opened by the old rule closes by it', async () => {
    const r = rikma({ standing, sales, opening: { splits: ['30'], covered: { 'user:1': 5 } }, splits: splits(null) });
    await edit(r, hervachti(5684.21, 6315.79));
    expect(r.of('68updateTosplit')[0].vars.data).not.toHaveProperty('cover');
    // The opening point spoke for its old amounts.
    expect(r.of('splitOpeningWrite').map((c) => c.vars)).toEqual([{ id: '7', opening: null }]);
  });
});

describe('getSplitCover', () => {
  const read = async (r: ReturnType<typeof rikma>, params: Record<string, unknown> = {}) =>
    (await (getSplitCoverConfig.graphqlOperation as any)({ projectId: '7', ...params }, { userId: '1', jwt: 'j', fetch: vi.fn() }, { strapi: r.strapi })).data;
  const hours = [
    { attributes: { noofhours: 10, perhour: 100, users_permissions_user: by('2') } },
    { attributes: { noofhours: 2, perhour: null, users_permissions_user: by('2'), mesimabetahalich: { data: { attributes: { perhour: 50 } } } } },
    { attributes: { noofhours: 0, perhour: 80, users_permissions_user: by('1') } }
  ];

  it('says what was covered before, and whose hours a split made now would leave out', async () => {
    expect(await read(rikma({ hours }))).toEqual({
      covered: { 'user:1': 8000, 'user:2': 7000 },
      cover: null,
      waiting: [{ uid: '2', amount: 1100 }]
    });
  });

  it('for a standing proposal: what the others covered, and what it wrote itself', async () => {
    const r = rikma({
      hours,
      splits: [
        { id: '29', attributes: { planState: null, cover: { 'user:1': { cover: 8000, surplus: 0 } } } },
        { id: '30', attributes: { planState: null, cover: COVER } }
      ]
    });
    expect(await read(r, { tosplitId: '30' })).toEqual({ covered: { 'user:1': 8000 }, cover: COVER, waiting: [] });
  });

  it('a proposal of the old rule: divide by the shares alone', async () => {
    expect(await read(rikma({ splits: [old()] }), { tosplitId: '30' })).toEqual({ covered: null, cover: null, waiting: [] });
  });

  it('after old splits: says where the rikma opens, and leaves the writing to its first split', async () => {
    const r = rikma({ splits: [old()], sales: [soldThen, sold] });
    expect((await read(r)).covered).toEqual({ 'user:1': 8000, 'user:2': 7000 });
    expect(r.wrote()).toEqual([]);
  });

  it('off: answers without reading a thing', async () => {
    env.COVER_FIRST = 'off';
    const r = rikma({ hours });
    expect(await read(r)).toEqual({ covered: null, cover: null, waiting: [] });
    expect(r.calls).toEqual([]);
  });
});

describe('the scheduled run', () => {
  const NOW = new Date('2026-12-01T06:00:30.000Z');
  const plan = {
    id: '40',
    attributes: { finished: false, trigger: 'scheduled', closesAt: '2026-12-01T06:00:00.000Z', planState: 'waiting', project: by('7'), vots: [], halukas: { data: [] }, sales: { data: [] }, timegrama: by('900') }
  };

  it('divides by the rule and writes the same record a proposal does', async () => {
    const r = rikma({ plan });
    const run = (qid: string, vars: any) => r.strapi.execute(qid, vars);
    expect((await runPlannedSplit(run, r.strapi, '40', NOW)).outcome).toBe('ran');
    const written = r.of('splitPlanUpdate')[0].vars.data;
    expect(written.cover).toEqual(COVER);
    expect(written.hervachti.map((h: any) => h.amount)).toEqual([4789.47, 7210.53]);
    expect(r.of('69createHaluka')[0].vars.data).toMatchObject({ usersend: '1', userrecive: '2', amount: 7210.53 });
  });

  it('writes the opening point of a rikma that divided before the rule', async () => {
    const r = rikma({ plan, splits: [old(), { id: '40', attributes: { planState: 'waiting', cover: null } }], sales: [soldThen, sold] });
    await runPlannedSplit((qid: string, vars: any) => r.strapi.execute(qid, vars), r.strapi, '40', NOW);
    expect(r.of('splitOpeningWrite')[0].vars.opening.covered).toEqual({ 'user:1': 8000, 'user:2': 7000 });
    expect(r.of('splitPlanUpdate')[0].vars.data.cover).toEqual(COVER);
  });

  it('what was covered could not be read: nothing is written, and the clock tries again', async () => {
    const r = rikma({ plan, coverRead: { data: { project: { data: null } } } });
    const run = (qid: string, vars: any) => r.strapi.execute(qid, vars);
    await expect(runPlannedSplit(run, r.strapi, '40', NOW)).rejects.toThrow(/was not read/);
    expect(r.wrote()).toEqual([]);
  });

  it('off: it divides as it always did', async () => {
    env.COVER_FIRST = 'off';
    const r = rikma({ plan });
    const run = (qid: string, vars: any) => r.strapi.execute(qid, vars);
    await runPlannedSplit(run, r.strapi, '40', NOW);
    const written = r.of('splitPlanUpdate')[0].vars.data;
    expect(written).not.toHaveProperty('cover');
    expect(written.hervachti.map((h: any) => h.amount)).toEqual([5684.21, 6315.79]);
  });
});
