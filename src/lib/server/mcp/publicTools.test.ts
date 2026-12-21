import { beforeEach, describe, expect, it, vi } from 'vitest';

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
