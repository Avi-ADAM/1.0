import { describe, expect, it, vi, beforeEach } from 'vitest';
import { z } from 'zod';

// The guard reads the caller from the MCP context and Strapi through sendToSer;
// both are stubbed so the test is only about who gets through.
const sendToSer = vi.fn();
const getMcpContext = vi.fn();

vi.mock('../../send/sendToSer.js', () => ({
  sendToSer: (...args: any[]) => sendToSer(...args)
}));
vi.mock('../mcpContext.js', () => ({
  getMcpContext: () => getMcpContext()
}));
vi.mock('./audit.js', () => ({ audit: vi.fn() }));

const { createTool } = await import('@mastra/core/tools');
const { wrapMcpTool, keyAllowsProject, filterToKeyProjects, narrowOutput, clearMemberCache } = await import('./guard');
const { resetRateLimits } = await import('./rateLimit');

/** Answers the two lookups the guard makes: members of a rikma, rikma of a mission. */
function strapi({ members = ['42'], missionProject = '89' as string | null } = {}) {
  sendToSer.mockImplementation(async (vars: any, qid: string) => {
    if (qid === 'getProjectPeopleAndRoles') {
      return { data: { project: { data: { id: vars.pid, attributes: { user_1s: { data: members.map((id) => ({ id })) } } } } } };
    }
    if (qid === '36getMissionTimer') {
      return {
        data: {
          mesimabetahalich: {
            data: missionProject ? { id: vars.missionId, attributes: { project: { data: { id: missionProject } } } } : null
          }
        }
      };
    }
    throw new Error(`unexpected qid ${qid}`);
  });
}

const innerExecute = vi.fn(async (input: any) => ({ success: true, got: input }));
const inner = createTool({
  id: 'probe',
  description: 'probe',
  inputSchema: z.object({ projectId: z.string().optional(), missionId: z.string().optional() }),
  execute: innerExecute
});

const run = (tool: any, input: any) => tool.execute(input, {});
const asCaller = (extra: Record<string, unknown> = {}) =>
  getMcpContext.mockReturnValue({ userId: '42', keyId: 'k1', fetchInstance: vi.fn(), ...extra });

beforeEach(() => {
  clearMemberCache();
  resetRateLimits();
  sendToSer.mockReset();
  innerExecute.mockClear();
  getMcpContext.mockReset();
  asCaller();
});

describe('keyAllowsProject / filterToKeyProjects / narrowOutput', () => {
  it('an unscoped key reaches every rikma', () => {
    expect(keyAllowsProject(undefined, '90')).toBe(true);
    expect(keyAllowsProject([], '90')).toBe(true);
  });

  it('a scoped key reaches only its own rikmot', () => {
    expect(keyAllowsProject(['89'], '89')).toBe(true);
    expect(keyAllowsProject(['89'], '90')).toBe(false);
    expect(filterToKeyProjects([{ id: '89' }, { id: '90' }], ['89'])).toEqual([{ id: '89' }]);
  });

  it('narrows listed records and their count, and drops rows with no rikma', () => {
    const out = { missions: [{ projectId: '89' }, { projectId: '90' }, { projectId: null }], totalCount: 3 };
    expect(narrowOutput(out, ['missions'], ['89'])).toEqual({ missions: [{ projectId: '89' }], totalCount: 1 });
    expect(narrowOutput(out, ['missions'], undefined)).toBe(out);
  });
});

