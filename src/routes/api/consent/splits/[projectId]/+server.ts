// F3 batch 1 — the profit splits this rikma already applied, for the lazy
// haluka.approve signer ($lib/server/consent/splitsMatured). Read-only and
// advisory, like the settings, timer and genesis exports beside it.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { adminToken, strapiGet } from '$lib/server/consent/strapiRest';
import {
  maturedSplitsFromRest,
  membersFromProject,
  splitsMaturedQuery,
  projectMembersQuery
} from '$lib/server/consent/splitsMatured';

export const GET: RequestHandler = async ({ params, locals }) => {
  if (!locals.uid) throw error(401, 'Unauthorized');
  const projectId = params.projectId;
  if (!projectId || !/^\d+$/.test(projectId)) throw error(400, 'bad projectId');
  if (!adminToken()) throw error(503, 'mirror credentials not configured');

  const [splits, project] = await Promise.all([
    strapiGet(splitsMaturedQuery(projectId)),
    strapiGet(projectMembersQuery(projectId))
  ]);
  // Only a member signs for a rikma — and only a member needs the list.
  const members = membersFromProject(project);
  if (!members.includes(String(locals.uid))) throw error(403, 'not a member of this rikma');

  return json({ ok: true, projectId, matured: maturedSplitsFromRest(splits, members) });
};
