/**
 * Action Configuration: Rights-holder counter (intermediate proposal) on an Ask.
 *
 * The mission-side mirror of counterOnAskm. A rights-holder offers intermediate
 * terms instead of a plain approve/decline. Stored as a new Negopendmission round
 * (proposedBy=project) bound to the candidate's Ask. The shared OpenMission is untouched.
 */

import { quorumIds } from '$lib/server/stake/quorum';
import { execFromContext } from '$lib/server/archive/exec.js';
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { normalizeLocationInput, extractRelationId } from './actionUtils.js';
import { buildRoundActs } from '../helpers/roundActs.js';
import { ensureCandidacyTimegrama } from '../../nego/timegrama.js';
import { notifyDealClientsOfCounter } from '$lib/server/deal/offerDeal.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';

interface UserVote {
  what: boolean;
  users_permissions_user: any;
  order?: number;
  zman?: string;
  ide?: number;
}

const handler: ActionExecutionHandler = async (params, context, { strapi, notifier }) => {
  const { askId, openMissionId, projectId } = params;
  const newValues = (params.newValues ?? {}) as Record<string, any>;
  const now = new Date();
  const nowISO = now.toISOString();
  const userId = String(context.userId);
  const nextOrder = (Number(params.ordern) || 0) + 1;

  // 1. The project's counter terms as a new Negopendmission round on the candidate's Ask.
  // The negotiated checklist rides on the round, not on the shared OpenMission
  // (parallel candidates each keep their own). Rounds carry the full proposed
  // list, so acceptance can take it as-is.
  const roundActs = await buildRoundActs(strapi, context, {
    projectId,
    newActs: params.newActs ?? [],
    existingActsIds: params.existingActsIds ?? [],
  });

  const loc = normalizeLocationInput(newValues.location);
  await strapi.execute(
    'negoCreateNegopendmissionRound',
    {
      publishedAt: nowISO,
      userId,
      open_mission: openMissionId != null ? String(openMissionId) : null,
      ask: String(askId),
      ordern: nextOrder,
      proposedBy: 'project',
      status: 'proposed',
      isOriginal: false,
      noofhours: newValues.noofhours ?? null,
      perhour: newValues.perhour ?? null,
      baseRate: newValues.baseRate ?? null,
      hearotMeyuchadot: newValues.hearotMeyuchadot ?? null,
      descrip: newValues.descrip ?? null,
      name: newValues.name ?? null,
      skills: newValues.skillIds ?? null,
      tafkidims: newValues.roleIds ?? null,
      work_ways: newValues.workwayIds ?? null,
      sqadualed: newValues.sqadualed ?? null,
      dates: newValues.dates ?? null,
      acts: roundActs,
      location: loc ? [loc] : [],
    },
    context.jwt,
    context.fetch
  );

  // 2. Record the proposer's vote at the new round (replaces the whole vots array).
  const existing = ((params.users ?? []) as UserVote[]).map((u) => {
    const upu = extractRelationId(u.users_permissions_user);
    return {
      what: u.what,
      users_permissions_user: upu,
      order: u.order ?? 0,
      zman: u.zman ?? null,
      ide: u.ide != null ? parseInt(String(u.ide), 10) : upu != null ? parseInt(upu, 10) : null,
    };
  });
  const newVote = {
    what: true,
    users_permissions_user: userId,
    order: nextOrder,
    zman: nowISO,
    ide: parseInt(userId, 10),
  };
  await strapi.execute(
    'negoUpdateAskVots',
    { id: String(askId), vots: [...existing, newVote] },
    context.jwt,
    context.fetch
  );

  // A project counter (Path B2) opens a fresh window for the candidate to accept
  // or counter back. Create the timegrama if none is active, else reset its date.
  // The bilateral gate keeps it from finalizing until the candidate agrees.
  await ensureCandidacyTimegrama(strapi, context, { side: 'ask', id: String(askId), reset: true });

  // Notify the rikma members AND the candidate (the ask owner).
  const projectRes: any = await strapi
    .execute('128getProjectMembersAndRestime', { pid: projectId }, context.jwt, context.fetch)
    .catch(() => null);
  // A counter opens a round for every signer, partner rikmas' members included
  // (PLAN_RIKMA_AS_PARTNER §2.1). Notifying is best-effort, like the read above.
  const hostMemberIds: string[] = (projectRes?.data?.project?.data?.attributes?.user_1s?.data || []).map(
    (m: any) => String(m.id)
  );
  const memberIds: string[] = await quorumIds(execFromContext(context), projectId, hostMemberIds, 'ask').catch(
    () => hostMemberIds
  );
  const candId = params.candidateUserId != null ? String(params.candidateUserId) : null;
  const recipientIds = Array.from(
    new Set([...memberIds, candId].filter((u) => u && u !== userId))
  );

  // A part of a customer's deal: the new round needs her signature too (C-19).
  await notifyDealClientsOfCounter(
    (qid, vars) => strapi.execute(qid, vars, context.jwt, context.fetch),
    notifier,
    context,
    'ask',
    String(askId)
  );

  return {
    data: { askId, ordern: nextOrder },
    recipientIds,
    updateStrategy: { type: 'none' },
  };
};

export const counterOnAskConfig: ActionConfig = {
  key: 'counterOnAsk',
  description:
    "Rights-holder counter-proposal on a candidate's Ask. Adds a Negopendmission round (proposedBy=project) plus the proposer's vote at the new round, without touching the shared OpenMission.",
  graphqlOperation: handler,

  paramSchema: {
    askId: { type: 'string', required: true, description: 'Ask being negotiated' },
    openMissionId: { type: 'string', required: false, description: 'Open mission the Ask targets' },
    projectId: { type: 'string', required: true, description: 'Project (rikma) ID - auth' },
    ordern: { type: 'number', required: false, description: 'Current max round (new round = ordern+1)' },
    candidateUserId: { type: 'string', required: false, description: 'Ask owner (candidate) - notified of the counter' },
    newValues: {
      type: 'object',
      required: false,
      description: 'Counter terms: name, descrip, hearotMeyuchadot, noofhours, perhour, baseRate (perhour without its risk premium), skillIds, roleIds, workwayIds, sqadualed, dates, location',
    },
    newActs: { type: 'array', required: false, description: 'Checklist items added in this round: [{shem, des?, link?, dateS?, dateF?}]' },
    existingActsIds: { type: 'array', required: false, description: 'Ids of the checklist items this round keeps' },
    actsChanged: { type: 'boolean', required: false, description: 'True when the negotiator edited the checklist' },
    users: { type: 'array', required: false, description: 'Existing Ask vots array' },
  },

  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId', orStakeSigner: true },
      errorMessage: 'Must be a project member to counter a proposal',
    },
  ],

  notification: {
    recipients: { type: 'specificUsers', config: { userIdsParam: 'recipientIds' } },
    templates: {
      title: { he: 'הצעת ביניים למשימה', en: 'Intermediate proposal for a mission' },
      body: { he: 'הוגשה הצעת ביניים על משימה ברקמה', en: 'An intermediate proposal was submitted for a mission' },
    },
    intent: 'consent',
    metadata: { type: 'base', url: 'lev' },
  },

  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p) =>
      scopeList([scope('project', p.projectId), decisionScope('ask', p.askId), scope('mission', p.openMissionId)]),
    partiesFrom: (p) => [p.candidateUserId],
  },
};
