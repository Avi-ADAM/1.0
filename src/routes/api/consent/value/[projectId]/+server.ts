// Every row that gives this rikma value (`sources`) and every line of money that is still
// in someone's hands (`held`), for the device that keeps the ledger on the chain
// ($lib/consent/specs/ledgerLazy). Read-only; members only.
// `?matured=1` — instead, the resources and stipends the rikma's clock closed, for the
// device that signs the silence (planSilentValueSigns).

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { adminToken, strapiGet } from '$lib/server/consent/strapiRest';
import { membersFromProject, projectMembersQuery } from '$lib/server/consent/splitsMatured';
import { heldBooks, heldSources } from '$lib/consent/heldSources';
import { valueSources } from '$lib/consent/ledgerRows';
import type { ValueSourceRow } from '$lib/consent/specs/ledgerLazy';
import { fetchHeldRows } from '$lib/server/consent/heldExport';
import { fetchValueRows } from '$lib/server/consent/valueExport';
import { silentResourcesQuery, silentStipendsQuery, silentValueRows } from '$lib/server/consent/valueMatured';
import { relayDenial } from '$lib/server/relay/access';
import { spaceIdForProject } from '$lib/space/protocol';

/** The held book, or null when it could not be read whole: the value rows are still good without it. */
async function heldRows(projectId: string): Promise<ValueSourceRow[] | null> {
  try {
    const rows = await fetchHeldRows(projectId, strapiGet);
    const { gaps } = heldBooks(rows);
    if (gaps.length) console.warn(`[held-books] rikma ${projectId}: splits that do not add up: ${gaps.map((g) => g.split).join(', ')}`);
    return heldSources(rows);
  } catch (e) {
    console.error(`[held-books] rikma ${projectId} unreadable:`, e);
    return null;
  }
}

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
  const [value, held] = await Promise.all([fetchValueRows(projectId, strapiGet), heldRows(projectId)]);
  return json({ ok: true, projectId, sources: valueSources(value), ...(held ? { held } : {}) });
};
