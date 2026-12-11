/**
 * GET /api/cron/opportunity-precision    (x-cron-secret header or ?key=<CRON_SECRET>)
 *
 * The weekly precision report of the opportunity fit
 * ($lib/server/opportunities/precision.ts). Reads what members rated in the
 * last week and answers counts only; writes nothing, mails nobody. The report
 * is also logged, so the scheduler's log keeps the history.
 */
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { checkCron } from '$lib/server/cronAuth.js';
import { strapiExec } from '$lib/server/opportunities/strapi';
import { opportunitiesReady } from '$lib/server/opportunities/ingest';
import { runPrecisionReport } from '$lib/server/opportunities/precision';

export const GET: RequestHandler = async ({ request, url, fetch }) => {
  const auth = checkCron(request, url, { required: true });
  if (!auth.ok) return json({ error: auth.error }, { status: auth.status });

  const exec = strapiExec(fetch);
  if (!(await opportunitiesReady(exec))) return json({ skipped: 'opportunities not deployed' });

  const report = await runPrecisionReport(exec);
  console.log('[opportunity-precision]', JSON.stringify(report));
  return json(report);
};
