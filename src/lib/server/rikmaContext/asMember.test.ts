import { describe, it, expect, vi, beforeEach } from 'vitest';

const seen: any[] = [];
const execute = vi.fn(async () => {
  const { getMcpContext } = await import('../mcpContext.js');
  seen.push({ ...getMcpContext() });
  return { success: true, projectId: '103' };
});

vi.mock('../mcp/toolManifest.js', () => ({
  MCP_TOOL_MANIFEST: {
    getRikmaContextTool: { tool: { id: 'getRikmaContext' }, tier: 'read', project: 'member' },
    getPlaybookTool: { tool: { id: 'getPlaybook' }, tier: 'read', project: 'member' }
  }
}));
vi.mock('../mcp/guard.js', () => ({ wrapMcpTool: (tool: any) => ({ ...tool, execute }) }));

import { setMcpContext, getMcpContext } from '../mcpContext.js';
import { runAsMember, rikmaContextFor, currentMember, clearBotContextCache } from './asMember';

const fetchInstance = (() => {}) as unknown as typeof fetch;

describe('asMember', () => {
  beforeEach(() => {
    seen.length = 0;
    execute.mockClear();
    clearBotContextCache();
  });

  it('runs the guarded tool as an untrusted member and leaves the bot context as it was', async () => {
    setMcpContext({ userId: '271', fetchInstance, isInternalBot: true, lang: 'he' });
    const member = currentMember()!;
    expect(member).toEqual({ userId: '271', fetchInstance, lang: 'he' });

    await runAsMember(member, 'getPlaybookTool', { projectId: '103' });

    expect(seen[0].isInternalBot).toBeUndefined();
    expect(seen[0].channel).toBe('bot');
    expect(seen[0].rateKey).toBe('bot:user:271');
    expect(seen[0].keyProjects).toBeUndefined();
    expect(getMcpContext()?.isInternalBot).toBe(true);
  });

  it('a guest has no member', () => {
    setMcpContext({ userId: '', fetchInstance, isInternalBot: true });
    expect(currentMember()).toBeNull();
  });

  it('caches an answer for a minute but asks again after a refusal', async () => {
    const member = { userId: '271', fetchInstance, lang: 'he' };
    await rikmaContextFor(member, '103');
    await rikmaContextFor(member, '103');
    expect(execute).toHaveBeenCalledTimes(1);

    execute.mockResolvedValueOnce({ success: false, denied: true } as any);
    await rikmaContextFor(member, '104');
    await rikmaContextFor(member, '104');
    expect(execute).toHaveBeenCalledTimes(3);
  });
});
