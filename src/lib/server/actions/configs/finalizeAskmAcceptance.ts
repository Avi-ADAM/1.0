/**
 * Action Configuration: Approve a resource-share request (Askm)
 *
 * The server decides — from the askm as the DB holds it — whether this yes
 * completes the rikma's agreement, never the card. `variant` is still accepted
 * and means only "the card thinks so" (`'partial'` = it does not):
 *
 *   - the yes is merged over the DB's vots at the standing round
 *     (nego/candidacyVote.ts) — the card's `existingVotes` is not written back,
 *     because it dropped every vote cast since it loaded and every row's `order`;
 *   - materialization needs the candidate's yes to the standing round, every
 *     paying customer's (QA C-19), and every other member's — `allVoted` used to
 *     be the card's arithmetic (`noofpu === noofusersOk`), taken on trust;
 *   - short of that the yes is recorded and the restime clock runs, so silence
 *     still completes it (api/timegrama/askm);
 *   - the other members' askm cards re-read their slice through the socket
 *     (`refetchScope`), so nobody signs a stale copy of these terms.
 */

import { execFromContext } from '$lib/server/archive/exec.js';
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import {
  runResourceAskmAcceptance,
  activateRecurringEngine,
} from '../helpers/runResourceAskmAcceptance.js';
import { voteAndOpenClock } from '../../nego/firstYes.js';
import { evaluateCandidacyVote, assertStandingRound, candidacyQuorum } from '../../nego/candidacyVote.js';
import { loadCandidacyDeal } from '$lib/server/deal/offerDeal.js';
import { askmSpId, askmTakerApplied } from '../../nego/askmAssigned.js';
import { ActionError } from '../errors.js';
import { ensureAcceptanceMaap } from '$lib/server/resources/acceptanceMaap';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';

const finalizeAskmAcceptanceHandler: ActionExecutionHandler = async (params, context, { strapi, notifier }) => {
  const {
    variant,           // 'solo' | 'allVoted' | 'partial' — the card's guess, see above
    openMashaabimId,
    isSelfProposal = false,
    askmId,
    projectId,
    spId,
    missionName,
    acceptedUserId,
    existingMemberIds: clientMemberIds = [],
    expectRound,
  } = params;

  const now = new Date();
  const run = (qid: string, vars: Record<string, unknown>) =>
    strapi.execute(qid, vars, context.jwt, context.fetch);

  const read: any = await run('getAskmForFinalize', { id: String(askmId) });
  const attrs = read?.data?.askm?.data?.attributes;
  if (!attrs) throw new Error(`Askm ${askmId} could not be loaded - acceptance aborted`);
  if (attrs.archived === true) {
    throw new ActionError('ALREADY_RESOLVED', `Askm ${askmId} was already resolved`);
  }
  const askmProject = attrs.project?.data?.id;
  if (askmProject != null && String(askmProject) !== String(projectId)) {
    throw new ActionError('FORBIDDEN', `Askm ${askmId} does not belong to project ${projectId}`);
  }

  // A gap of a customer's deal (QA C-19): she pays for whatever this ends on, so
  // she signs it too. A read error throws — it must not pass for "nobody pays".
  const offerDeal = await loadCandidacyDeal(run, 'askm', String(askmId));
  // A resource assigned to a member carries no Sp until they choose what they
  // bring (nego/askmAssigned.ts). Until then their yes has nothing to say yes
  // to — it goes through provideAssignedResource — and nobody else's yes can
  // register it under their name.
  const spOnAskm = askmSpId(attrs);
  const vote = evaluateCandidacyVote({
    attrs,
    side: 'askm',
    callerId: context.userId,
    clientIds: offerDeal?.clientIds ?? [],
    takerApplied: askmTakerApplied(attrs),
    quorum: await candidacyQuorum(execFromContext(context), attrs, 'askm'),
    now,
  });
  assertStandingRound(expectRound, vote.L);
  if (!spOnAskm && vote.takerId && String(context.userId) === vote.takerId) {
    throw new ActionError(
      'VALIDATION_FAILED',
      'Choose one of your resources or create one before agreeing — provideAssignedResource'
    );
  }

  if (acceptedUserId != null && vote.takerId && String(acceptedUserId) !== vote.takerId) {
    throw new Error(`acceptedUserId ${acceptedUserId} is not the candidate of askm ${askmId}`);
  }

  const refetch = {
    type: 'refetchScope' as const,
    config: { dataKeys: ['askedResources'], projectId: String(projectId) },
  };

  // What materializing needs, from the DB first. A `partial` call from the card
  // carries none of it, and the card's copy may be stale anyway.
  const omId = attrs.open_mashaabim?.data?.id ? String(attrs.open_mashaabim.data.id) : null;
  const selfProposal = !omId && isSelfProposal === true;
  const canMaterialize = (!!omId || selfProposal) && !!spOnAskm;

  const ready = vote.gate.takerYes && vote.gate.clientYes && vote.allMembersYes;
  if (!ready || !canMaterialize) {
    await run('133addVoteToAskm', { id: askmId, vots: vote.vots });
    // The first yes on this round starts the clock — and the candidate hears it
    // now. Only when silence can finish it: the clock materializes through the Sp.
    await voteAndOpenClock(strapi, context, { side: 'askm', id: String(askmId) }, {
      voterId: context.userId,
      approvable: vote.gate.approvable && canMaterialize,
    }, notifier);
    return {
      data: {
        askmId,
        materialized: false,
        pending: !vote.gate.takerYes
          ? 'candidateConsent'
          : !vote.gate.clientYes
            ? 'clientConsent'
            : !vote.allMembersYes
              ? 'members'
              : null,
        membersPending: vote.membersPending,
        ordern: vote.L,
        variant,
      },
      updateStrategy: refetch,
    };
  }

  const takerId = vote.takerId || String(acceptedUserId ?? '');
  const memberIds = vote.memberIds.length ? vote.memberIds : (clientMemberIds as unknown[]).map(String);

  if (omId) {
    await runResourceAskmAcceptance(strapi, context, {
      askmId: String(askmId),
      openMashaabimId: omId,
      projectId: String(projectId),
      spId: String(attrs.sp?.data?.id ?? spId ?? ''),
      missionName: String(missionName || attrs.open_mashaabim?.data?.attributes?.name || ''),
      acceptedUserId: takerId,
      existingMemberIds: memberIds,
      existingVotes: vote.vots,
    });
  } else {
    // isSelfProposal + pmash — OM/Maap path differs; keep inline until migrated
    // Idempotent: a double-submitted yes finds the first call's maap and stops.
    const { maapId, reused } = await ensureAcceptanceMaap(run, {
      projectId: String(projectId),
      spId: String(attrs.sp?.data?.id ?? spId ?? ''),
      pmashId: attrs.pmash?.data?.id,
      name: String(missionName ?? ''),
      publishedAt: now.toISOString(),
    });

    if (!reused) {
      // Recurring expense? Activate the draft engine and make this Maap cycle #1.
      await activateRecurringEngine(strapi, context, {
        projectId: String(projectId),
        resourceName: String(missionName ?? ''),
        acceptedUserId: takerId,
        maapId: maapId ?? undefined,
        vots: vote.vots,
      });

      await run('132archiveAskmWithVotes', { id: askmId, vots: vote.vots });
    }
  }

  return {
    data: { askmId, openMashaabimId: omId, materialized: true },
    updateStrategy: refetch,
  };
};

