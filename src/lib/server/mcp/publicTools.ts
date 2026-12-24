/**
 * The tools that answer before anyone signs in (PLAN_AI_SIGNUP_CONCIERGE §5.1).
 *
 * One list for two readers: /api/mcp, which under lazy authentication lets
 * exactly these through without a token and answers every other tools/call
 * with the 401, and the public reference at /mcp, which documents them in
 * their own group. Adding a tool here is what makes it callable without an
 * account — so it must be safe without one.
 */

import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { SITE_CONTEXT } from '$lib/bot/context';
import { MCP_INSTRUCTIONS } from './instructions';
import { MCP_DOCS_URL, MCP_TOOL_MANIFEST, mcpAnnotations, mcpDescription } from './toolManifest';
import { wrapMcpTool } from './guard';
import { runWithMcpContext } from '../mcpContext.js';
import { assistantMcpEnabled, makePrepareSignupTool } from '../../../mastra/tools/assistantTools';

export const getPlatformInfoTool = createTool({
  id: 'getPlatformInfo',
  description:
    'Get general information about the 1lev1 platform, its goals, and features.' +
    ` Docs: ${MCP_DOCS_URL}#getPlatformInfo`,
  inputSchema: z.object({}),
  mcp: { annotations: mcpAnnotations({ tier: 'read', title: 'About 1lev1' }) },
  execute: async () => {
    return {
      info: SITE_CONTEXT,
      howAgentsShouldWorkHere: MCP_INSTRUCTIONS,
      message: 'This is general information about the 1lev1 platform.'
    };
  }
});

/**
 * Manifest tools that need no account: the public directories anyone can browse
 * on the site, and the link to an already-written request. Same names, faces
 * and guard as for a member - only the caller is an address, not a person.
 */
export const OPEN_MANIFEST_TOOLS = ['searchCatalogTool', 'searchRikmasTool', 'prepareWishTool'] as const;

/**
 * The living wish (PLAN_LIVING_WISH): a plan is opened, read and answered by its
 * link, so none of it needs an account. Two of the four save something, and what
 * keeps that safe without one is not the manifest's tier but the plan itself: a
 * new one is counted per address and per day (`takePlanStart`) and deleted if
 * nobody keeps it, and changing one takes the private edit link.
 */
export const OPEN_PLAN_TOOLS = ['startWishPlanTool', 'getWishPlanTool', 'answerWishPlanTool', 'updateWishPlanTool'] as const;

function openTool(name: string, clientIp: string, fetchFn: typeof fetch) {
  const entry = MCP_TOOL_MANIFEST[name];
  const face = { description: mcpDescription(name, entry), annotations: { ...mcpAnnotations(entry) } };
  const guarded: any = wrapMcpTool(entry.tool, entry, face);
  return createTool({
    id: guarded.id,
    description: face.description,
    inputSchema: guarded.inputSchema,
    mcp: { annotations: face.annotations },
    execute: (input: any, context: any) =>
      runWithMcpContext(
        { userId: '', fetchInstance: fetchFn, rateKey: `mcp:ip:${clientIp || 'unknown'}` },
        () => guarded.execute(input, context)
      )
  } as any);
}

/**
 * The account-free tools, built per request: prepareSignup's rate limit keys
 * on the caller's address. prepareSignup exists only while
 * ASSISTANT_MCP_ENABLED is on.
 */
export function noAccountTools(clientIp: string, fetchFn: typeof fetch): Record<string, any> {
  const tools: Record<string, any> = { getPlatformInfo: getPlatformInfoTool };
  for (const name of OPEN_MANIFEST_TOOLS) tools[name] = openTool(name, clientIp, fetchFn);
  if (assistantMcpEnabled()) {
    for (const name of OPEN_PLAN_TOOLS) tools[name] = openTool(name, clientIp, fetchFn);
    tools.prepareSignup = makePrepareSignupTool(clientIp, fetchFn);
  }
  return tools;
}

/** What an anonymous caller may call under lazy auth; every other tools/call is the 401. */
export function noAccountToolNames(): Set<string> {
  const names = new Set<string>(['getPlatformInfo', ...OPEN_MANIFEST_TOOLS]);
  if (assistantMcpEnabled()) for (const name of ['prepareSignup', ...OPEN_PLAN_TOOLS]) names.add(name);
  return names;
}
