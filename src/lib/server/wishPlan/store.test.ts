import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  process.env.OAUTH_SECRET = 'test-secret-that-is-at-least-32-characters-long';
});

import { keysFrom } from './keys.js';
import { saveWishFromPlanConfig } from '../actions/configs/saveWishFromPlan.js';
import { updateRatsonDraftConfig } from '../actions/configs/updateRatsonDraft.js';
import { updateRatsonExtractionConfig } from '../actions/configs/updateRatsonExtraction.js';
import { answerPlan, closePlan, draftFromText, editPlan, keepPlan, myPlans, openPlan, planForWish, planOnWish, planToWish, releaseRow, savePlanToWish, sayOnPlan, startPlan, type PlanDeps, type PlanNews } from './store.js';

/** The four session queries, over a map, and one wish. */
function fakeStrapi() {
  const rows = new Map<string, any>();
  let componentId = 100;
  let seq = 0;
  const node = (id: string) => ({ id, attributes: rows.get(id) });
  const rel = (id: unknown) => ({ data: id ? { id: String(id) } : null });
  const store = (id: string, data: any) => {
    const next = { ...(rows.get(id) ?? {}), ...structuredClone(data), updatedAt: 'now' };
    if ('user' in data) next.user = rel(data.user);
    if ('ratson' in data) next.ratson = rel(data.ratson);
    rows.set(id, next);
  };
  return {
    rows,
    /** Runs once, just before the next version check: someone else writing meanwhile. */
    meanwhile: null as null | (() => void),
    wish: null as any,
    offers: [] as any[],
    async execute(qid: string, vars: any): Promise<any> {
      if (qid === '105queryRatsonWithProposals') {
        return structuredClone({ data: { ratson: { data: this.wish && { id: vars.id, attributes: this.wish } }, ratsonProposals: { data: this.offers } } });
      }
      if (qid === '100updateRatson') {
        const { id, ...data } = structuredClone(vars);
        for (const list of ['extracted_missions', 'extracted_resources']) data[list] = data[list]?.map((r: any) => ({ ...r, id: r.id ?? String(++componentId) })) ?? this.wish[list];
        this.wish = { ...this.wish, ...data };
        return { data: { updateRatson: { data: { id } } } };
      }
      if (qid === '363createAssistantSession') {
        const id = String(++seq);
        store(id, vars.data);
        return { data: { createAssistantSession: { data: node(id) } } };
      }
      if (qid === '365updateAssistantSession') {
        store(vars.id, vars.data);
        return { data: { updateAssistantSession: { data: node(vars.id) } } };
      }
      if (qid === '364getAssistantSession') {
        const found = rows.has(vars.id) ? structuredClone(node(vars.id)) : null;
        const hook = this.meanwhile;
        this.meanwhile = null;
        hook?.();
        return { data: { assistantSession: { data: found } } };
      }
      if (qid === '366findMyAssistantSessions') {
        return { data: { assistantSessions: { data: [...rows.keys()].map(node).filter((n) => n.attributes.user?.data?.id === vars.uid) } } };
      }
      throw new Error(`unexpected query ${qid}`);
    }
  };
}

const plan = {
  title: 'Class party',
  rows: [
    { kind: 'work', name: 'Coordination', low: 0, high: 400 },
    { kind: 'thing', name: 'Sound', note: 'For 60 people', low: 600, high: 1800 }
  ],
  questions: [{ ask: 'Until when is the hall open?' }]
};

let strapi: ReturnType<typeof fakeStrapi>;
let deps: PlanDeps;
let now: Date;
beforeEach(() => {
  strapi = fakeStrapi();
  now = new Date('2026-12-23T10:00:00Z');
  deps = { strapi, fetch, now: () => now };
});

