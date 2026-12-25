/**
 * Action: getRikmaMissing (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md §7.2)
 *
 * Read-only. How much of everything a rikma's partners brought is not covered
 * yet, as one sum: what a new mission or resource will be covered together
 * with. For whoever weighs joining, so open to any member of the site, like the
 * `getProjectValueSummary` it is shown next to; it says nothing of any one
 * partner. `null`: the rikma divides by the shares alone.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { coverTotals } from '$lib/server/haluka/coverFirst';
import { runAs } from '$lib/server/haluka/splitSchedule';

const handler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const totals = await coverTotals(runAs(strapi, context.fetch), String(params.projectId));
  return { data: { missing: totals?.missing ?? null }, updateStrategy: { type: 'none' } };
};

export const getRikmaMissingConfig: ActionConfig = {
  key: 'getRikmaMissing',
  description: 'How much of everything brought to a rikma is not covered yet, as one sum, for the forecast of an open mission or resource.',
  graphqlOperation: handler,
  paramSchema: { projectId: { type: 'string', required: true } },
  authRules: [{ type: 'jwt', errorMessage: 'Must be authenticated' }],
  updateStrategy: { type: 'none' }
};
