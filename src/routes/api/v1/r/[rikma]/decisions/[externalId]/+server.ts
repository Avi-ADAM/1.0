import type { RequestHandler } from './$types';
import { decisionsPreflight, handleDecisionGet } from '$lib/server/apiPublic/decisionsApi';
import { errorResponse } from '$lib/server/apiPublic/http.js';
import { resolveRikmaFromPath } from '$lib/server/apiPublic/rikmaPath.js';
import { strapiRun } from '$lib/server/apiPublic/catalog.js';

/** Where one question stands: the version on the table and its votes, or what the rikma decided. */
export const GET: RequestHandler = async ({ params, request, fetch }) => {
  const resolved = await resolveRikmaFromPath(params.rikma, strapiRun(fetch), { move: false });
  if (resolved.kind !== 'ok') return errorResponse(404, 'RIKMA_NOT_FOUND', 'No such rikma');
  return handleDecisionGet({ request, fetch, projectId: resolved.projectId, externalId: params.externalId });
};

export const OPTIONS: RequestHandler = async ({ request }) => decisionsPreflight(request);