const start = async (uid: string | null) => {
  const r = await startPlan(plan, { uid, via: 'agent', lang: 'he' }, deps);
  if (!('key' in r)) throw new Error(r.message);
  return { ...r, manage: keysFrom(r.manageUrl).manage };
};
const gapKey = async (key: string) => (await openPlan(key, {}, deps))!.view.questions[0].key;
const answer = async (key: string, text = 'Ten') => answerPlan(key, { gap: await gapKey(key), kind: 'answer', text, name: 'Noa' }, {}, deps);

describe('opening a plan', () => {
  it('in an account: one link, and only its owner may edit', async () => {
    const p = await start('7');
    expect(p.manageUrl).toBeNull();
    expect((await openPlan(p.key, { uid: '7' }, deps))?.role).toBe('owner');
    expect((await openPlan(p.key, { uid: '8' }, deps))?.role).toBe('guest');
    expect(await editPlan(p.key, { uid: '8' }, { ops: [{ op: 'summary', text: 'x' }], expectedVersion: 1 }, deps)).toEqual({ ok: false, reason: 'notOwner' });
  });

  it('without one: the manage key edits until the plan is kept, then no more', async () => {
    const p = await start(null);
    expect(p.manage).toHaveLength(43);
    expect((await openPlan(p.key, { manage: p.manage }, deps))?.role).toBe('owner');
    expect((await openPlan(p.key, { manage: 'x'.repeat(43) }, deps))?.role).toBe('guest');

    expect(await keepPlan(p.key, { uid: '9', manage: 'x'.repeat(43) }, deps)).toBeNull();
    expect((await keepPlan(p.key, { uid: '9', manage: p.manage }, deps))?.keepBy).toBeNull();
    expect((await openPlan(p.key, { manage: p.manage }, deps))?.role).toBe('guest');
    expect(await keepPlan(p.key, { uid: '10', manage: p.manage }, deps)).toBeNull();
    expect((await openPlan(p.key, { uid: '9' }, deps))?.role).toBe('owner');
  });

  it('one plan’s manage key does not open another', async () => {
    const a = await start(null);
    const b = await start(null);
    expect((await openPlan(b.key, { manage: a.manage }, deps))?.role).toBe('guest');
  });

  it('an unkept plan is gone after its date', async () => {
    const p = await start(null);
    now = new Date('2027-01-07T10:00:00Z');
    expect(await openPlan(p.key, { manage: p.manage }, deps)).toBeNull();
  });

  it('a forged, a rikma’s or a closed link opens nothing', async () => {
    const p = await start('7');
    expect(await openPlan(p.key.slice(0, -1) + (p.key.endsWith('A') ? 'B' : 'A'), {}, deps)).toBeNull();
    strapi.rows.get('1').kind = 'rikma';
    expect(await openPlan(p.key, {}, deps)).toBeNull();
    strapi.rows.get('1').kind = 'wish';
    expect(await closePlan(p.key, { uid: '8' }, deps)).toBe(false);
    expect(await closePlan(p.key, { uid: '7' }, deps)).toBe(true);
    expect(await openPlan(p.key, { uid: '7' }, deps)).toBeNull();
  });
});

