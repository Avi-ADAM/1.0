// F3 batch 2 — the finish/hours approvals this rikma already closed, for the
// lazy mission.approve signer ($lib/server/consent/approvalsMatured).
// Read-only and advisory, like the splits, settings and timer exports.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { adminToken, strapiGet } from '$lib/server/consent/strapiRest';
import { membersFromProject, projectMembersQuery } from '$lib/server/consent/splitsMatured';
import { approvalsMaturedQuery, maturedApprovalsFromRest } from '$lib/server/consent/approvalsMatured';

export const GET: RequestHandler = async ({ params, locals }) => {
  if (!locals.uid) throw error(401, 'Unauthorized');
  const projectId = params.projectId;
  if (!projectId || !/^\d+$/.test(projectId)) throw error(400, 'bad projectId');
  if (!adminToken()) throw error(503, 'mirror credentials not configured');

  const [approvals, project] = await Promise.all([
    strapiGet(approvalsMaturedQuery(projectId)),
    strapiGet(projectMembersQuery(projectId))
  ]);
  // Only a member signs for a rikma — and only a member needs the list.
  const members = membersFromProject(project);
  if (!members.includes(String(locals.uid))) throw error(403, 'not a member of this rikma');

  return json({ ok: true, projectId, matured: maturedApprovalsFromRest(approvals, members) });
};
