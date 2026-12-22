/**
 * declineAskmRequest — a rikma of one declines a resource offered by someone
 * from outside (docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md N5).
 *
 * While no member has backed the offer this plain "no" stays. Once the member
 * said yes to it or countered it (counterOnAskm), it is answered with another
 * version or a talk, and this refuses ($lib/nego/outsiderNo).
 */
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { ActionError } from '../errors.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';
import { memberBacked, MEMBER_BACKED_MESSAGE } from '$lib/nego/outsiderNo';

const declineAskmRequestHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const { askmId, existingVotes = [] } = params;

  const read = await strapi.execute('getAskmForFinalize', { id: String(askmId) }, context.jwt, context.fetch);
  const askm = read?.data?.askm?.data?.attributes;
  if (!askm) throw new ActionError('NOT_FOUND', 'Offer not found');
  if (String(askm.project?.data?.id ?? '') !== String(params.projectId)) {
    throw new ActionError('NOT_FOUND', 'The offer is not of this rikma');
  }
  const backed = memberBacked({
    vots: askm.vots ?? [],
    memberIds: (askm.project?.data?.attributes?.user_1s?.data ?? []).map((u: any) => String(u.id)),
    rounds: askm.nego_mashes?.data ?? [],
    outsiderId: askm.users_permissions_user?.data?.id ?? null
  });
  if (backed) throw new ActionError('CONFLICT', MEMBER_BACKED_MESSAGE);

  const existingVots = existingVotes.map((v: any) => ({
    what: v.what ?? true,
    users_permissions_user:
      v.users_permissions_user?.data?.id ?? v.users_permissions_user?.id ?? v.users_permissions_user,
  }));
  const allVots = [...existingVots, { what: false, users_permissions_user: context.userId }];

  await strapi.execute('132archiveAskmWithVotes', { id: askmId, vots: allVots }, context.jwt, context.fetch);

  return {
    data: { askmId },
    updateStrategy: { type: 'none' },
  };
};

export const declineAskmRequestConfig: ActionConfig = {
  key: 'declineAskmRequest',
  description: 'Decline a resource-share request (Askm): archives Askm with a false vote from the current user.',
  graphqlOperation: declineAskmRequestHandler,

  paramSchema: {
    askmId: { type: 'string', required: true },
    projectId: { type: 'string', required: true },
    existingVotes: { type: 'array', required: false },
  },

  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Must be a project member to decline a resource request'
    }
  ],

  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p) =>
      scopeList([scope('project', p.projectId), decisionScope('askm', p.askmId)]),
  },
};