describe('an answer through the link', () => {
  it('waits for the owner, who is named to be told', async () => {
    const p = await start('7');
    const r = await answer(p.key);
    expect(r).toMatchObject({ ok: true, ownerId: '7', offerer: 'Noa', gapName: 'Until when is the hall open?' });
    const mine = (await openPlan(p.key, { uid: '7' }, deps))!;
    expect(mine.view.missing.answers).toBe(1);
    const id = mine.view.questions[0].offers![0].id;
    const e = await editPlan(p.key, { uid: '7' }, { ops: [{ op: 'settle', id, to: 'in' }], expectedVersion: mine.version }, deps);
    expect('view' in e && e.view.missing.answers).toBe(0);
  });

  it('several at once are all kept', async () => {
    const p = await start('7');
    const gap = await gapKey(p.key);
    const send = (text: string) => answerPlan(p.key, { gap, kind: 'answer', text, name: 'N' }, {}, deps);
    const sent = await Promise.all(['a', 'b', 'c', 'd'].map(send));
    expect(sent.every((r) => r.ok)).toBe(true);
    expect(strapi.rows.get('1').state.plan.offers.map((o: any) => o.text)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('is applied again when the list was written from elsewhere meanwhile', async () => {
    const p = await start('7');
    const gap = await gapKey(p.key);
    strapi.meanwhile = () => {
      const row = strapi.rows.get('1');
      strapi.rows.set('1', { ...row, version: row.version + 1, state: { ...row.state, fields: { ...row.state.fields, title: 'Renamed' } } });
    };
    expect((await answerPlan(p.key, { gap, kind: 'answer', text: 'Ten', name: 'N' }, {}, deps)).ok).toBe(true);
    const v = (await openPlan(p.key, {}, deps))!.view;
    expect([v.title, v.questions[0].waiting]).toEqual(['Renamed', 1]);
  });

  it('an owner editing an older version is shown the newer one, and nothing is lost', async () => {
    const p = await start('7');
    const { version } = (await openPlan(p.key, { uid: '7' }, deps))!;
    await answer(p.key);
    const e = await editPlan(p.key, { uid: '7' }, { ops: [{ op: 'summary', text: 'mine' }], expectedVersion: version }, deps);
    expect(e).toMatchObject({ ok: true, conflict: true });
    expect('view' in e && e.view.questions[0].waiting).toBe(1);
  });
});

describe('from a plan to a wish', () => {
  it('sends the whole list, with what someone already does marked, as a draft, once', async () => {
    const p = await start('7');
    const view = (await openPlan(p.key, { uid: '7' }, deps))!;
    await editPlan(p.key, { uid: '7' }, { ops: [{ op: 'assign', key: view.view.rows[0].key, name: 'Me' }], expectedVersion: view.version }, deps);
    const create = vi.fn(async () => '55');
    expect(await planToWish(p.key, '8', create, deps)).toEqual({ ok: false, reason: 'notFound' });
    expect(await planToWish(p.key, '7', create, deps)).toEqual({ ok: true, path: '/concierge/new?draft=55' });
    expect(create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        status_ratson: 'draft',
        access_mode: 'personal',
        extracted_missions: [{ name: 'Coordination', importance: 'must' }],
        extracted_resources: [{ name: 'Sound', importance: 'must', notes: 'For 60 people' }],
        ai_meta: { plan: { session: p.key.split('.')[0], taken: ['m:0'], off: [] } },
        longDes: '• Until when is the hall open?'
      })
    );
    expect(await planToWish(p.key, '7', create, deps)).toEqual({ ok: true, path: '/concierge/55' });
    expect(create).toHaveBeenCalledTimes(1);
  });
});

describe('one list: the plan and its wish', () => {
  const ctx = { userId: '7', jwt: 'x', fetch, lang: 'he' } as any;
  const run = (config: { graphqlOperation: any }, params: any): Promise<any> => config.graphqlOperation({ ratsonId: '55', ...params }, ctx, { strapi } as any);
  const list = () => [strapi.wish.extracted_missions, strapi.wish.extracted_resources].map((l: any[]) => l.map((r) => r.name));
  const mark = () => strapi.wish.ai_meta.plan;
  const owner = { uid: '7' };

  /** A plan that became wish 55, with everything written through the real actions. */
  async function withWish(status = 'draft') {
    const p = await start('7');
    deps.saveWish = async (change) => !!(await run(saveWishFromPlanConfig, change));
    await planToWish(
      p.key,
      '7',
      async (params: any) => {
        strapi.wish = { ...params, status_ratson: status, users_permissions_users: { data: [{ id: '7' }] } };
        await strapi.execute('100updateRatson', { id: '55', extracted_missions: params.extracted_missions, extracted_resources: params.extracted_resources });
        return '55';
      },
      deps
    );
    const edit = async (ops: any[], by: { uid?: string | null } = owner) => {
      const { version } = (await openPlan(p.key, owner, deps))!;
      return editPlan(p.key, by, { ops, expectedVersion: version }, deps);
    };
    const key = async (name: string) => (await openPlan(p.key, owner, deps))!.view.rows.find((r) => r.name === name)!.key;
    return { ...p, edit, rowKey: key };
  }

  it('an edit in the plan is an edit of the wish', async () => {
    const p = await withWish();
    const sound = strapi.wish.extracted_resources[0].id;
    await p.edit([{ op: 'add', group: 'wishMissions', label: 'Clearing up' }, { op: 'rename', key: await p.rowKey('Sound'), label: 'Sound and light' }, { op: 'assign', key: await p.rowKey('Coordination'), name: 'Noa' }]);
    expect(list()).toEqual([['Coordination', 'Clearing up'], ['Sound and light']]);
    expect(mark()).toMatchObject({ taken: ['m:0'], off: [] });
    expect(JSON.stringify(strapi.wish)).not.toContain('Noa');
    // The same row, so a need already published for it still points at it.
    expect(strapi.wish.extracted_resources[0]).toMatchObject({ id: sound, notes: 'For 60 people' });
  });

  it('an edit of the wish is an edit of the plan, and the taken rows keep their hands', async () => {
    const p = await withWish('open');
    await p.edit([{ op: 'add', group: 'wishMissions', label: 'Clearing up' }, { op: 'assign', key: await p.rowKey('Coordination'), name: 'Noa' }]);
    await p.edit([{ op: 'assign', key: await p.rowKey('Clearing up'), name: 'Dan' }]);
    expect(mark().taken).toEqual(['m:0', 'm:1']);
    await run(updateRatsonExtractionConfig, { extracted_missions: [{ name: 'Clearing up', hoursEst: 2 }], extracted_resources: [{ name: 'Sound' }, { name: 'Tables' }] });
    expect(mark().taken).toEqual(['m:0']);
    const { view } = (await openPlan(p.key, owner, deps))!;
    expect(view.rows.map((r) => [r.name, r.takenBy, r.high])).toEqual([['Sound', null, 1800], ['Clearing up', 'Dan', null], ['Tables', null, null]]);
    expect(view.aside.map((a) => a.name)).toEqual(['Coordination']);
    expect(await planOnWish('55', strapi.wish.ai_meta, '7', deps)).toEqual({ path: `/plan/${p.key}`, names: { 'm:0': 'Dan' }, board: null });
    expect(await planOnWish('55', strapi.wish.ai_meta, '8', deps)).toBeNull();
  });

  it('the composer cannot write over the plan’s rows or its mark', async () => {
    const p = await withWish();
    await p.edit([{ op: 'assign', key: await p.rowKey('Coordination'), name: 'Noa' }]);
    await run(updateRatsonDraftConfig, { name: 'New title', ai_meta: { skills: ['x'] }, extracted_missions: [], extracted_resources: [{ name: 'What Lev read' }] });
    expect(strapi.wish).toMatchObject({ name: 'New title', ai_meta: { skills: ['x'], plan: { taken: ['m:0'] } } });
    expect(list()).toEqual([['Coordination'], ['Sound']]);
  });

  it('a draft with no plan keeps the details of a row the composer sends by name', async () => {
    strapi.wish = { status_ratson: 'draft', users_permissions_users: { data: [{ id: '7' }] }, extracted_missions: [{ id: '1', name: 'DJ', hoursEst: 3, notes: 'Hebrew songs' }], extracted_resources: [] };
    await run(updateRatsonDraftConfig, { extracted_missions: [{ name: 'DJ', importance: 'must' }, { name: 'Photos', importance: 'nice' }] });
    expect(strapi.wish.extracted_missions).toMatchObject([{ name: 'DJ', importance: 'must', hoursEst: 3, notes: 'Hebrew songs' }, { name: 'Photos', importance: 'nice' }]);
    await run(updateRatsonDraftConfig, { extracted_missions: [{ name: 'DJ', importance: 'must', hoursEst: null }] });
    expect(strapi.wish.extracted_missions[0].hoursEst).toBeUndefined();
  });

  it('a row is looked for again from the wish, by its owner alone, also after the link ended', async () => {
    const p = await withWish('open');
    await p.edit([{ op: 'assign', key: await p.rowKey('Coordination'), name: 'Noa' }]);
    expect(await releaseRow('55', 'm:0', '8', deps)).toBe(false);
    await closePlan(p.key, owner, deps);
    expect(await planOnWish('55', strapi.wish.ai_meta, '7', deps)).toEqual({ path: null, names: { 'm:0': 'Noa' }, board: null });
    expect(await releaseRow('55', 'm:0', '7', deps)).toBe(true);
    expect(mark().taken).toEqual([]);
  });

  it('saves nothing when the wish could not be saved, and leaves a closed wish as it was', async () => {
    const p = await withWish();
    const save = deps.saveWish;
    deps.saveWish = async () => false;
    expect(await p.edit([{ op: 'add', group: 'wishMissions', label: 'Clearing up' }])).toEqual({ ok: false, reason: 'failed' });
    expect((await openPlan(p.key, owner, deps))!.view.rows).toHaveLength(2);
    deps.saveWish = save;
    strapi.wish.status_ratson = 'fulfilled';
    expect(await p.edit([{ op: 'add', group: 'wishMissions', label: 'Clearing up' }])).toMatchObject({ applied: 1 });
    expect(list()[0]).toEqual(['Coordination']);
  });

  it('writes the wish only when its rows changed', async () => {
    const p = await withWish();
    const save = vi.fn(deps.saveWish!);
    deps.saveWish = save;
    const { view } = (await openPlan(p.key, owner, deps))!;
    await p.edit([{ op: 'summary', text: 'For the whole class' }, { op: 'answer', key: view.questions[0].key, text: 'Ten' }, { op: 'setSpec', key: await p.rowKey('Sound'), spec: { high: 900 } }]);
    expect(save).not.toHaveBeenCalled();
  });

  it('the assistant’s save goes the same way', async () => {
    const p = await withWish();
    const id = p.key.split('.')[0];
    const session = strapi.rows.get(id);
    session.state.items.push({ key: 'w9', group: 'wishMissions', label: 'Photos', status: 'kept', origin: 'agent' });
    expect(await savePlanToWish(id, session.version, '8', deps)).toBeNull();
    expect(await savePlanToWish(id, session.version, '7', deps)).toMatchObject({ applied: true });
    expect(list()[0]).toEqual(['Coordination', 'Photos']);
  });
});

describe('planning a wish together, from the concierge', () => {
  const owner = { uid: '7' };
  const row = (id: string, name: string, more = {}) => ({ id, name, importance: 'must', ...more });
  const read = () => ({ attrs: strapi.wish, proposals: [] });
  const marks = () => strapi.wish.ai_meta?.plan;
  const keyOf = async () => (await planOnWish('55', strapi.wish.ai_meta, '7', deps))!.path!.split('/').pop()!;
  beforeEach(() => {
    strapi.wish = {
      name: 'Class party',
      longDes: '<p>A party for <b>forty</b> children</p><p>With music &amp; food</p>',
      status_ratson: 'draft',
      finnishDate: '2027-07-02',
      location_hint: '5 Rose St, Haifa',
      users_permissions_users: { data: [{ id: '7' }] },
      ai_meta: { skills: ['x'] },
      extracted_missions: [row('1', 'Coordination', { hoursEst: 4, notes: 'Two evenings' })],
      extracted_resources: [row('2', 'Sound')]
    };
    deps.saveWish = async (change) => !!(await (saveWishFromPlanConfig.graphqlOperation as any)(change, { userId: '7', jwt: 'x', fetch, lang: 'he' }, { strapi }));
  });

  it('opens over the list the wish has, and changes none of it', async () => {
    const before = structuredClone(strapi.wish);
    expect(await planForWish('55', '7', { questions: ['How many tables?', 5, ''] }, deps)).toBe('/concierge/55#plan');
    expect(strapi.wish).toMatchObject({ ...before, ai_meta: { skills: ['x'], plan: { session: '1', taken: [], off: [] } } });
    const { view } = (await openPlan(await keyOf(), {}, deps))!;
    expect(view).toMatchObject({ title: 'Class party', summary: 'A party for forty children\nWith music & food', goBy: '2027-07-02' });
    expect(view.rows.map((r) => r.name)).toEqual(['Coordination', 'Sound']);
    expect(view.questions.map((q) => q.name)).toEqual(['How many tables?']);
    // The link goes to many people: the town, never the house.
    expect(view.place).toBe('Haifa');
    expect(JSON.stringify(view)).not.toContain('Rose');
  });

  it('is the same plan when pressed again, with a new link once the old one ended', async () => {
    await planForWish('55', '7', {}, deps);
    const first = await keyOf();
    expect(await planForWish('55', '7', {}, deps)).toBe('/concierge/55#plan');
    expect(await keyOf()).toBe(first);
    await closePlan(first, owner, deps);
    expect((await planOnWish('55', strapi.wish.ai_meta, '7', deps, read()))?.board).toBeNull();
    now = new Date('2026-12-24T10:00:00Z');
    expect(await planForWish('55', '7', {}, deps)).toBe('/concierge/55#plan');
    expect(strapi.rows.size).toBe(1);
    expect(await openPlan(first, {}, deps)).toBeNull();
    expect(await openPlan(await keyOf(), {}, deps)).not.toBeNull();
  });

  it('two presses at once open one plan', async () => {
    await Promise.all([planForWish('55', '7', {}, deps), planForWish('55', '7', {}, deps)]);
    expect(strapi.rows.size).toBe(1);
  });

  it('is for the owner of a wish that is still open', async () => {
    expect(await planForWish('55', '8', {}, deps)).toBeNull();
    strapi.wish.status_ratson = 'fulfilled';
    expect(await planForWish('55', '7', {}, deps)).toBeNull();
    expect(strapi.rows.size).toBe(0);
  });

  it('leaves no open plan behind when the wish could not be marked', async () => {
    deps.saveWish = async () => false;
    expect(await planForWish('55', '7', {}, deps)).toBeNull();
    expect([...strapi.rows.values()].map((r) => r.status)).toEqual(['closed']);
  });

  it('a wish with no list yet is read once, and the wish gets what was read', async () => {
    Object.assign(strapi.wish, { extracted_missions: [], extracted_resources: [] });
    const lev = vi.fn(async () => ({ title: 'x', rows: [{ kind: 'work' as const, name: 'Clearing up', must: true }], questions: [{ ask: 'Where will it be?' }] }));
    await planForWish('55', '7', { read: lev }, deps);
    expect(lev).toHaveBeenCalledExactlyOnceWith('A party for forty children\nWith music & food');
    expect(strapi.wish.extracted_missions.map((r: any) => r.name)).toEqual(['Clearing up']);
    expect((await openPlan(await keyOf(), {}, deps))!.view.questions.map((q) => q.name)).toEqual(['Where will it be?']);
  });

  it('sends its owner from the link to the wish’s page, while there is one to work on', async () => {
    await planForWish('55', '7', {}, deps);
    const key = await keyOf();
    expect((await planOnWish('55', strapi.wish.ai_meta, '7', deps, read()))?.board).toMatchObject({ key, role: 'owner' });
    expect((await openPlan(key, owner, deps))?.home).toBe('/concierge/55');
    expect((await openPlan(key, { uid: '8' }, deps))?.home).toBeUndefined();
    strapi.wish.status_ratson = 'fulfilled';
    expect((await openPlan(key, owner, deps))?.home).toBeUndefined();
    expect((await planOnWish('55', strapi.wish.ai_meta, '7', deps, read()))?.board).toBeNull();
    strapi.wish = null;
    expect((await openPlan(key, owner, deps))?.home).toBeUndefined();
  });

  it('what is added in the plan reaches the wish', async () => {
    await planForWish('55', '7', {}, deps);
    const key = await keyOf();
    const { version, view } = (await openPlan(key, owner, deps))!;
    await editPlan(key, owner, { ops: [{ op: 'add', group: 'wishMissions', label: 'Clearing up' }, { op: 'assign', key: view.rows[0].key, name: 'Noa' }], expectedVersion: version }, deps);
    expect(strapi.wish.extracted_missions).toMatchObject([{ id: '1', name: 'Coordination', hoursEst: 4 }, { name: 'Clearing up' }]);
    expect(marks().taken).toEqual(['m:0']);
  });
});

describe('the site’s own ways in', () => {
  it('lists an account’s plans with what each is missing', async () => {
    const p = await start('7');
    await start('8');
    expect(await myPlans('7', deps)).toEqual([expect.objectContaining({ path: `/plan/${p.key}`, title: 'Class party', missing: { answers: 1, hands: 2, choice: false } })]);
  });

  it('keeps the person’s words when the breakdown fails', async () => {
    const text = 'A party for the class at the end of the year';
    const failed = await draftFromText(text, async () => Promise.reject(new Error('quota')));
    expect(failed).toMatchObject({ title: text, summary: text, rows: [], questions: [] });
    const ok = await draftFromText(text, async () => ({
      titleSuggestion: 'Class party',
      missions: [{ name: 'Coordination', imp: 'must' }],
      resources: [{ name: 'x' }],
      hints: [{ kind: 'question', text: 'How many children?' }, { kind: 'suggestion', text: 'Add music' }],
      details: { dateTo: '2027-07-02' }
    }));
    expect(ok).toMatchObject({ title: 'Class party', goBy: '2027-07-02', rows: [{ kind: 'work', must: true }], questions: [{ ask: 'How many children?' }] });
  });
});

describe('developing it together (C4)', () => {
  const edit = async (key: string, viewer: any, ops: unknown[]) => {
    const p = (await openPlan(key, viewer, deps))!;
    return editPlan(key, viewer, { ops, expectedVersion: p.version }, deps);
  };
  const invite = async (key: string, name = 'Dan') => {
    const r: any = await edit(key, { uid: '7' }, [{ op: 'invite', name }]);
    return keysFrom(r.editors.at(-1).link).edit!;
  };

  it('someone the owner chose edits the rows by their own link, until taken off the list', async () => {
    const p = await start('7');
    const dan = await invite(p.key);
    expect(dan).toHaveLength(52);
    const mine = (await openPlan(p.key, { edit: dan }, deps))!;
    expect(mine).toMatchObject({ role: 'editor', editor: { name: 'Dan', paused: false }, wishPath: null });
    expect(mine.editors).toBeUndefined();

    const row = mine.view.rows[0].key;
    expect(await edit(p.key, { edit: dan }, [{ op: 'rename', key: row, label: 'Coordinating' }])).toMatchObject({ ok: true, role: 'editor', applied: 1 });
    expect(await edit(p.key, { edit: dan }, [{ op: 'invite', name: 'More' }])).toMatchObject({ applied: 0, rejected: [{ reason: 'notAllowed' }] });
    expect(await closePlan(p.key, { edit: dan }, deps)).toBe(false);

    const list = (await openPlan(p.key, { uid: '7' }, deps))!.editors!;
    await edit(p.key, { uid: '7' }, [{ op: 'uninvite', id: list[0].id }]);
    expect((await openPlan(p.key, { edit: dan }, deps))?.role).toBe('guest');
    expect(await edit(p.key, { edit: dan }, [{ op: 'drop', key: row }])).toEqual({ ok: false, reason: 'notOwner' });
  });

  it('one plan’s editor key does not open another', async () => {
    const a = await start('7');
    const b = await start('7');
    expect((await openPlan(b.key, { edit: await invite(a.key) }, deps))?.role).toBe('guest');
  });

  it('an editor edits the draft of a wish, and only proposes once it is published', async () => {
    const p = await start('7');
    const dan = await invite(p.key);
    strapi.rows.get('1').ratson = { data: { id: '5' } };
    strapi.wish = { status_ratson: 'draft', extracted_missions: [{ name: 'Coordination' }], extracted_resources: [{ name: 'Sound' }], ai_meta: { plan: { session: '1', taken: [], off: [] } } };
    deps.saveWish = vi.fn(async () => true);
    const row = (await openPlan(p.key, { edit: dan }, deps))!.view.rows[0].key;
    expect(await edit(p.key, { edit: dan }, [{ op: 'rename', key: row, label: 'Coordinating' }])).toMatchObject({ applied: 1 });
    // To the wish as its owner's, whoever edited.
    expect(deps.saveWish).toHaveBeenCalledWith(expect.objectContaining({ ratsonId: '5' }), '7');

    strapi.wish.status_ratson = 'open';
    expect(await openPlan(p.key, { edit: dan }, deps)).toMatchObject({ role: 'guest', editor: { name: 'Dan', paused: true } });
    expect(await edit(p.key, { edit: dan }, [{ op: 'rename', key: row, label: 'Again' }])).toEqual({ ok: false, reason: 'notOwner' });
  });

  it('a message is on the page at once, and the owner is told', async () => {
    const p = await start('7');
    const news: PlanNews[] = [];
    deps.tell = (n) => void news.push(n);
    const gap = await gapKey(p.key);
    const r: any = await sayOnPlan(p.key, { gap, name: 'Noa', text: 'I can call them' }, {}, deps);
    expect(r.plan).toMatchObject({ role: 'guest' });
    expect((await openPlan(p.key, {}, deps))!.view.questions[0].talk).toMatchObject([{ name: 'Noa', text: 'I can call them', by: null }]);
    expect(news).toEqual([{ kind: 'said', uids: ['7'], path: `/plan/${p.key}?gap=${gap}`, who: 'Noa', what: 'Until when is the hall open?' }]);

    // The owner answers: nobody with an account is there to tell.
    await sayOnPlan(p.key, { gap, name: 'Me', text: 'Please do' }, { uid: '7' }, deps);
    expect(news).toHaveLength(1);
    expect((await openPlan(p.key, {}, deps))!.view.questions[0].talk[1].by).toBe('owner');
  });

  it('whoever helped hears once that the range got tighter', async () => {
    const p = await start('7');
    const news: PlanNews[] = [];
    deps.tell = (n) => void news.push(n);
    const gap = await gapKey(p.key);
    await answerPlan(p.key, { gap, kind: 'answer', text: 'Ten', name: 'Noa' }, { uid: '8' }, deps);
    const v = (await openPlan(p.key, { uid: '7' }, deps))!.view;
    await edit(p.key, { uid: '7' }, [{ op: 'settle', id: v.questions[0].offers![0].id, to: 'in' }]);
    expect(news).toEqual([]);
    const sound = v.rows.find((r) => r.name === 'Sound')!.key;
    await edit(p.key, { uid: '7' }, [{ op: 'setSpec', key: sound, spec: { low: 700, high: 900 } }]);
    expect(news).toEqual([{ kind: 'moved', uids: ['8'], path: `/plan/${p.key}`, title: 'Class party', currency: 'ILS', from: { low: 600, high: 2200 }, now: { low: 700, high: 1300 } }]);
    await edit(p.key, { uid: '7' }, [{ op: 'setSpec', key: sound, spec: { low: 800, high: 800 } }]);
    expect(news).toHaveLength(1);
  });
});