export const finalizeAskmAcceptanceConfig: ActionConfig = {
  key: 'finalizeAskmAcceptance',
  description: 'Approve a resource-share request (Askm): creates Maap, archives OpenMashaabim + Askm, optionally onboards new member. The server decides from the DB whether every member, the offerer and any paying customer agreed; otherwise it records the vote at the standing round.',
  graphqlOperation: finalizeAskmAcceptanceHandler,

  paramSchema: {
    variant: { type: 'string', required: true },
    openMashaabimId: { type: 'string', required: false },
    isSelfProposal: { type: 'boolean', required: false },
    pmashId: { type: 'string', required: false },
    askmId: { type: 'string', required: true },
    projectId: { type: 'string', required: true },
    spId: { type: 'string', required: false },
    missionName: { type: 'string', required: false },
    acceptedUserId: { type: 'string', required: false },
    existingMemberIds: { type: 'array', required: false },
    existingVotes: { type: 'array', required: false },
    isFirstVote: { type: 'boolean', required: false },
    // The round the caller was shown; ROUND_MOVED when it is no longer the standing one.
    expectRound: { type: 'number', required: false },
  },

  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId', orStakeSigner: true },
      errorMessage: 'Must be a project member to accept a resource request'
    }
  ],

  notification: {
    recipients: { type: 'projectMembers', config: { projectIdParam: 'projectId' } },
    templates: {
      title: { he: 'בקשת משאב אושרה', en: 'Resource request approved' },
      body: { he: 'בקשת שיתוף משאב אושרה', en: 'A resource sharing request was approved' },
    },
    intent: 'outcome',
    metadata: { type: 'askmAccepted', url: 'lev' },
  },

  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p, r) =>
      scopeList([scope('project', p.projectId), decisionScope('askm', p.askmId), scope('resource', p.openMashaabimId ?? r?.data?.openMashaabimId)]),
    partiesFrom: (p) => [p.acceptedUserId],
  },
};
