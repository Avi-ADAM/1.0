/**
 * A rikma's possible customers, end to end from the member's own Claude
 * (docs/inprogress/PLAN_GROWTH_AGENT.md §13): the real tools over the real
 * action service, its auth rules included, on one store that also holds the
 * platform team's pipeline and another rikma's list.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { env, ctx, members, site, model } = vi.hoisted(() => ({
  env: {} as Record<string, string>,
  ctx: { current: null as any },
  /** rikma id → its members */
  members: {} as Record<string, string[]>,
  site: vi.fn(),
  model: vi.fn(() => {
    throw new Error("the platform's model must not run for a rikma");
  })
}));
vi.mock('$env/dynamic/private', () => ({ env }));
vi.mock('../../lib/server/mcpContext', () => ({ getMcpContext: () => ctx.current }));
vi.mock('../../lib/server/adminToken', () => ({ adminToken: () => 'admin', normalizeAdminToken: (t: any) => t }));
vi.mock('$lib/server/planning/siteContext.js', () => ({ fetchSiteSummary: site }));
vi.mock('../lib/createModel', () => ({ createModel: model }));

import { actionService, strapiClient } from '../../lib/server/actions/index.js';
import { growthRepository, memoryRepository, setGrowthRepositoryForTests } from '../../lib/server/growth/repo';
import {
  addRikmaProspectsTool,
  getRikmaProspectTool,
  listRikmaProspectsTool,
  logProspectActivityTool,
  submitProspectMessageTool,
  submitProspectResearchTool,
  updateRikmaProspectTool
} from './customerTools';

const call = (tool: any, input: any) => tool.execute(input, {});
const act = (key: string, params: any, userId = '7') =>
  (actionService as any).executeAction(key, params, { userId, jwt: 'j', lang: 'he', fetch });

const CENTRAL = '1';
const MINE = '20';
const OTHER = '30';

beforeEach(() => {
  env.GROWTH_STATE_DIR = '/tmp/growth-test';
  env.GROWTH_PROJECT_ID = CENTRAL;
  for (const k of Object.keys(members)) delete members[k];
  Object.assign(members, { [CENTRAL]: ['1'], [MINE]: ['7'], [OTHER]: ['9'] });
  ctx.current = { userId: '7', fetchInstance: fetch, lang: 'he' };
  site.mockReset();
  model.mockClear();
  setGrowthRepositoryForTests(memoryRepository());
  // The one thing asked of Strapi: is this person a member of that rikma?
  vi.spyOn(strapiClient, 'execute').mockImplementation((async (qid: string, v: any) => {
    // Anything else is the realtime broadcast looking up who to tell: nobody here.
    if (qid !== '65checkProjectMembership') return { data: { project: { data: { attributes: { user_1s: { data: [] } } } } } };
    const ok = (members[String(v.projectId)] ?? []).includes(String(v.uid));
    return { data: { usersPermissionsUser: { data: { attributes: { projects_1s: { data: ok ? [{ id: v.projectId }] : [] } } } } } };
  }) as any);
});
afterEach(() => {
  setGrowthRepositoryForTests(null);
  vi.restoreAllMocks();
});

const hotel = { name: 'Hotel Galil', website: 'hotel-galil.example', email: 'hello@hotel-galil.example', city: 'Safed', sourceUrl: 'https://hotel-galil.example/contact' };
const addHotel = async () => (await call(addRikmaProspectsTool, { projectId: MINE, businesses: [hotel] })).added[0].id as string;

describe('who may open a list', () => {
  it('a member works on their own rikma, and on no other', async () => {
    expect((await call(listRikmaProspectsTool, { projectId: MINE })).success).toBe(true);
    expect((await call(listRikmaProspectsTool, { projectId: OTHER })).message).toMatch(/not a member/);
    expect((await call(addRikmaProspectsTool, { projectId: OTHER, businesses: [hotel] })).success).toBe(false);
  });

  it("the platform's own rikma is refused here, even to its members", async () => {
    ctx.current = { userId: '1', fetchInstance: fetch };
    expect((await call(listRikmaProspectsTool, { projectId: CENTRAL })).message).toMatch(/growth\* tools/);
  });

  it('the actions check the list they are asked for, not just any membership', async () => {
    const id = await addHotel();
    expect((await act('growthSetStage', { projectId: MINE, id, stage: 'declined' }, '9')).error.message).toBe('GROWTH_NOT_MEMBER');
    // Without a projectId it is the platform's pipeline: operators only.
    expect((await act('growthSetStage', { id, stage: 'declined' })).error.message).toBe('GROWTH_NOT_OPERATOR');
  });

  it("a projectId never opens the platform team's own steps", async () => {
    const id = await addHotel();
    for (const key of ['growthProfile', 'growthPrepareOnboarding', 'growthCheckActive']) {
      const r = await act(key, { projectId: MINE, id, mode: 'draft' });
      expect(r.error.message, key).toBe('GROWTH_NOT_OPERATOR');
    }
  });
});

describe('lists never mix', () => {
  it('a business on one list does not exist on another, and is not its duplicate', async () => {
    const id = await addHotel();
    ctx.current = { userId: '9', fetchInstance: fetch };
    expect((await call(listRikmaProspectsTool, { projectId: OTHER })).businesses).toEqual([]);
    expect((await call(getRikmaProspectTool, { projectId: OTHER, prospectId: id })).success).toBe(false);
    expect((await act('growthSetStage', { projectId: OTHER, id, stage: 'declined' }, '9')).error.code).toBe('NOT_FOUND');
    expect((await call(addRikmaProspectsTool, { projectId: OTHER, businesses: [hotel] })).added).toHaveLength(1);

    expect(await growthRepository()!.list()).toEqual([]);
    expect(await growthRepository()!.get(id)).toBeNull();
    expect((await act('growthSetStage', { id, stage: 'declined' }, '1')).error.code).toBe('NOT_FOUND');
  });
});

