import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const env: Record<string, string> = {};
vi.mock('$env/dynamic/private', () => ({ env }));
const execute = vi.fn();
const team: string[] = [];
const sent: any[] = [];
vi.mock('$lib/server/actions/index.js', () => ({ strapiClient: { execute: (...a: any[]) => execute(...a) } }));
vi.mock('./telegram.js', () => ({ tellTeam: async (t: string) => void team.push(t) }));
vi.mock('$lib/server/notifications/EmailService.js', () => ({ EmailService: class { async sendBulk(list: any, note: any) { sent.push(['mail', list.map((u: any) => u.id), note]); } } }));
vi.mock('$lib/server/notifications/PushService.js', () => ({ PushService: class { async sendBulk() {} } }));
vi.mock('$lib/server/notifications/SocketIOServer.js', () => ({ SocketIOServer: class { async broadcastToUsers(list: any) { sent.push(['screen', list.map((u: any) => u.id)]); } } }));

import { acting } from '$lib/server/dataLayer/actor';
const { forgetPublished, scanOne, scanSoon, withPublishScan, writtenBy } = await import('./published');
const { act, openedByScan, waitsForPerson } = await import('./content');
const { readPublished } = await import('./items');
const { forgetLooks } = await import('./review');

// Loaded here once, so that nothing is waiting for a file while the clock is not real.
await Promise.all([import('$lib/server/actions/index.js'), import('./tell.js'), import('./telegram.js')]);
await Promise.all([import('$lib/server/notifications/EmailService.js'), import('$lib/server/notifications/PushService.js'), import('$lib/server/notifications/SocketIOServer.js')]);

const URL_ = 'https://strapi.test/graphql';
const body = (query: string, variables: object = {}) => JSON.stringify({ query, variables });

