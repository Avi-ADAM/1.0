// Every row that gives this rikma value, for the device that keeps the value
// ledger on the chain ($lib/consent/specs/ledgerLazy). Read-only; members only.
// `?matured=1` — instead, the resources and stipends the rikma's clock closed, for the
// device that signs the silence (planSilentValueSigns).

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { adminToken, strapiGet } from '$lib/server/consent/strapiRest';
import { membersFromProject, projectMembersQuery } from '$lib/server/consent/splitsMatured';
import { fetchValueRows, valueSources } from '$lib/server/consent/valueExport';
import { silentResourcesQuery, silentStipendsQuery, silentValueRows } from '$lib/server/consent/valueMatured';
import { relayDenial } from '$lib/server/relay/access';
import { spaceIdForProject } from '$lib/space/protocol';

export const GET: RequestHandler = async ({ params, locals, fetch, url }) => {
  const projectId = params.projectId;
  if (!projectId || !/^\d+$/.test(projectId)) throw error(400, 'bad projectId');
  const denied = await relayDenial(spaceIdForProject(projectId), locals.uid, fetch);
  if (denied) throw error(denied.status, denied.message);
  if (!adminToken()) throw error(503, 'mirror credentials not configured');

  if (url.searchParams.get('matured') === '1') {
    const [resources, stipends, project] = await Promise.all(
      [silentResourcesQuery, silentStipendsQuery, projectMembersQuery].map((query) => strapiGet(query(projectId)))
    );
    return json({ ok: true, projectId, matured: silentValueRows(resources, stipends, membersFromProject(project)) });
  }
  return json({ ok: true, projectId, sources: valueSources(await fetchValueRows(projectId, strapiGet)) });
};
