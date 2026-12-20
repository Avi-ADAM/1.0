// A2 batch 2 — Strapi's closed-interval totals for the timers the shadow
// panel is comparing ($lib/server/consent/timersExport). Read-only and
// advisory, like the genesis export beside it: it only feeds the comparison.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { adminToken, strapiGet } from '$lib/server/consent/strapiRest';
import { relayDenial } from '$lib/server/relay/access';
import { spaceIdForProject } from '$lib/space/protocol';
import { parseTimerIds, timersQuery, timerSnapshotsFromRest, timerTotalsFromRest } from '$lib/server/consent/timersExport';
import { readSettled } from '$lib/server/timers/settledRead';

export const GET: RequestHandler = async ({ params, url, locals, fetch }) => {
  if (!locals.uid) throw error(401, 'Unauthorized');
  const projectId = params.projectId;
  if (!projectId || !/^\d+$/.test(projectId)) throw error(400, 'bad projectId');
  const denied = await relayDenial(spaceIdForProject(projectId), locals.uid, fetch);
  if (denied) throw error(denied.status, denied.message);
  const ids = parseTimerIds(url.searchParams.get('ids'));
  if (ids.length === 0) return json({ ok: true, projectId, timers: [] });
  if (!adminToken()) throw error(503, 'mirror credentials not configured');

  // A timer still being written is left out: not compared now, rather than
  // reported as a difference that is gone a second later.
  const { value, unsettled } = await readSettled(
    () => strapiGet(timersQuery(projectId, ids)),
    timerSnapshotsFromRest
  );
  const timers = timerTotalsFromRest(value).filter((t) => !unsettled.has(t.id));
  return json({ ok: true, projectId, timers });
};
