/**
 * Action: proposeDelivery — what arrived of a one-off resource (`$lib/resources/delivery`).
 *
 * Whoever brings it says "I brought it", all or part; anyone who saw something else says
 * what did arrive and what becomes of the rest. Proposing a version is signing it: the
 * round goes up, the clock starts again, and everyone else is asked. Before anything was
 * brought, a member may only propose to look for somebody else, so a giver who went
 * silent does not hold the need forever.
 */
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { putVersion } from '$lib/server/resources/delivery';
import { deliveryDeps, settledNotice, tellDelivery, versionNotice } from '$lib/server/resources/deliveryNotices';
import { decisionScope, scope, scopeList } from '$lib/realtime/scopes.js';

const handler: ActionExecutionHandler = async (params, context, { strapi, notifier }) => {
  const me = String(context.userId);
  const deps = deliveryDeps({ strapi: strapi as any, exec: execFromContext(context), notifier, context });
  const r = await putVersion(deps, {
    maapId: String(params.askId),
    projectId: String(params.projectId),
    me,
    amount: params.amount,
    rest: params.rest,
    note: params.note,
    order: params.order
  });
  void tellDelivery(notifier, context, r.loaded, r.outcome ? settledNotice(r.loaded, r.outcome, false) : versionNotice(r.loaded, me, r.by, r.first));
  return {
    data: {
      askId: String(params.askId),
      order: r.order,
      terms: r.terms,
      deadline: r.deadline,
      consensus: r.outcome !== null,
      openMashaabimId: r.outcome?.openMashaabimId ?? null
    },
    updateStrategy: { type: 'fullRefresh' }
  };
};

export const proposeDeliveryConfig: ActionConfig = {
  key: 'proposeDelivery',
  description:
    'Say what arrived of a one-off resource: amount (units, periods or value, 0 = nothing) and, when it is not all, what becomes of the rest: more (the same person will bring it), other (look for someone else), none (not needed). Opens a new round everyone signs; silence through the restime approves it.',
  graphqlOperation: handler,
  paramSchema: {
    askId: { type: 'string', required: true, description: 'ID of the acceptance Maap' },
    projectId: { type: 'string', required: true, description: 'The rikma' },
    amount: { type: 'number', required: true, description: 'How much arrived, in the measure of the resource' },
    rest: { type: 'string', required: false, description: 'more | other | none; required when not all of it arrived' },
    note: { type: 'string', required: false, description: 'Why; required when not all of it arrived' },
    order: { type: 'number', required: false, description: 'The round that was shown; refused when another one stands' }
  },
  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId', orStakeSigner: true },
      errorMessage: 'Only a signer of this rikma can say what arrived'
    }
  ],
  updateStrategy: { type: 'none' },
  realtime: {
    scopes: (p, r) =>
      scopeList([scope('project', p.projectId), decisionScope('maap', p.askId), scope('resource', r?.data?.openMashaabimId)])
  }
};