beforeEach(() => {
  for (const k of Object.keys(env)) delete env[k];
  Object.assign(env, { CONTENT_REPORTS: 'on', REPORT_AI_KEY: 'k' });
  forgetPublished();
  forgetLooks();
  execute.mockReset();
  team.length = 0;
  sent.length = 0;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('which writes are a publishing', () => {
  it('knows a new thing, however its fields are sent', () => {
    expect(writtenBy(body('mutation A($data: ProjectInput!) { createProject(data: $data) { data { id } } }', { data: { projectName: 'x' } }))).toEqual([{ key: 'createProject', type: 'project', id: null }]);
    expect(writtenBy(body('mutation { t: createMashaabim(data: { name: "x" }) { data { id } } o: createOpenMashaabim(data: { name: "x" }) { data { id } } }'))).toEqual([
      { key: 't', type: 'mashaabim', id: null },
      { key: 'o', type: 'openMashaabim', id: null }
    ]);
  });

  it('knows it on a line of its own, after a tab or straight after the line break', () => {
    for (const space of ['\n\t\t', '\n', '\r\n']) expect(writtenBy(body(`mutation A($n: String!) {${space}createSkill(data: { skillName: $n }) { data { id } } }`, { n: 'x' }))).toHaveLength(1);
  });

  it('knows an edit by the words that were sent, and leaves every other write alone', () => {
    const edit = (data: object) => writtenBy(body('mutation A($id: ID!, $data: ProjectInput!) { updateProject(id: $id, data: $data) { data { id } } }', { id: 7, data }));
    expect(edit({ publicDescription: 'x' })).toEqual([{ key: 'updateProject', type: 'project', id: '7' }]);
    expect(edit({ restime: 'x' })).toEqual([]);
    const inline = 'mutation A($id: ID!, $bio: String, $lang: String) { updateUsersPermissionsUser(id: $id, data: { bio: $bio, lang: $lang }) { data { id } } }';
    expect(writtenBy(body(inline, { id: '7', bio: 'x' }))).toHaveLength(1);
    expect(writtenBy(body(inline, { id: '7', lang: 'he' }))).toEqual([]);
    expect(writtenBy(body('mutation { createTimer(data: { a: 1 }) { data { id } } }'))).toEqual([]);
    expect(writtenBy(body('query { projects { data { id } } }'))).toEqual([]);
    // Hiding a template is not publishing one.
    expect(writtenBy(body('mutation A($id: ID!, $at: DateTime) { updateMission(id: $id, data: { publishedAt: $at }) { data { id } } }', { id: '1', at: null }))).toEqual([]);
    expect(writtenBy('mutation createProject not json')).toEqual([]);
  });
});

describe('the server fetch', () => {
  const create = { method: 'POST', body: body('mutation A($data: RatsonInput!) { createRatson(data: $data) { data { id } } }', { data: { name: 'x' } }) };
  const settle = () => new Promise((r) => setTimeout(r, 5));

  it('gives the caller its answer whole, and sends the thing to be read with whoever wrote it', async () => {
    const soon = vi.fn();
    const site = vi.fn() as any;
    const f = withPublishScan(async () => Response.json({ data: { createRatson: { data: { id: 5 } } } }), [URL_], soon);
    const res = await acting({ user: () => '7', fetch: site }, () => f(URL_, create));
    expect(await res.json()).toEqual({ data: { createRatson: { data: { id: 5 } } } });
    await settle();
    expect(soon.mock.calls).toEqual([[{ type: 'ratson', id: '5' }, '7', site]]);
  });

  it('is silent about a write that failed, another address, and when it is off', async () => {
    const soon = vi.fn();
    const f = withPublishScan(async () => Response.json({ errors: [{}], data: null }), [URL_], soon);
    await f(URL_, create);
    await f('https://elsewhere.test/graphql', create);
    env.PUBLISH_SCAN = 'off';
    await withPublishScan(async () => Response.json({ data: { createRatson: { data: { id: 5 } } } }), [URL_], soon)(URL_, create);
    await settle();
    expect(soon).not.toHaveBeenCalled();
  });
});

/** A Strapi of one thing and its cases. */
function store(qid: string, root: string, node: any) {
  const cases: any[] = [];
  const calls: [string, any][] = [];
  const run = async (q: string, vars: any) => {
    calls.push([q, vars]);
    if (q === qid) return { data: { [root]: { data: node } } };
    if (q === 'contentReportItemCases') return { data: { contentReports: { data: cases } } };
    if (q === 'contentReportCreate') {
      cases.push({ id: 41, attributes: vars.data });
      return { data: { createContentReport: { data: { id: 41 } } } };
    }
    if (q === 'contentReportUpdate') Object.assign(cases.find((c) => String(c.id) === String(vars.id)).attributes, vars.data);
    if (q === 'reportMailbox') return { data: { usersPermissionsUsers: { data: vars.ids.map((id: string) => ({ id, attributes: { username: 'u', email: 'a@b.c', lang: 'en' } })) } } };
    return { data: {} };
  };
  return { run, cases, calls, of: (q: string) => calls.filter(([n]) => n === q).map(([, v]) => v) };
}
const members = (...ids: string[]) => ({ data: ids.map((id) => ({ id })) });
const rikma = { id: '3', attributes: { projectName: 'A rikma', publicDescription: 'the words', user_1s: members('7', '8') } };
const template = { id: '9', attributes: { missionName: 'A mission', descrip: 'the words' } };

describe('what was published', () => {
  const setup = (s: ReturnType<typeof store>, said: any) => {
    const look = vi.fn(async (..._: any[]) => said);
    const tell = { authors: vi.fn(async (..._: any[]) => {}), reporters: vi.fn(async () => {}) };
    return { look, tell, deps: { run: s.run, look, tell, tellTeam: async (t: string) => void team.push(t) } as any };
  };

  it('is hidden at once when it is severe, and its authors are told why', async () => {
    const s = store('reportItemProject', 'project', rikma);
    const { look, tell, deps } = setup(s, { verdict: 'severe', kind: 'hate', why: 'It calls for hatred.' });
    await scanOne({ type: 'project', id: '3' }, '7', deps);
    expect(look.mock.calls[0][1]).toBe('English');
    expect(s.cases[0].attributes).toMatchObject({ itemType: 'project', itemId: '3', held: true, status: 'new', reporterId: null, reason: 'hurtful', authors: ['7', '8'], page: '/project/3', log: [{ did: 'scanHold', found: 'hate', why: 'It calls for hatred.' }] });
    expect(waitsForPerson(s.cases[0].attributes)).toBe(true);
    expect(openedByScan(s.cases[0].attributes)).toBe(true);
    expect(tell.authors.mock.calls[0][1]).toBe('scanned');
    expect(team).toHaveLength(1);
    expect(team[0]).toContain('/reports/content/41');
    expect(team[0].includes('the words')).toBe(false);
    // The same words again, or an edit of what is hidden: a person decides.
    await scanOne({ type: 'project', id: '3' }, '7', deps);
    expect(look).toHaveBeenCalledTimes(1);
  });

  it('stays shown when it is in doubt, and only the team hears of it', async () => {
    const s = store('reportItemProject', 'project', rikma);
    const { tell, deps } = setup(s, { verdict: 'doubt', kind: 'scam', why: 'It may be a fraud.' });
    await scanOne({ type: 'project', id: '3' }, '7', deps);
    expect(s.cases[0].attributes).toMatchObject({ held: false, reason: 'misleading', log: [{ did: 'scanDoubt' }] });
    expect(tell.authors).not.toHaveBeenCalled();
    expect(team).toHaveLength(1);
  });

  it('leaves no trace when it is fine, and is not read again until its words change', async () => {
    const s = store('reportItemProject', 'project', structuredClone(rikma));
    const { look, deps } = setup(s, { verdict: 'clear', kind: null, why: '' });
    await scanOne({ type: 'project', id: '3' }, '7', deps);
    await scanOne({ type: 'project', id: '3' }, '7', deps);
    expect(look).toHaveBeenCalledTimes(1);
    expect(s.cases).toHaveLength(0);
    expect(team).toHaveLength(0);
  });

  it('joins a report that is open, and does not undo a person', async () => {
    const s = store('reportItemProject', 'project', rikma);
    s.cases.push({ id: 30, attributes: { itemType: 'project', itemId: '3', status: 'new', held: false, authors: ['7'], log: [] } });
    const { deps } = setup(s, { verdict: 'severe', kind: 'threat', why: 'x' });
    await scanOne({ type: 'project', id: '3' }, '7', deps);
    expect(s.cases).toHaveLength(1);
    expect(s.cases[0].attributes.held).toBe(true);

    const t = store('reportItemProject', 'project', rikma);
    const copy = (await readPublished({ type: 'project', id: '3' }, t.run))!.copy;
    t.cases.push({ id: 31, attributes: { status: 'closed', outcome: 'fine', held: false, copy, log: [] } });
    const again = setup(t, { verdict: 'severe', kind: 'threat', why: 'x' });
    await scanOne({ type: 'project', id: '3' }, '7', again.deps);
    expect(again.look).not.toHaveBeenCalled();
  });

  it('of the catalog is unpublished, belongs to whoever added it, and comes back when a person says so', async () => {
    const s = store('reportItemMission', 'mission', template);
    const { tell, deps } = setup(s, { verdict: 'severe', kind: 'illegal', why: 'x' });
    await scanOne({ type: 'mission', id: '9' }, '12', deps);
    expect(s.cases[0].attributes.authors).toEqual(['12']);
    expect(s.of('contentShowMission')).toEqual([{ id: '9', at: null }]);
    await act({ id: '41', attributes: { ...s.cases[0].attributes } }, 'fine', '1', '', s.run, tell);
    expect(s.of('contentShowMission')[1].at).toMatch(/^\d{4}-/);
    expect(s.cases[0].attributes.held).toBe(false);
  });

  it('says so when it could not be hidden', async () => {
    const s = store('reportItemMission', 'mission', template);
    const { tell, deps } = setup(s, { verdict: 'severe', kind: 'illegal', why: 'x' });
    const run = deps.run;
    deps.run = async (q: string, v: any) => {
      if (q === 'contentShowMission') throw new Error('down');
      return run(q, v);
    };
    await scanOne({ type: 'mission', id: '9' }, '12', deps);
    expect(team[0]).toContain('🚨');
    expect(tell.authors).not.toHaveBeenCalled();
  });
});

describe('what is not everyone’s', () => {
  const read = async (type: any, qid: string, root: string, attributes: any) => (await readPublished({ type, id: '1' }, async (q) => (q === qid ? { data: { [root]: { data: { id: '1', attributes } } } } : {}))) !== null;

  it('is not sent to be read', async () => {
    const wish = (a: any) => read('ratson', 'reportItemRatson', 'ratson', { name: 'x', status_ratson: 'open', access_mode: 'free_threshold', ...a });
    expect(await wish({})).toBe(true);
    for (const a of [{ status_ratson: 'draft' }, { access_mode: 'personal' }, { status_ratson: 'cancelled' }]) expect(await wish(a)).toBe(false);
    const product = (a: any) => read('matanot', 'reportItemMatanot', 'matanot', { name: 'x', ...a });
    expect(await product({})).toBe(true);
    for (const a of [{ hideFromDiscovery: true }, { archived: true }, { lifecycle: 'archived' }]) expect(await product(a)).toBe(false);
    expect(await read('rikmaEvent', 'reportItemRikmaEvent', 'rikmaEvent', { title: 'x', status: 'draft' })).toBe(false);
    expect(await read('rikmaEvent', 'reportItemRikmaEvent', 'rikmaEvent', { title: 'x', status: 'published', faq: [{ q: 'a', a: 'b' }] })).toBe(true);
    expect(await read('openMission', 'reportItemOpenMission', 'openMission', { name: 'x', source: 'selfNomination' })).toBe(false);
  });
});

describe('the line of what waits', () => {
  const groq = (...answers: (object | number)[]) => {
    const asked: any[] = [];
    vi.stubGlobal('fetch', async (_: string, init: any) => {
      const next = answers[Math.min(asked.length, answers.length - 1)];
      asked.push(JSON.parse(init.body));
      return typeof next === 'number' ? new Response('', { status: next }) : Response.json({ choices: [{ message: { content: JSON.stringify(next) } }] });
    });
    return asked;
  };
  // The modules it needs are loaded when it works, and that takes real turns of the loop.
  const clock = (now = '2026-12-30T10:00:00Z') => vi.useFakeTimers({ now: new Date(now), toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  const pass = async (ms: number) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      vi.advanceTimersByTime(Math.min(Math.max(ms / 200, 1000), end - Date.now()));
      for (let i = 0; i < 15; i++) await new Promise((r) => setImmediate(r));
    }
  };
  const severe = { kind: 'threat', verdict: 'severe', reason: 'It threatens someone' };

  it('waits for the writing to end, reads once, and writes to the author and to the screen', async () => {
    clock();
    const s = store('reportItemProject', 'project', rikma);
    execute.mockImplementation(s.run);
    const asked = groq(severe);
    scanSoon({ type: 'project', id: '3' }, '7', vi.fn() as any);
    await pass(5000);
    scanSoon({ type: 'project', id: '3' }, null, vi.fn() as any);
    await pass(5000);
    expect(asked).toHaveLength(0);
    await pass(60_000);
    expect(asked).toHaveLength(1);
    expect(sent.map(([way, ids]) => [way, ids])).toEqual([['mail', ['7', '8']], ['screen', ['7', '8']]]);
    expect(sent[0][2].body.en).toContain('It threatens someone. A person will look');
  });

  it('tries again when there was no answer, and tells the team when it gave up', async () => {
    clock();
    const s = store('reportItemProject', 'project', rikma);
    execute.mockImplementation(s.run);
    const asked = groq(503);
    scanSoon({ type: 'project', id: '3' }, '7', vi.fn() as any);
    await pass(3 * 3_600_000);
    expect(asked).toHaveLength(4);
    expect(team).toHaveLength(1);
    expect(team[0]).toContain('/project/3');
  });

  it('keeps what the day had no room for until there is', async () => {
    clock('2026-12-30T20:00:00Z');
    env.REPORT_AI_DAILY = '1';
    const s = store('reportItemProject', 'project', rikma);
    execute.mockImplementation(s.run);
    const asked = groq(severe);
    scanSoon({ type: 'project', id: '3' }, '7', vi.fn() as any);
    await pass(60_000);
    expect(asked).toHaveLength(0);
    expect(team).toHaveLength(1);
    env.REPORT_AI_DAILY = '10';
    forgetLooks();
    await pass(4 * 3_600_000 + 60_000);
    expect(asked).toHaveLength(1);
    expect(s.cases).toHaveLength(1);
  });
});
