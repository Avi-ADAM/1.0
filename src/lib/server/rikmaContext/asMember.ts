/**
 * The in-app bot reading the rikma context (docs/inprogress/PLAN_AGENT_WORK.md, AW2).
 *
 * The bot runs as `isInternalBot`: its tools use the member's JWT, and the
 * guard steps aside. The rikma context and the playbooks are service queries
 * (`serviceAdmin`), so on that path they were refused and the bot saw
 * `playbook: unavailable`. Instead of opening those queries to the JWT path,
 * the bot reads them the way an external agent of the same member does: the
 * *guarded* tool (membership, rate limit), under a context of its own
 * (`channel:'bot'`, no key scope), which is restored when the call settles.
 *
 * So a service query is reached only after the same membership check a key
 * meets, and the bot can never be handed more than that member's own agent.
 */

// Relative imports: the bot's tools (src/mastra) import this module too.
import { runWithMcpContext, getMcpContext } from '../mcpContext.js';
import { wrapMcpTool } from '../mcp/guard.js';

export interface Member {
  userId: string;
  fetchInstance: typeof fetch;
  lang?: string;
}

type GuardedName = 'getRikmaContextTool' | 'getPlaybookTool';

const wrapped = new Map<string, any>();
async function guarded(name: GuardedName): Promise<any> {
  let w = wrapped.get(name);
  if (!w) {
    // Loaded late: the manifest imports every tool, and the bot's tools import this module.
    const { MCP_TOOL_MANIFEST } = await import('../mcp/toolManifest.js');
    const entry = MCP_TOOL_MANIFEST[name];
    w = wrapMcpTool(entry.tool, entry);
    wrapped.set(name, w);
  }
  return w;
}

/** The member behind the current bot call, or null for a guest. */
export function currentMember(): Member | null {
  const ctx = getMcpContext();
  if (!ctx?.userId || !ctx.fetchInstance) return null;
  return { userId: String(ctx.userId), fetchInstance: ctx.fetchInstance, lang: ctx.lang };
}

/** Runs one guarded MCP tool as `member`, outside the bot's trusted context. */
export async function runAsMember(member: Member, name: GuardedName, input: Record<string, unknown>): Promise<any> {
  const tool = await guarded(name);
  return runWithMcpContext(
    {
      userId: member.userId,
      fetchInstance: member.fetchInstance,
      channel: 'bot',
      rateKey: `bot:user:${member.userId}`,
      lang: member.lang
    },
    () => tool.execute(input, {})
  );
}

// The preamble is rebuilt on every message; a short cache spares the reads of one
// conversation without letting a removed member keep seeing the rikma for long.
const TTL_MS = 60 * 1000;
const cache = new Map<string, { at: number; value: any }>();

/** The rikma context (no focus) for the bot's system message. Cached a minute per member and rikma. */
export async function rikmaContextFor(member: Member, projectId: string): Promise<any> {
  const key = `${member.userId}:${projectId}:${member.lang ?? ''}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  const value = await runAsMember(member, 'getRikmaContextTool', { projectId: String(projectId) });
  // Only a real answer is kept: a refusal or a failure is asked again next time.
  if (value?.success !== false) {
    cache.set(key, { at: Date.now(), value });
    if (cache.size > 500) cache.delete(cache.keys().next().value!);
  }
  return value;
}

/** Test helper. */
export function clearBotContextCache(): void {
  cache.clear();
}
