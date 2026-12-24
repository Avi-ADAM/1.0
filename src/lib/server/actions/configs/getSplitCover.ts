/**
 * Action: getSplitCover (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md §7.1)
 *
 * Read-only. What the split screens cannot work out from the rikma's books they
 * already have: how much of what each one brought earlier splits covered, what
 * a standing proposal wrote down, and the hours still waiting for approval.
 *
 * `covered: null` says "divide by the shares alone": the rule is off, the rikma
 * has no opening point yet, or the proposal was opened before the rule.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { coverOf, hoursWaiting } from '$lib/server/haluka/coverFirst';
import { runAs } from '$lib/server/haluka/splitSchedule';

const handler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const projectId = String(params.projectId);
  const tosplitId = params.tosplitId ? String(params.tosplitId) : null;
  // As the service: membership was checked by the rule below, and only this rikma's splits are read.
  const run = runAs(strapi, context.fetch);
  const { covered, cover } = await coverOf(run, projectId, tosplitId);
  // Said before a split is proposed; a standing one is already on the table.
  const waiting = covered && !tosplitId ? await hoursWaiting(run, projectId) : [];
  return { data: { covered, cover, waiting }, updateStrategy: { type: 'none' } };
};

export const getSplitCoverConfig: ActionConfig = {
  key: 'getSplitCover',
  description: 'What earlier splits of a rikma covered for each partner, for the split screen, the sales page and the vote card.',
  graphqlOperation: handler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    tosplitId: { type: 'string', required: false, description: 'A standing proposal of this rikma' }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated to read a split' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId', orStakeSigner: true },
      errorMessage: 'Must be a member of the rikma to read its splits'
    }
  ],
  updateStrategy: { type: 'none' }
};
