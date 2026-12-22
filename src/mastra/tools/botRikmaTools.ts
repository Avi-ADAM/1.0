/**
 * The rikma context and playbook tools, as the in-app bot calls them
 * (docs/inprogress/PLAN_AGENT_WORK.md, AW2).
 *
 * Same input, same answer as the MCP tools of the same name: each call runs the
 * guarded MCP tool as the signed-in member (`runAsMember`), so the bot is held
 * to the membership check an external agent of that member meets, and reads
 * the service queries (playbooks) only past it. A guest gets "not signed in".
 */

import { createTool } from '@mastra/core/tools';
import { getRikmaContextTool } from './rikmaContextTool';
import { getPlaybookTool } from './playbookTools';
import { currentMember, runAsMember } from '../../lib/server/rikmaContext/asMember';

const guest = { success: false, message: 'The user is not signed in, so a rikma context is not available. Offer them to sign in.' };

export const botRikmaContextTool = createTool({
  id: 'getRikmaContext',
  description: (getRikmaContextTool as any).description,
  inputSchema: (getRikmaContextTool as any).inputSchema,
  execute: async (input: any) => {
    const member = currentMember();
    return member ? runAsMember(member, 'getRikmaContextTool', input) : guest;
  }
});

export const botPlaybookTool = createTool({
  id: 'getPlaybook',
  description: (getPlaybookTool as any).description,
  inputSchema: (getPlaybookTool as any).inputSchema,
  execute: async (input: any) => {
    const member = currentMember();
    return member ? runAsMember(member, 'getPlaybookTool', input) : guest;
  }
});