describe('wrapMcpTool — a plugin the rikma put away (PLAN_PLUGINS)', () => {
  const tool = wrapMcpTool(inner, { tier: 'read', project: 'member', plugin: 'prospects' });
  const answer = (state: string | null, members = ['42']) => {
    strapi({ members });
    const base = sendToSer.getMockImplementation()!;
    sendToSer.mockImplementation(async (vars: any, qid: string) =>
      qid === 'pluginInstallsOfProject'
        ? { data: state ? { pluginInstalls: { data: [{ id: '1', attributes: { pluginKey: 'prospects', state } }] } } : null }
        : base(vars, qid)
    );
  };

  it('does not answer there, and says how to bring it back', async () => {
    answer('removed');
    const res = await run(tool, { projectId: '601' });
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res).toMatchObject({ success: false, denied: true });
    expect(res.message).toContain('/moach/601/tools');
  });

  it('tells an outsider nothing about the rikma’s tools', async () => {
    answer('removed', ['7']);
    expect((await run(tool, { projectId: '602' })).message).toMatch(/not a member/);
  });

  it('answers where it is on, and where the backend cannot say', async () => {
    answer('active');
    expect((await run(tool, { projectId: '603' })).success).toBe(true);
    answer(null);
    expect((await run(tool, { projectId: '604' })).success).toBe(true);
  });
});

describe('wrapMcpTool — project', () => {
  const tool = wrapMcpTool(inner, { tier: 'read', project: 'member' });

  it('lets a member through', async () => {
    strapi({ members: ['42', '7'] });
    const res = await run(tool, { projectId: '89' });
    expect(res.success).toBe(true);
    expect(innerExecute).toHaveBeenCalledOnce();
  });

  it('refuses a non-member before the tool runs', async () => {
    strapi({ members: ['7'] });
    const res = await run(tool, { projectId: '89' });
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res).toMatchObject({ success: false, denied: true });
    expect(res.message).toMatch(/not a member/);
  });

  it('answers a missing rikma exactly like a foreign one', async () => {
    sendToSer.mockResolvedValue({ data: { project: { data: null } } });
    const res = await run(tool, { projectId: '404' });
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res.message).toMatch(/not a member/);
  });

  it('refuses a rikma outside the key scope even for a member, without a lookup', async () => {
    asCaller({ keyProjects: ['89'] });
    const res = await run(tool, { projectId: '90' });
    expect(innerExecute).not.toHaveBeenCalled();
    expect(sendToSer).not.toHaveBeenCalled();
    expect(res.message).toMatch(/limited to other rikmas/);
  });

  it('project:scope enforces the key scope without a membership lookup', async () => {
    asCaller({ keyProjects: ['89'] });
    const scoped = wrapMcpTool(inner, { tier: 'read', project: 'scope' });
    await run(scoped, { projectId: '90' });
    expect(innerExecute).not.toHaveBeenCalled();
    await run(scoped, { projectId: '89' });
    expect(innerExecute).toHaveBeenCalledOnce();
    expect(sendToSer).not.toHaveBeenCalled();
  });

  it('an omitted optional projectId is not a project call', async () => {
    const res = await run(tool, {});
    expect(res.success).toBe(true);
    expect(sendToSer).not.toHaveBeenCalled();
  });

  it('refuses when there is no authenticated caller', async () => {
    getMcpContext.mockReturnValue(null);
    await run(tool, { projectId: '89' });
    expect(innerExecute).not.toHaveBeenCalled();
  });

  it('leaves the original tool unguarded for the in-app bot', async () => {
    const res = await run(inner, { projectId: '89' });
    expect(res.success).toBe(true);
    expect(sendToSer).not.toHaveBeenCalled();
  });
});

describe('wrapMcpTool — mission', () => {
  it('mission:member lets a member of the mission\'s rikma through', async () => {
    strapi({ members: ['42'], missionProject: '89' });
    const res = await run(wrapMcpTool(inner, { tier: 'read', mission: 'member' }), { missionId: '5' });
    expect(res.success).toBe(true);
  });

  it('mission:member refuses without naming the foreign rikma', async () => {
    strapi({ members: ['7'], missionProject: '89' });
    const res = await run(wrapMcpTool(inner, { tier: 'read', mission: 'member' }), { missionId: '5' });
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res.message).toBe('Mission 5 is not available.');
  });

  it('mission:scope with an unscoped key needs no lookup', async () => {
    const res = await run(wrapMcpTool(inner, { tier: 'selfWrite', mission: 'scope' }), { missionId: '5' });
    expect(res.success).toBe(true);
    expect(sendToSer).not.toHaveBeenCalled();
  });

  it('mission:scope refuses a mission in a rikma outside the key scope', async () => {
    asCaller({ keyProjects: ['90'] });
    strapi({ missionProject: '89' });
    const res = await run(wrapMcpTool(inner, { tier: 'selfWrite', mission: 'scope' }), { missionId: '5' });
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res.denied).toBe(true);
  });
});

