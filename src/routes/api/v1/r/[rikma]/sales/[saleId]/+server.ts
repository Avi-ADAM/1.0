import type { RequestHandler } from './$types';
import { handleSaleTag } from '$lib/server/apiPublic/writeApi.js';
import { errorResponse } from '$lib/server/apiPublic/http.js';
import { resolveRikmaFromPath } from '$lib/server/apiPublic/rikmaPath.js';
import { strapiRun } from '$lib/server/apiPublic/catalog.js';

/**
 * `PATCH /api/v1/r/{rikma}/sales/{saleId}` — `{ "customerRef": "u_42" }` says
 * whose payment an existing sale was; `null` removes the tag
 * (PLAN_EXTERNAL_SUBSCRIPTIONS S6). Scope `sales:report` or `orders:create`,
 * server-side only. Bookkeeping: the amount, holder and split never move.
 */
export const PATCH: RequestHandler = async ({ params, request, fetch }) => {
  const resolved = await resolveRikmaFromPath(params.rikma, strapiRun(fetch), {
    move: false
  });
  if (resolved.kind !== 'ok') {
    return errorResponse(404, 'RIKMA_NOT_FOUND', 'No such rikma');
  }
  return handleSaleTag({
    request,
    fetch,
    saleId: params.saleId,
    pathProjectId: resolved.projectId
  });
};
