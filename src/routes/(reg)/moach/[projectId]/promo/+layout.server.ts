/**
 * The promo tracker (a store plugin, docs/inprogress/PLAN_PLUGINS.md): everything
 * it keeps in this rikma, read once for all of its screens. The moach layout has
 * already refused anyone who is not a member: `await parent()` first.
 */
import type { LayoutServerLoad } from './$types';
import { sendToSer } from '$lib/send/sendToSer.js';
import { rtKey } from '$lib/realtime/scopes.js';
import { hostedKey } from '$lib/plugins/hosted/scope';
import { listQuestions, questionView, rikmaOf, type QuestionView } from '$lib/server/decision/question';
import { readHosted } from '$lib/server/plugins/hosted';
import { youtubeKey } from '$lib/server/plugins/youtube';
import { PROMO_KEY, promoData, promoPlugin } from '$lib/plugins/hosted/promo/plugin';

export const load: LayoutServerLoad = async ({ params, fetch, parent, depends }) => {
  await parent();
  depends(hostedKey(params.projectId, PROMO_KEY));
  // A member votes on an item: what is shown of it moves too.
  depends(rtKey('decision:decision:*'));
  const run = (qid: string, vars: Record<string, unknown>) => sendToSer(vars, qid, 0, 0, true, fetch);
  const pid = params.projectId;
  const [all, asked] = await Promise.all([
    readHosted(run, pid, promoPlugin).catch((e) => {
      console.warn('[promo] records unreadable:', e?.message);
      return null;
    }),
    Promise.all([listQuestions(run, pid, { kind: 'plugin', key: PROMO_KEY }), rikmaOf(run, pid)]).catch((e) => {
      console.warn('[promo] decisions unreadable:', e?.message);
      return null;
    })
  ]);
  // The latest word on each item; the list is newest first.
  const decisions: Record<string, QuestionView> = {};
  for (const row of asked?.[0].rows ?? []) {
    const view = questionView(row, asked![1]?.memberIds ?? [], pid);
    if (view.externalId) decisions[view.externalId] ??= view;
  }
  return { promo: promoData(all ?? {}), readable: all !== null, youtube: !!youtubeKey(), decisions, canDecide: asked !== null };
};