describe('wrapMcpTool — scoped keys', () => {
  it('fills in the only rikma of a single-rikma key', async () => {
    asCaller({ keyProjects: ['89'] });
    const res = await run(wrapMcpTool(inner, { tier: 'read', project: 'scope', scopedKeyNeeds: 'projectId' }), {});
    expect(res.got).toEqual({ projectId: '89' });
  });

  it('asks a multi-rikma key to choose', async () => {
    asCaller({ keyProjects: ['89', '90'] });
    const res = await run(wrapMcpTool(inner, { tier: 'read', project: 'scope', scopedKeyNeeds: 'projectId' }), {});
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res.message).toMatch(/89, 90/);
  });

  it('refuses an omitted missionId for a scoped key', async () => {
    asCaller({ keyProjects: ['89'] });
    const res = await run(wrapMcpTool(inner, { tier: 'selfWrite', mission: 'scope', scopedKeyNeeds: 'missionId' }), {});
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res.denied).toBe(true);
  });

  it('an unscoped key is never asked for either', async () => {
    const res = await run(wrapMcpTool(inner, { tier: 'selfWrite', scopedKeyNeeds: 'missionId' }), {});
    expect(res.success).toBe(true);
  });
});

describe('wrapMcpTool — read-only keys (mcp:read)', () => {
  it('runs a read and a pure prepare', async () => {
    asCaller({ keyOps: ['mcp:read'] });
    expect((await run(wrapMcpTool(inner, { tier: 'read' }), {})).success).toBe(true);
    expect((await run(wrapMcpTool(inner, { tier: 'prepare', pure: true }), {})).success).toBe(true);
  });

  it('refuses every tool that changes something, even one a client calls unlisted', async () => {
    asCaller({ keyOps: ['mcp:read'] });
    for (const tier of ['prepare', 'selfWrite', 'rikmaWrite', 'consentWrite', 'communicate', 'sharedWrite'] as const) {
      const res = await run(wrapMcpTool(inner, { tier }), {});
      expect(res.denied, tier).toBe(true);
      expect(res.message).toMatch(/read-only/);
    }
    expect(innerExecute).not.toHaveBeenCalled();
  });

  it('a key without mcp:read is not affected', async () => {
    asCaller({ keyOps: ['mcp:write'] });
    expect((await run(wrapMcpTool(inner, { tier: 'rikmaWrite' }), {})).success).toBe(true);
  });
});

describe('wrapMcpTool — rate limit', () => {
  it('stops an AI tool after its hourly budget, per key', async () => {
    const tool = wrapMcpTool(inner, { tier: 'prepare', ai: true });
    for (let i = 0; i < 10; i++) expect((await run(tool, {})).success).toBe(true);
    const res = await run(tool, {});
    expect(res).toMatchObject({ success: false, rateLimited: true });
    expect(res.retryAfterSeconds).toBeGreaterThan(0);

    asCaller({ keyId: 'k2' });
    expect((await run(tool, {})).success).toBe(true);
  });
});

