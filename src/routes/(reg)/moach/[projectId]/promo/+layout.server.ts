/**
 * The promo tracker (a store plugin, docs/inprogress/PLAN_PLUGINS.md): everything
 * it keeps in this rikma, read once for all of its screens. The moach layout has
 * already refused anyone who is not a member: `await parent()` first.
 */
import type { LayoutServerLoad } from './$types';
import { sendToSer } from '$lib/send/sendToSer.js';
import { hostedKey } from '$lib/plugins/hosted/scope';
import { readHosted } from '$lib/server/plugins/hosted';
import { youtubeKey } from '$lib/server/plugins/youtube';
import { PROMO_KEY, promoData, promoPlugin } from '$lib/plugins/hosted/promo/plugin';

export const load: LayoutServerLoad = async ({ params, fetch, parent, depends }) => {
  await parent();
  depends(hostedKey(params.projectId, PROMO_KEY));
  const run = (qid: string, vars: Record<string, unknown>) => sendToSer(vars, qid, 0, 0, true, fetch);
  const all = await readHosted(run, params.projectId, promoPlugin).catch((e) => {
    console.warn('[promo] records unreadable:', e?.message);
    return null;
  });
  return { promo: promoData(all ?? {}), readable: all !== null, youtube: !!youtubeKey() };
};
