// F3 batch 2 — the finish/hours approvals this rikma already closed, for the
// lazy mission.approve signer ($lib/server/consent/approvalsMatured).
// Read-only and advisory, like the splits, settings and timer exports.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { adminToken, strapiGet } from '$lib/server/consent/strapiRest';
import { membersFromProject, projectMembersQuery } from '$lib/server/consent/splitsMatured';
import {
  approvalsMaturedQuery,
  maturedApprovalsFromRest,
  reportedHoursFromRest,
  reportedHoursQuery
} from '$lib/server/consent/approvalsMatured';

// `?reported=1` — instead, the caller's own hour reports, for the device that signs
// the yes of a report made from Telegram or by an agent.
export const GET: RequestHandler = async ({ params, locals, url }) => {
  if (!locals.uid) throw error(401, 'Unauthorized');
  const projectId = params.projectId;
  if (!projectId || !/^\d+$/.test(projectId)) throw error(400, 'bad projectId');
  if (!adminToken()) throw error(503, 'mirror credentials not configured');

  const reported = url.searchParams.get('reported') === '1';
  const [approvals, project] = await Promise.all([
    strapiGet(reported ? reportedHoursQuery(projectId, String(locals.uid)) : approvalsMaturedQuery(projectId)),
    strapiGet(projectMembersQuery(projectId))
  ]);
  // Only a member signs for a rikma — and only a member needs the list.
  const members = membersFromProject(project);
  if (!members.includes(String(locals.uid))) throw error(403, 'not a member of this rikma');

  return json({
    ok: true,
    projectId,
    matured: reported ? reportedHoursFromRest(approvals, Date.now()) : maturedApprovalsFromRest(approvals, members)
  });
};
