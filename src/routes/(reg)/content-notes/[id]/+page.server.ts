/**
 * What somebody who wrote something sees when it was reported (docs/inprogress/PLAN_REPORTS.md
 * §6.2): which words, why, what is proposed, until when, and a place to answer. Never who
 * reported, how many did, or what they wrote.
 */
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { strapiClient } from '$lib/server/actions/index.js';
import { answer, foundBy, hiddenByAi, openedByScan, readCase, save, waitsForPerson, type CaseRow } from '$lib/server/report/content';
import { pageOf, type Run } from '$lib/server/report/items';
import { contentReportsOpen } from '$lib/server/report/open';
import { tellTeam } from '$lib/server/report/telegram';

async function open(id: string, uid: string, run: Run): Promise<CaseRow> {
  if (!contentReportsOpen() || !uid || !/^\d{1,9}$/.test(id)) error(404, 'Not found');
  const row = await readCase(id, run);
  const c = row?.attributes;
  // A report nobody wrote to them about is not theirs to know of.
  const told = c && (c.held || (c.log ?? []).some((l) => ['talk', 'hold', 'aiHold', 'scanHold', 'silence', 'hide'].includes(l.did)));
  if (!row || !told || !(c.authors ?? []).includes(uid)) error(404, 'Not found');
  return row;
}

export const load: PageServerLoad = async ({ params, locals, fetch }) => {
  const uid = locals.uid ? String(locals.uid) : '';
  const row = await open(params.id, uid, (qid, vars) => strapiClient.execute(qid, vars, undefined, fetch));
  const c = row.attributes;
  return {
    note: {
      id: row.id,
      name: c.copy?.name ?? '',
      text: c.copy?.text ?? '',
      type: c.itemType,
      page: pageOf(c.itemType, c.itemId) ?? '',
      reason: c.reason,
      status: c.status,
      outcome: c.outcome ?? null,
      held: c.held === true,
      /** Hidden by the automatic check, and what it found. Until a person decides. */
      checked: waitsForPerson(c) ? foundBy(c) : null,
      /** From the check at publishing: nobody reported it, and this is why the check hid it. */
      scanned: openedByScan(c),
      why: hiddenByAi(c)?.why ?? '',
      heldUntil: c.status === 'closed' ? '' : (c.heldUntil ?? ''),
      answerUntil: c.answerUntil ?? '',
      mayAnswer: answer(c, uid, 'x', new Date()) !== null,
      // What was said to them, and what they or their partners said back.
      talk: (c.log ?? [])
        .filter((l) => l.words && (l.did === 'talk' || l.did === 'answer'))
        .map((l) => ({ at: l.at, words: l.words ?? '', mine: l.did === 'answer' }))
    }
  };
};

export const actions: Actions = {
  default: async ({ params, locals, request, fetch: eventFetch }) => {
    const uid = locals.uid ? String(locals.uid) : '';
    const run: Run = (qid, vars) => strapiClient.execute(qid, vars, undefined, eventFetch);
    const row = await open(params.id, uid, run);
    const words = String((await request.formData()).get('words') ?? '').trim().slice(0, 3000);
    if (!words) return fail(400, { problem: 'needWords' });
    const patch = answer(row.attributes, uid, words, new Date());
    if (!patch) return fail(409, { problem: 'over' });
    try {
      await save(row, patch, run);
    } catch (e) {
      console.error('[content note] answer not saved', e);
      return fail(502, { problem: 'failed', words });
    }
    // Telegram hears that there is an answer, not what it says.
    await tellTeam(`💬 תשובה לדיווח על תוכן #${row.id}\nhttps://www.1lev1.com/reports/content/${row.id}`);
    return { sent: true };
  }
};
