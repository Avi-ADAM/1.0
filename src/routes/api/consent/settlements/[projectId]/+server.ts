// Every split phase of a rikma that moved money, for the device that signs the
// ones the chain is missing ($lib/consent/specs/settleLazy). Read-only, and the
// same rows the balance comparison sums, so the two sides cannot disagree.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { adminToken, strapiGet } from '$lib/server/consent/strapiRest';
import { fetchRikmaSplitRows, settledPhases } from '$lib/server/consent/rikmaBalancesExport';
import { relayDenial } from '$lib/server/relay/access';
import { spaceIdForProject } from '$lib/space/protocol';

export const GET: RequestHandler = async ({ params, locals, fetch }) => {
  const projectId = params.projectId;
  if (!projectId || !/^\d+$/.test(projectId)) throw error(400, 'bad projectId');
  const denied = await relayDenial(spaceIdForProject(projectId), locals.uid, fetch);
  if (denied) throw error(denied.status, denied.message);
  if (!adminToken()) throw error(503, 'mirror credentials not configured');

  return json({ ok: true, projectId, settled: settledPhases(await fetchRikmaSplitRows(projectId, strapiGet)) });
};
