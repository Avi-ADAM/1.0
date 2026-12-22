/**
 * One store plugin: what it adds, and where it stands in each of the member's
 * rikmas. Public: a guest reads the same page, with the way in instead of the list.
 */
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { sendToSer } from '$lib/send/sendToSer.js';
import { rtKey } from '$lib/realtime/scopes.js';
import { builtinPlugin, isStorePlugin } from '$lib/plugins/builtin';
import { readStoreRikmas } from '$lib/server/plugins/store';

export const load: PageServerLoad = async ({ params, fetch, parent, depends }) => {
  if (!isStorePlugin(params.key)) error(404, 'No such plugin');
  depends(rtKey('project:*'));
  const { uid } = await parent();
  const plugin = builtinPlugin(params.key)!;
  return {
    key: plugin.key,
    tool: plugin.tools[0],
    listing: plugin.store!,
    agentTools: plugin.mcpTools?.length ?? 0,
    rikmas: uid ? await readStoreRikmas((qid, vars) => sendToSer(vars, qid, 0, 0, true, fetch), String(uid)) : null
  };
};
