/**
 * GET /api/cron/reports?key=<CRON_SECRET>   (or the x-cron-secret header)
 *
 * Adds the server's lines to new error reports and deletes what was attached to old ones
 * ($lib/server/report/upkeep.ts, docs/inprogress/PLAN_REPORTS.md §4.3, D-R6).
 */
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { checkCron } from '$lib/server/cronAuth.js';
import { strapiClient } from '$lib/server/actions/index.js';
import { reportsUpkeep } from '$lib/server/report/upkeep';

export const GET: RequestHandler = async ({ request, url, fetch }) => {
  const auth = checkCron(request, url, { required: true });
  if (!auth.ok) return json({ error: auth.error }, { status: auth.status });
  const done = await reportsUpkeep((qid, vars) => strapiClient.execute(qid, vars, undefined, fetch));
  console.log(`[cron/reports] lines added to ${done.filled}, attachments deleted from ${done.cleared}`);
  return json(done);
};