// A rikma's integration key (its API page: flat capabilities such as `orders:read`)
// once reached every tool with no projectId input as an unscoped personal key.
describe('wrapMcpTool — rikma integration keys', () => {
  const orders = { tier: 'read' as const, project: 'member' as const, keyScope: 'orders:read' };
  const asIntegration = (grants = ['orders:read'], projects: string[] | undefined = ['89']) =>
    asCaller({ keyProjects: projects, keyGrants: grants });

  it('refuses a user-wide tool (getMyUpdates-like: no projectId, no keyScope) before it runs', async () => {
    asIntegration();
    const res = await run(wrapMcpTool(inner, { tier: 'read', project: 'scope', scopedOutput: ['waiting'] }), {});
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res).toMatchObject({ success: false, denied: true });
    expect(res.message).toMatch(/orders:read/);
  });

  it('refuses a rikma tool its capabilities do not name', async () => {
    asIntegration();
    strapi();
    const res = await run(wrapMcpTool(inner, { tier: 'read', project: 'member', keyScope: 'leads:read' }), { projectId: '89' });
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res.denied).toBe(true);
  });

  it('refuses a write, even on its own rikma', async () => {
    asIntegration();
    strapi();
    const res = await run(wrapMcpTool(inner, { tier: 'selfWrite', project: 'member' }), { projectId: '89' });
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res.denied).toBe(true);
  });

  it('lets the named capability through on its own rikma, filling the rikma in', async () => {
    asIntegration();
    strapi();
    const res = await run(wrapMcpTool(inner, orders), {});
    expect(res.success).toBe(true);
    expect(res.got).toEqual({ projectId: '89' });
  });

  it('still refuses another rikma', async () => {
    asIntegration();
    strapi();
    const res = await run(wrapMcpTool(inner, orders), { projectId: '90' });
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res.denied).toBe(true);
  });

  it('an integration key with no rikma reaches nothing (never "unrestricted")', async () => {
    asIntegration(['orders:read'], []);
    const res = await run(wrapMcpTool(inner, orders), { projectId: '89' });
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res.denied).toBe(true);
  });

  it('a personal or MCP rikma key is not affected', async () => {
    asCaller({ keyProjects: ['89'] });
    const res = await run(wrapMcpTool(inner, { tier: 'read' }), {});
    expect(res.success).toBe(true);
  });
});

describe('wrapMcpTool — a key minted for the member\'s own agent (opportunities:*)', () => {
  const asAgentKey = (grants = ['opportunities:read', 'opportunities:write']) =>
    asCaller({ keyProjects: undefined, keyGrants: grants });
  const submit = { tier: 'selfWrite' as const, personal: true as const, keyScope: 'opportunities:write' };

  it('reaches the personal tool its capability names, with no rikma', async () => {
    asAgentKey();
    const res = await run(wrapMcpTool(inner, submit), {});
    expect(res.success).toBe(true);
  });

  it('reaches no other personal tool (wishes, matches, updates)', async () => {
    asAgentKey();
    const res = await run(wrapMcpTool(inner, { tier: 'read', personal: true }), {});
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res.denied).toBe(true);
  });

  it('reaches no rikma tool, even one named by an unrelated capability', async () => {
    asAgentKey();
    const res = await run(wrapMcpTool(inner, { tier: 'read', project: 'member', keyScope: 'orders:read' }), { projectId: '89' });
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res.denied).toBe(true);
  });

  it('a read-only grant cannot submit', async () => {
    asAgentKey(['opportunities:read']);
    const res = await run(wrapMcpTool(inner, submit), {});
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res.denied).toBe(true);
  });
});

describe('wrapMcpTool — personal tools', () => {
  const personal = { tier: 'read' as const, personal: true as const };

  it('refuses a personal tool to a key limited to a rikma, before it runs', async () => {
    asCaller({ keyProjects: ['89'] });
    const res = await run(wrapMcpTool(inner, personal), {});
    expect(innerExecute).not.toHaveBeenCalled();
    expect(res).toMatchObject({ success: false, denied: true });
    expect(res.message).toMatch(/limited to rikma 89/);
  });

  it('lets a personal key through', async () => {
    const res = await run(wrapMcpTool(inner, personal), {});
    expect(res.success).toBe(true);
  });

  it('leaves the in-app bot alone', async () => {
    asCaller({ keyProjects: ['89'], isInternalBot: true });
    const res = await run(wrapMcpTool(inner, personal), {});
    expect(res.success).toBe(true);
  });

  it('a shared (non-personal) tool stays open to a rikma key', async () => {
    asCaller({ keyProjects: ['89'] });
    const res = await run(wrapMcpTool(inner, { tier: 'read' }), {});
    expect(res.success).toBe(true);
  });
});
