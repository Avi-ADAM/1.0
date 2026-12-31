/**
 * GET /api/cron/reports?key=<CRON_SECRET>   (or the x-cron-secret header)
 *
 * Adds the server's lines to new error reports and deletes what was attached to old ones
 * ($lib/server/report/upkeep.ts, docs/inprogress/PLAN_REPORTS.md §4.3, D-R6). For reports about
 * content, goes on with the one pass over what was already published ($lib/server/report/past.ts), and
 * does what a clock ran out for ($lib/server/report/content.ts, D-R3).
 */
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { checkCron } from '$lib/server/cronAuth.js';
import { strapiClient } from '$lib/server/actions/index.js';
import { reportsUpkeep } from '$lib/server/report/upkeep';
import { contentUpkeep, remindOfWaiting } from '$lib/server/report/content';
import { contentReportsOpen } from '$lib/server/report/open';
import { startPast } from '$lib/server/report/past';
import { tellTeam } from '$lib/server/report/telegram';
import { senders, teller } from '$lib/server/report/tell';

export const GET: RequestHandler = async ({ request, url, fetch }) => {
  const auth = checkCron(request, url, { required: true });
  if (!auth.ok) return json({ error: auth.error }, { status: auth.status });
  const run = (qid: string, vars: Record<string, unknown>) => strapiClient.execute(qid, vars, undefined, fetch);
  const done = await reportsUpkeep(run);
  console.log(`[cron/reports] lines added to ${done.filled}, attachments deleted from ${done.cleared}`);
  if (!contentReportsOpen()) return json(done);
  const content = await contentUpkeep(run, teller(run, senders(fetch)));
  console.log(`[cron/reports] content: ${content.hidden} hidden, ${content.released} shown again`);
  await remindOfWaiting(run, tellTeam).catch((e) => console.error('[cron/reports] what waits was not read', e));
  // Not waited for: it asks the AI slowly, for up to twenty minutes.
  const past = startPast(fetch);
  return json({ ...done, content, past });
};
