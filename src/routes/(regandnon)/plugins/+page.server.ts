/**
 * The plugin store (docs/inprogress/PLAN_PLUGINS.md): what a rikma can add.
 * The store's own plugins are in the code ($lib/plugins/builtin); the ones that
 * run on somebody else's address come from the shared catalog.
 */
import type { PageServerLoad } from './$types';
import { sendToSer } from '$lib/send/sendToSer.js';
import { readCatalog } from '$lib/server/plugins/catalog';

export const load: PageServerLoad = async ({ fetch }) => {
  const catalog = await readCatalog((qid, vars) => sendToSer(vars, qid, 0, 0, true, fetch));
  return {
    outside: (catalog ?? [])
      .filter((c) => c.state === 'active')
      .map(({ key, name, description, page, icon, source }) => ({ key, name, description, page, icon, source }))
  };
};
