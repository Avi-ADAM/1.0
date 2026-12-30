/** One content report, and what can be decided about it (docs/inprogress/PLAN_REPORTS.md §6.2). */
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { ContentType } from '$lib/report/targets.js';
import { log } from '$lib/server/log.js';
import { strapiClient } from '$lib/server/actions/index.js';
import { handlerIds, mayHandleReports } from '$lib/server/report/access';
import { act, canHide, canKeepHidden, canTalk, DECISIONS, joinedTo, mayDecide, openedByScan, readCase, waitsForPerson, type Decision } from '$lib/server/report/content';
import { pageOf } from '$lib/server/report/items';
import { contentReportsOpen } from '$lib/server/report/open';
import { scanSoon } from '$lib/server/report/published';
import { senders, teller } from '$lib/server/report/tell';

type Event = { params: { id: string }; locals: App.Locals; cookies: import('@sveltejs/kit').Cookies; fetch: typeof fetch };

async function open({ params, locals, cookies, fetch }: Event) {
  const uid = locals.uid ? String(locals.uid) : '';
  if (!contentReportsOpen() || !/^\d{1,9}$/.test(params.id)) error(404, 'Not found');
  if (!(await mayHandleReports(uid, cookies.get('jwt'), fetch, strapiClient))) error(404, 'Not found');
  const run = (qid: string, vars: Record<string, unknown>) => strapiClient.execute(qid, vars, undefined, fetch);
  const row = await readCase(params.id, run);
  if (!row) error(404, 'Not found');
  return { uid, run, row, mayAct: mayDecide(uid, row.attributes, handlerIds()) };
}

export const load: PageServerLoad = async (event) => {
  const { uid, run, row, mayAct } = await open(event);
  log.info('content report opened', { reportId: row.id, userId: uid });
  const c = row.attributes;
  const joined = await joinedTo(row.id, run);
  return {
    mayAct,
    report: {
      id: row.id,
      type: c.itemType,
      page: pageOf(c.itemType, c.itemId) ?? c.page ?? '',
      copy: c.copy ?? null,
      status: c.status,
      outcome: c.outcome ?? null,
      held: c.held === true,
      heldUntil: c.heldUntil ?? '',
      waits: waitsForPerson(c),
      answerUntil: c.answerUntil ?? '',
      canHide: canHide(c),
      canKeepHidden: canKeepHidden(c),
      canTalk: canTalk(c) && c.status !== 'closed',
      log: c.log ?? []
    },
    // Who reported stays with the reports: it matters when the same person reports again and again.
    reports: [row, ...joined].map(({ id, attributes: r }) => ({
      id,
      reason: r.reason,
      words: r.words ?? '',
      inImage: r.inImage === true,
      by: r.reporterId ?? '',
      scan: openedByScan(r),
      at: r.createdAt ?? '',
      // The words as they were when each report was sent, where they changed since the first.
      changed: r.copy && c.copy && r.copy.text !== c.copy.text ? r.copy.text : ''
    }))
  };
};

export const actions: Actions = {
  default: async (event) => {
    const { uid, run, row, mayAct } = await open(event);
    if (!mayAct) return fail(403, { problem: 'own' });
    const form = await event.request.formData();
    const did = String(form.get('did') ?? '') as Decision;
    const words = String(form.get('words') ?? '').trim().slice(0, 3000);
    if (!DECISIONS.includes(did)) return fail(400, { problem: 'failed' });
    if (did === 'talk' && !words) return fail(400, { problem: 'needWords' });
    try {
      if (!(await act(row, did, uid, words, run, teller(run, senders(event.fetch))))) return fail(409, { problem: 'changed' });
    } catch (e) {
      console.error('[content report] decision not written', e);
      return fail(502, { problem: 'failed' });
    }
    // Shown again, maybe not with the words that were decided about: only what changed since is read.
    const { itemType, itemId } = row.attributes;
    if ((did === 'fine' || did === 'changed') && canHide(row.attributes)) scanSoon({ type: itemType as ContentType, id: itemId }, null, event.fetch);
    log.info('content report decided', { reportId: row.id, userId: uid, did });
    return { done: did };
  }
};
