// Every row that gives this rikma value, for the device that keeps the value
// ledger on the chain ($lib/consent/specs/ledgerLazy). Read-only; members only.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { adminToken, strapiGet } from '$lib/server/consent/strapiRest';
import { fetchValueRows, valueSources } from '$lib/server/consent/valueExport';
import { relayDenial } from '$lib/server/relay/access';
import { spaceIdForProject } from '$lib/space/protocol';

export const GET: RequestHandler = async ({ params, locals, fetch }) => {
  const projectId = params.projectId;
  if (!projectId || !/^\d+$/.test(projectId)) throw error(400, 'bad projectId');
  const denied = await relayDenial(spaceIdForProject(projectId), locals.uid, fetch);
  if (denied) throw error(denied.status, denied.message);
  if (!adminToken()) throw error(503, 'mirror credentials not configured');

  return json({ ok: true, projectId, sources: valueSources(await fetchValueRows(projectId, strapiGet)) });
};