describe('from a search to a customer', () => {
  it('adds in a batch, with the duplicates and the bad rows reported', async () => {
    const id = await addHotel();
    const r = await call(addRikmaProspectsTool, {
      projectId: MINE,
      businesses: [hotel, { name: 'Zimmer Golan', website: 'zimmer.example' }, { name: 'Bad', email: 'nope' }]
    });
    expect(r.added.map((a: any) => a.name)).toEqual(['Zimmer Golan']);
    expect(r.duplicates).toEqual([expect.objectContaining({ name: 'Hotel Galil', id })]);
    expect(r.invalid).toEqual([expect.objectContaining({ row: 3, code: 'BAD_EMAIL' })]);
    expect((await call(listRikmaProspectsTool, { projectId: MINE, view: 'prepare' })).counts).toMatchObject({ all: 2, prepare: 2 });
  });

  it("checks the member agent's evidence against the page, without the platform's model", async () => {
    const id = await addHotel();
    site.mockResolvedValue({ ok: true, url: 'https://hotel-galil.example/', title: 'Hotel Galil', text: 'We host weekend workshops for groups. Rooms with a view.' });
    const r = await call(submitProspectResearchTool, {
      projectId: MINE,
      prospectId: id,
      summary: { text: 'Hosts workshops', evidence: 'We host weekend workshops for groups.' },
      services: [{ text: 'Spa', evidence: 'Award winning spa' }],
      whyFit: 'They need workshop leaders',
      offers: ['Pottery workshop']
    });
    expect(r.success).toBe(true);
    expect(r.research.summary.verified).toBe(true);
    expect(r.research.services[0].verified).toBe(false);
    expect(r.research.whyJoin).toBe('They need workshop leaders');
    expect(r.research.requestsFulfilled).toEqual(['Pottery workshop']);
    expect(model).not.toHaveBeenCalled();
  });

  it('never runs the platform agent for a rikma, whatever is asked', async () => {
    const id = await addHotel();
    expect((await act('growthResearch', { projectId: MINE, id })).error.code).toBe('AGENT_REQUIRED');
    expect((await act('growthOutreach', { projectId: MINE, id, mode: 'generate' })).error.code).toBe('AGENT_REQUIRED');
    expect(model).not.toHaveBeenCalled();
    expect(site).not.toHaveBeenCalled();
  });

  it('draft → a member approves → sent on their word → interested → customer', async () => {
    const id = await addHotel();
    const email = { kind: 'email', lang: 'ru', subject: 'Workshops', body: 'Hello Hotel Galil' };
    const drafted = await call(submitProspectMessageTool, { projectId: MINE, prospectId: id, mode: 'draft', messages: [email] });
    expect(drafted).toMatchObject({ success: true, stage: 'awaitingApproval' });
    expect(drafted.message.approved).toBeNull();

    const approved = await call(submitProspectMessageTool, { projectId: MINE, prospectId: id, mode: 'approve', messages: [email] });
    expect(approved).toMatchObject({ stage: 'invitationReady', message: { approved: { lang: 'ru', body: 'Hello Hotel Galil', approvedBy: '7' } } });

    const log = (input: any) => call(logProspectActivityTool, { projectId: MINE, prospectId: id, ...input });
    expect((await log({ kind: 'contacted', channel: 'email' })).stage).toBe('invitationSent');
    expect((await log({ kind: 'response', response: 'interested' })).stage).toBe('interested');
    expect((await log({ kind: 'becameCustomer' })).stage).toBe('joined');
  });

  it('a new draft takes the approval off the table', async () => {
    const id = await addHotel();
    const m = { kind: 'email', lang: 'he', subject: 'a', body: 'one' };
    await call(submitProspectMessageTool, { projectId: MINE, prospectId: id, mode: 'approve', messages: [m] });
    const again = await call(submitProspectMessageTool, { projectId: MINE, prospectId: id, mode: 'draft', messages: [{ ...m, body: 'two' }] });
    expect(again.message.approved).toBeNull();
  });

  it('who asked not to be contacted is forgotten, refused and still recognised', async () => {
    const id = await addHotel();
    await call(logProspectActivityTool, { projectId: MINE, prospectId: id, kind: 'response', response: 'doNotContact' });
    const p = await call(getRikmaProspectTool, { projectId: MINE, prospectId: id });
    expect(p.business.contact.email).toBeNull();
    const m = await call(submitProspectMessageTool, { projectId: MINE, prospectId: id, mode: 'draft', messages: [{ kind: 'email', body: 'x' }] });
    expect(m.success).toBe(false);
    expect((await call(addRikmaProspectsTool, { projectId: MINE, businesses: [hotel] })).added).toEqual([]);
  });

  it('a partial update keeps the rest of the record', async () => {
    const id = await addHotel();
    const r = await call(updateRikmaProspectTool, { projectId: MINE, prospectId: id, changes: { phone: '04-1234567' } });
    expect(r.business.contact).toMatchObject({ email: hotel.email, phone: expect.stringContaining('1234567') });
    expect(r.business.place.city).toBe('Safed');
  });
});
