/**
 * declineMissionRequest — a rikma of one declines a candidate for its open
 * mission (docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md N5).
 *
 * The candidate is from outside. While no member has backed the candidacy
 * this plain "no" stays. Once the member said yes to it or countered it
 * (counterOnAsk), it is answered with another version or a talk, and this
 * refuses ($lib/nego/outsiderNo).
 */
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { ActionError } from '../errors.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { memberBacked, MEMBER_BACKED_MESSAGE } from '$lib/nego/outsiderNo';

const declineMissionRequestHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const { openMissionId, declinedUserId, askId } = params;

  const read = await strapi.execute('getAskNegoRounds', { id: String(askId) }, context.jwt, context.fetch);
  const ask = read?.data?.ask?.data?.attributes;
  if (!ask) throw new ActionError('NOT_FOUND', 'Candidacy not found');
  if (String(ask.project?.data?.id ?? '') !== String(params.projectId)) {
    throw new ActionError('NOT_FOUND', 'The candidacy is not of this rikma');
  }
  if (String(ask.users_permissions_user?.data?.id ?? '') !== String(declinedUserId)) {
    throw new ActionError('VALIDATION_FAILED', 'The candidacy is not of this candidate');
  }
  if (String(ask.open_mission?.data?.id ?? '') !== String(openMissionId)) {
    throw new ActionError('VALIDATION_FAILED', 'The candidacy is not for this mission');
  }
  const backed = memberBacked({
    vots: ask.vots ?? [],
    memberIds: (ask.project?.data?.attributes?.user_1s?.data ?? []).map((u: any) => String(u.id)),
    rounds: ask.negopendmissions?.data ?? [],
    outsiderId: declinedUserId
  });
  if (backed) throw new ActionError('CONFLICT', MEMBER_BACKED_MESSAGE);

  await strapi.execute(
    '130updateOpenMissionDeclined',
    { id: openMissionId, declinedId: String(declinedUserId) },
    context.jwt,
    context.fetch
  );

  return {
    data: { openMissionId, declinedUserId },
    updateStrategy: { type: 'none' },
  };
};

export const declineMissionRequestConfig: ActionConfig = {
  key: 'declineMissionRequest',
  description:
    'Decline a mission join request (adds the applicant to OpenMission.declined) — only while no member has backed the candidacy (a yes or a counter).',
  graphqlOperation: declineMissionRequestHandler,

  paramSchema: {
    openMissionId: { type: 'string', required: true },
    projectId: { type: 'string', required: true },
    declinedUserId: { type: 'string', required: true },
    askId: { type: 'string', required: true, description: 'The candidacy (Ask) being declined' },
  },

  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Must be a project member to decline a request'
    }
  ],

  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p) =>
      scopeList([scope('project', p.projectId), scope('mission', p.openMissionId)]),
    partiesFrom: (p) => [p.declinedUserId],
  },
};
