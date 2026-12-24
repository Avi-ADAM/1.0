import { sendToSer } from '$lib/send/sendToSer.js';
import { backendUnavailable, hasNoAnswer } from '$lib/server/sendReply.js';
import { error } from '@sveltejs/kit';
import { moachBaseKey } from '$lib/stores/moachRealtime.js';
import { readToolset } from '$lib/server/plugins/installs';
import { readRikmaLinks } from '$lib/server/links/rikmaLinks';
import { rtKey } from '$lib/realtime/scopes';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ params, fetch, depends }) => {
  const { projectId } = params;
  // The moach realtime adapter re-reads `base` through this ($lib/realtime/adapters/moach.ts).
  depends(moachBaseKey(projectId));
  // A link is a row of the shared library, which announces itself as a doc.
  depends(rtKey('doc:*'));

  const asService = (qid: string, vars: Record<string, unknown>) => sendToSer(vars, qid, 0, 0, true, fetch);

  // Which tools this rikma has (PLAN_PLUGINS) and the links it named are read
  // beside it: neither throws, and nothing of them leaves this load for anyone
  // the checks below refuse.
  const [res, toolset, rikmaLinks]: [any, Awaited<ReturnType<typeof readToolset>>, Awaited<ReturnType<typeof readRikmaLinks>>] =
    await Promise.all([
      sendToSer({ pid: projectId }, 'getProjectBaseInfoWithAuth', 0, 0, false, fetch),
      readToolset(asService, projectId, { fresh: true }),
      readRikmaLinks(asService, projectId, 'members')
    ]);

  // Every moach tab runs this on a direct load or a reload (client navigation
  // between tabs does not), so a Strapi timeout here used to read as "this
  // rikma does not exist" on exactly the page the member refreshed.
  if (hasNoAnswer(res)) backendUnavailable();

  const me = res.data.me;
  const projectData = res.data.project?.data;

  if (!me?.id) {
    throw error(401, 'Unauthorized', { code: 'auth' });
  }
  if (!projectData) {
    throw error(404, 'Project not found');
  }

  const members: { id: string }[] = projectData.attributes?.user_1s?.data ?? [];
  const isMember = members.some((u) => u.id === String(me.id));

  if (!isMember) {
    throw error(403, 'Access denied: you are not a member of this project');
  }

  return {
    projectId,
    projectBase: projectData.attributes,
    uid: String(me.id),
    memberCount: members.length,
    // Members only ever see this (the 403 above): the vault's key guard needs
    // the member set before it accepts any key event (PLAN_RIKMA_SHARED_INFO §3.2).
    memberIds: members.map((u) => String(u.id)),
    toolset,
    /** Every link of the rikma, public or not. Null = could not be read. */
    rikmaLinks
  };
};
