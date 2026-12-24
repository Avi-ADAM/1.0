import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  process.env.OAUTH_SECRET ??= 'test-secret-that-is-at-least-32-characters-long';
});

const sendToSer = vi.fn();
vi.mock('../../send/sendToSer', () => ({ sendToSer: (...a: any[]) => sendToSer(...a) }));
vi.mock('../../send/sendToSer.js', () => ({ sendToSer: (...a: any[]) => sendToSer(...a) }));

const { noAccountTools, noAccountToolNames, OPEN_MANIFEST_TOOLS } = await import('./publicTools');
const { MCP_TOOL_MANIFEST } = await import('./toolManifest');
const { resetRateLimits, BUCKETS } = await import('./rateLimit');
const { needsSignIn } = await import('../oauth/challenge');
const { parseWishLink } = await import('../../concierge/wishLink');

const call = (name: string) => ({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: {} } });

describe('tools that need no account', () => {
  beforeEach(() => {
    resetRateLimits();
    sendToSer.mockReset();
  });

  it('are exactly the ones the sign-in gate lets through', () => {
    expect(new Set(Object.keys(noAccountTools('', fetch)))).toEqual(noAccountToolNames());
    for (const name of OPEN_MANIFEST_TOOLS) expect(needsSignIn(call(name), noAccountToolNames()), name).toBe(false);
    expect(needsSignIn(call('listMyWishesTool'), noAccountToolNames())).toBe(true);
  });

  it('never open a tool that writes or that reads somebody\'s own records', () => {
    for (const name of OPEN_MANIFEST_TOOLS) {
      const e = MCP_TOOL_MANIFEST[name];
      expect(e.tier === 'read' || e.pure === true, name).toBe(true);
      expect(e.personal || e.project || e.mission, name).toBeFalsy();
    }
  });

  it('a plan opened without an account is counted by address, and changed only with its edit link', async () => {
    const rows = new Map<string, any>();
    const { strapiClient } = await import('../actions/index.js');
    vi.spyOn(strapiClient, 'execute').mockImplementation(async (qid: string, vars: any) => {
      const id = vars.id ?? String(rows.size + 1);
      if (vars.data) rows.set(id, { ...(rows.get(id) ?? {}), ...vars.data });
      const node = { data: rows.has(id) ? { id, attributes: rows.get(id) } : null };
      return { data: { createAssistantSession: node, updateAssistantSession: node, assistantSession: node } } as any;
    });
    const tools = noAccountTools('203.0.113.9', fetch);
    const plan = { title: 'Class party', questions: [{ ask: 'Until when is the hall open?' }] };
    const out: any = await tools.startWishPlanTool.execute(plan, {});
    expect(out).toMatchObject({ success: true, missing: { answers: 1 } });
    expect(out.manageUrl.startsWith(`${out.shareUrl}#m=`)).toBe(true);

    const read: any = await tools.getWishPlanTool.execute({ link: out.shareUrl }, {});
    expect(read).toMatchObject({ success: true, role: 'guest', title: 'Class party' });
    const change = { expectedVersion: read.version, ops: [{ op: 'answer', key: read.questions[0].key, text: 'Ten' }] };
    expect(((await tools.updateWishPlanTool.execute({ link: out.shareUrl, ...change }, {})) as any).success).toBe(false);
    expect(await tools.updateWishPlanTool.execute({ link: out.manageUrl, ...change }, {})).toMatchObject({ success: true, applied: 1, missing: { answers: 0 } });

    const ready: any = await tools.answerWishPlanTool.execute({ link: out.manageUrl, gap: 'w1', kind: 'answer', text: 'עד עשר' }, {});
    // The edit key never travels on in a link meant for someone else.
    expect(ready.url).not.toContain('m=');
    expect(new URLSearchParams(new URL(ready.url).hash.slice(1)).get('text')).toBe('עד עשר');

    for (let i = 1; i < 10; i++) await tools.startWishPlanTool.execute(plan, {});
    expect(((await tools.startWishPlanTool.execute(plan, {})) as any).message).toMatch(/Too many/);
    vi.restoreAllMocks();
  });

  it('prepareWish answers with a link that opens the request, and calls nothing', async () => {
    const text = 'A 60th birthday for my mother.\n\n40 people, up north, 8,000 ILS.';
    const out: any = await noAccountTools('203.0.113.1', fetch).prepareWishTool.execute(
      { text, title: 'Birthday', lang: 'en' },
      {}
    );
    expect(out.success).toBe(true);
    const url = new URL(out.url);
    expect(url.pathname + url.search).toBe('/wish/new?lang=en&via=mcp');
    expect(parseWishLink(url)).toEqual({ title: 'Birthday', text, via: 'mcp' });
    expect(sendToSer).not.toHaveBeenCalled();
  });

  it('drops a language the site does not have', async () => {
    const out: any = await noAccountTools('203.0.113.1', fetch).prepareWishTool.execute(
      { text: 'Something long enough to be a request', lang: 'xx' },
      {}
    );
    expect(new URL(out.url).search).toBe('?via=mcp');
  });

  it('a guest searches the public catalog, each address on its own allowance', async () => {
    sendToSer.mockResolvedValue({ data: { matanots: { data: [] } } });
    const search = (ip: string): Promise<any> =>
      noAccountTools(ip, fetch).searchCatalogTool.execute({ query: 'cake', kinds: ['products'] }, {});
    expect((await search('203.0.113.1')).success).toBe(true);
    for (let i = 0; i < BUCKETS.read.capacity; i++) await search('203.0.113.1');
    expect((await search('203.0.113.1')).rateLimited).toBe(true);
    expect((await search('203.0.113.2')).success).toBe(true);
  });
});
