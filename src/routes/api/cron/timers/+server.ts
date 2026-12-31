/**
 * GET /api/cron/timers   (x-cron-secret header or ?key=<CRON_SECRET>)
 *
 * Asks "still working?" about a timer that has been running for hours, and sets
 * the clock that stops it when nobody answers ($lib/server/timers/forgotten.ts).
 * The stop itself is the timegrama's. Schedule it every 5 minutes; a timer that
 * was asked about is not asked again. Fails closed: it writes to people.
 */
import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import type { RequestHandler } from './$types';
import { checkCron } from '$lib/server/cronAuth.js';
import { execFromAdmin } from '$lib/server/archive/exec.js';
import { SendToAdmin } from '$lib/server/sendToAdmin.js';
import { askForgottenTimers, forgottenTimersOn } from '$lib/server/timers/forgotten';
import { forgottenTimerReach } from '$lib/server/timers/forgottenReach';

export const GET: RequestHandler = async ({ request, url, fetch }) => {
  const auth = checkCron(request, url, { required: true });
  if (!auth.ok) return json({ error: auth.error }, { status: auth.status });
  if (!forgottenTimersOn()) return json({ skipped: true });

  try {
    const report = await askForgottenTimers({
      exec: execFromAdmin(SendToAdmin, env.ADMINMONTHER ?? ''),
      ...forgottenTimerReach(fetch)
    });
    console.log(
      `[cron/timers] running ${report.running}, asked ${report.asked.length}, stopped ${report.stopped.length}, errors ${report.errors.length}`
    );
    return json(report);
  } catch (e) {
    console.error('[cron/timers] run failed:', e);
    return json({ error: (e as Error).message }, { status: 500 });
  }
};
