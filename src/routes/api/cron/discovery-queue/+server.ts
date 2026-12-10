/**
 * GET /api/cron/discovery-queue    (x-cron-secret header or ?key=<CRON_SECRET>)
 *
 * Delivers member invitations that waited for the recipient's weekly cap
 * ($lib/server/discovery/queue.ts). Each one is checked again before it goes;
 * what can no longer go expires. Answers counts only.
 */
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { checkCron } from '$lib/server/cronAuth.js';
import { strapiExec } from '$lib/server/opportunities/strapi';
import { deliverQueuedInvites } from '$lib/server/discovery/queue';
import { discoveryEngine } from '$lib/server/discovery/engine';

export const GET: RequestHandler = async ({ request, url, fetch }) => {
  const auth = checkCron(request, url, { required: true });
  if (!auth.ok) return json({ error: auth.error }, { status: auth.status });

  const report = await deliverQueuedInvites(strapiExec(fetch), (r) => discoveryEngine(fetch, r.lang));
  if (!report.ready) return json({ skipped: 'outreach not deployed' });
  console.log('[discovery-queue]', JSON.stringify(report));
  return json(report);
};
