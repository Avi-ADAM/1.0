import type { RequestHandler } from './$types';
import { decisionsPreflight, handleDecisionList, handleDecisionPost } from '$lib/server/apiPublic/decisionsApi';
import { errorResponse } from '$lib/server/apiPublic/http.js';
import { resolveRikmaFromPath } from '$lib/server/apiPublic/rikmaPath.js';
import { strapiRun } from '$lib/server/apiPublic/catalog.js';

/** A connected site, or a tool of the rikma, asks the rikma and hears what it decided (docs/HOWTO_CONNECT_SITE.md). */
const at =
  (handle: typeof handleDecisionPost): RequestHandler =>
  async ({ params, request, fetch }) => {
    const resolved = await resolveRikmaFromPath(params.rikma!, strapiRun(fetch), { move: false });
    if (resolved.kind !== 'ok') return errorResponse(404, 'RIKMA_NOT_FOUND', 'No such rikma');
    return handle({ request, fetch, projectId: resolved.projectId });
  };

export const POST = at(handleDecisionPost);
export const GET = at(handleDecisionList);
export const OPTIONS: RequestHandler = async ({ request }) => decisionsPreflight(request);
