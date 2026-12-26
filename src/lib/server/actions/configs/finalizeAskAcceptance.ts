import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { candidacyQuorum } from '$lib/server/nego/candidacyVote.js';
import { EmailService } from '../../notifications/EmailService.js';
import { STRAPI_URL } from '$lib/server/strapiUrl.js';
import { evaluateAskAcceptance } from '$lib/server/nego/askAcceptance.js';
import { assertStandingRound } from '$lib/server/nego/candidacyVote.js';
import { ActionError } from '../errors.js';
import { ensureCandidacyTimegrama } from '../../nego/timegrama.js';
import { voteAndOpenClock } from '../../nego/firstYes.js';
import { resolveAcceptedActs } from '../helpers/roundActs.js';
import { touchDormancy } from '$lib/server/archive/dormancyClock.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { carryStipendToMission } from '$lib/server/stipend/fromMission.js';
import { acceptanceEffect } from '$lib/server/missions/headcountGate.js';
import { shiftsEnabled } from '$lib/server/shifts/mode.js';
import { asUser as asShiftUser } from '$lib/server/shifts/exec.js';
import { commitmentForAsk, setMissionCommitment } from '$lib/server/shifts/store.js';
import { gqlString } from './actionUtils.js';
import { loadCandidacyDeal, fillOfferIntoDeal } from '$lib/server/deal/offerDeal.js';
import { settleOpenMissionBackfill } from '$lib/server/missions/settleMissionBackfill';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';
import { baseAfterRound, storedBase } from '$lib/missions/riskRate';

/** A wish need may carry no mission template; never write the string "undefined" as a relation. */
const hasMissionTemplate = (id: unknown) => id != null && id !== '' && id !== 'undefined' && id !== 'null';

function formatVotesForInline(votes: any[]): string {
  if (!Array.isArray(votes) || votes.length === 0) return '';
  return votes.map((v: any) => {
    const attrs = v.attributes || v;
    const what = attrs.what ?? false;
    const uid =
      attrs.users_permissions_user?.data?.id ??
      attrs.users_permissions_user?.id ??
      attrs.users_permissions_user ??
      '';
    const order = attrs.order ?? 0;
    const ide = attrs.ide ?? uid;
    const zman = attrs.zman ?? new Date().toISOString();
    const why = attrs.why ? ` why:${JSON.stringify(String(attrs.why))}` : '';
    return `{what:${what} users_permissions_user:${parseInt(String(uid), 10)} order:${order} ide:${parseInt(String(ide), 10)} zman:"${zman}"${why}}`;
  }).join(',');
}

const finalizeAskAcceptanceHandler: ActionExecutionHandler = async (params, context, { strapi, notifier }) => {
  const {
    variant,               // 'solo' | 'allVoted'
    projectId,
    missId,
    openMid,
    askId,
    acceptedUserId,
    acceptedUserName = '',
    openmissionName = '',
    missionDetails = '',
    nhours = 0,
    valph = 0,
    iskvua = false,
    privatlinks = '',
    publicklinks = '',
    hearotMeyuchadot = '',
    tafkidims = [],
    sqedualed,
    deadline,
    projectName = '',
    projectSrc = '',
    expectRound,
  } = params;

  const d = new Date();
  const now = d.toISOString();

  // Apply the latest negotiated round (if any) to the Mesimabetahalich params.
  // Best-effort: if the query fails or there are no rounds, baseline params are kept.
  let finalName = openmissionName;
  let finalMissionDetails = missionDetails;
  let finalNhours = nhours;
  let finalValph = valph;
  let finalHearotMeyuchadot = hearotMeyuchadot;
  let finalTafkidims = Array.isArray(tafkidims) ? [...tafkidims] : [];
  let finalSqedualed = sqedualed;
  let finalDeadline = deadline;

  let askAttributes: any = null;
  try {
    const roundsRes: any = await strapi.execute(
      'getAskNegoRounds',
      { id: String(askId) },
      context.jwt,
      context.fetch
    );
    askAttributes = roundsRes?.data?.ask?.data?.attributes ?? null;
  } catch (e) {
    console.error('[finalizeAskAcceptance] ask fetch failed:', e);
  }
  if (!askAttributes) throw new Error(`Ask ${askId} could not be loaded - acceptance aborted`);

  // A gap of a customer's deal (QA C-19): she pays for whatever this ends on, so she
  // signs it too. A read error throws — it must not pass for "nobody pays".
  const run = (qid: string, vars: Record<string, unknown>) => strapi.execute(qid, vars, context.jwt, context.fetch);
  const offerDeal = await loadCandidacyDeal(run, 'ask', String(askId));

  // Consent gate — see finalizeJoinAcceptance / askAcceptance.ts. An assigned
  // offer (open_mission.isRishon) never materializes without the assignee's yes.
  const check = evaluateAskAcceptance({
    askAttributes,
    callerId: context.userId,
    acceptedUserId,
    clientIds: offerDeal?.clientIds ?? [],
    quorum: await candidacyQuorum(execFromContext(context), askAttributes, 'ask'),
    now: d,
  });
  if (check.reason !== 'archived') assertStandingRound(expectRound, check.L);
  if (!check.allowed) {
    if (check.reason === 'awaitingAssigneeConsent' || check.reason === 'awaitingClientConsent') {
      await strapi.execute(
        '120addVoteToAsk',
        { askId: String(askId), vots: check.vots },
        context.jwt,
        context.fetch
      );
      await ensureCandidacyTimegrama(strapi, context, { side: 'ask', id: String(askId) });
      return {
        data: {
          askId: String(askId),
          materialized: false,
          pending: check.reason === 'awaitingClientConsent' ? 'clientConsent' : 'assigneeConsent',
          takerId: check.takerId,
        },
        updateStrategy: { type: 'fullRefresh' },
      };
    }
    if (check.reason === 'archived') {
      throw new ActionError('ALREADY_RESOLVED', `Ask ${askId} was already resolved`);
    }
    throw new Error(`acceptedUserId ${acceptedUserId} is not the candidate of ask ${askId}`);
  }

  // Not the card's count (`variant: 'allVoted'`): every member's yes to the
  // standing terms, as the DB has them — see finalizeJoinAcceptance.
  if (!check.allMembersYes) {
    await strapi.execute('120addVoteToAsk', { askId: String(askId), vots: check.vots }, context.jwt, context.fetch);
    // The first yes on this round starts the clock — and the candidate hears it now.
    await voteAndOpenClock(strapi, context, { side: 'ask', id: String(askId) }, {
      voterId: context.userId,
      approvable: check.gate.approvable,
      assignedOffer: check.assignedOffer,
    }, notifier);
    return {
      data: {
        askId: String(askId),
        materialized: false,
        pending: 'members',
        membersPending: check.membersPending,
        takerId: check.takerId,
      },
      updateStrategy: { type: 'fullRefresh' },
    };
  }

  {
    const rounds = askAttributes?.negopendmissions?.data ?? [];
    const latest = rounds[0]?.attributes; // ordern:desc → [0] is the latest round
    if (latest) {
      if (latest.name != null) finalName = latest.name;
      if (latest.descrip != null) finalMissionDetails = latest.descrip;
      if (latest.noofhours != null) finalNhours = latest.noofhours;
      if (latest.perhour != null) finalValph = latest.perhour;
      if (latest.hearotMeyuchadot != null) finalHearotMeyuchadot = latest.hearotMeyuchadot;
      if (latest.tafkidims?.data?.length > 0)
        finalTafkidims = latest.tafkidims.data.map((t: any) => String(t.id));
      if (latest.date != null) finalSqedualed = latest.date;
      if (latest.dates != null) finalDeadline = latest.dates;
    }
  }

  // Server's own view of the votes (DB rows + this approver's yes at the
  // current round) — the client's array is not trusted.
  const votesStr = formatVotesForInline(check.vots);

  // How much of the hourly value is for the risk, as the same round left it.
  const baseRate = storedBase(
    finalValph,
    baseAfterRound(
      askAttributes?.open_mission?.data?.attributes ?? {},
      askAttributes?.negopendmissions?.data?.[0]?.attributes
    )
  );

  const dateFragment = finalDeadline ? `admaticedai: "${finalDeadline}"` : '';
  const sdateFragment = finalSqedualed ? `start: "${finalSqedualed}"` : '';
  const tafkidimsStr = finalTafkidims.join(',');
  // Pulled in both variants, not just `allVoted`: whether the losing
  // candidacies get archived now depends on occupancy, not on the variant.
  const otherAsksFragment = 'asks { data { id } }';
  const actsFragment = 'acts { data { id } }';

  // A service mission asked for several people stays open until it has them
  // (docs/inprogress/PLAN_SHIFTS.md §2). Read before the mutation — afterwards this
  // acceptance is already part of the count.
  const headcount = await acceptanceEffect(strapi, context, openMid);

  const strapiUrl = STRAPI_URL;
  const graphqlUrl = `${strapiUrl}/graphql`;
  const headers = {
    Authorization: `bearer ${context.jwt}`,
    'Content-Type': 'application/json',
  };

  const mainMutation = `mutation {
    createMesimabetahalich(data: {
      project: "${projectId}",
      ${hasMissionTemplate(missId) ? `mission: "${missId}",` : ''}
      hearotMeyuchadot: ${gqlString(finalHearotMeyuchadot)},
      name: ${gqlString(finalName)},
      descrip: ${gqlString(finalMissionDetails)},
      hoursassinged: ${finalNhours},
      perhour: ${finalValph},
      ${baseRate != null ? `baseRate: ${baseRate},` : ''}
      iskvua: ${iskvua},
      privatlinks: ${gqlString(privatlinks)},
      publicklinks: ${gqlString(publicklinks)},
      users_permissions_user: "${acceptedUserId}",
      tafkidims: [${tafkidimsStr}],
      publishedAt: "${now}",
      open_missions: [${openMid}],
      ${dateFragment}
      ${sdateFragment}
    }) { data { id attributes { project { data { id } } } } }

    updateOpenMission(id: "${openMid}", data: { archived: ${headcount.archiveOpenMission} }) {
      data { id attributes { archived ${otherAsksFragment} ${actsFragment} } }
    }

    updateAsk(id: "${askId}", data: {
      archived: true,
      vots: [${votesStr}]
    }) { data { id } }
  }`;

  const res = await context.fetch(graphqlUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query: mainMutation }),
  });
  const responseData = await res.json();

  if (responseData.errors) {
    throw new Error(`Mutation failed: ${JSON.stringify(responseData.errors)}`);
  }

  // Hand the accepted checklist to the new mission: the winning round's list
  // when it carries one, else the OpenMission baseline.
  const newMbId = responseData.data?.createMesimabetahalich?.data?.id;

  // The customer's deal takes the line at the terms everyone signed (QA C-19).
  if (offerDeal && newMbId) {
    await fillOfferIntoDeal(run, offerDeal, {
      takerId: String(acceptedUserId),
      amount: Number(finalNhours) || 0,
      unitPrice: Number(finalValph) || 0,
      mesimabetahalichId: String(newMbId),
    });
  }
  // Start the dormancy clock: from here on, silence has a deadline
  // (PLAN_OBJECT_ARCHIVAL). Best-effort — a missing clock only means
  // the mission is never asked about, not a failed assignment.
  if (newMbId) {
    await touchDormancy(execFromContext(context), String(newMbId)).catch(() => null);
  }

  // The agreed shift commitment lands on the assignment (PLAN_SHIFTS §3.8).
  if (newMbId && shiftsEnabled()) {
    try {
      const exec = asShiftUser(context);
      const commitment = await commitmentForAsk(exec, String(askId));
      if (commitment) await setMissionCommitment(exec, String(newMbId), commitment);
    } catch (e) {
      console.error('[finalizeAskAcceptance] shift commitment not carried:', e);
    }
  }

  // A mission that was proposed with a subsistence stipend attached carries it
  // to whoever takes it (PLAN_STIPEND §13): the terms move onto the mission in
  // progress, and when a funder was already named the bilateral pledge opens
  // itself with their signature on it. Best-effort — the assignment stands
  // either way.
  if (newMbId) {
    await carryStipendToMission(execFromContext(context), {
      openMissionId: String(openMid),
      mesimabetahalichId: String(newMbId),
      projectId: String(projectId),
      recipientId: String(acceptedUserId),
      hours: Number(finalNhours) || null,
      iskvua: iskvua === true,
      missionName: String(finalName ?? ""),
    }).catch(() => null);
  }
  const acceptedActIds = resolveAcceptedActs(
    askAttributes?.negopendmissions?.data,
    responseData.data?.updateOpenMission?.data?.attributes?.acts
  );
  for (const actId of acceptedActIds) {
    if (!newMbId) break;
    await strapi
      .execute(
        '31updateTask',
        {
          id: actId,
          myIshur: true,
          isAssigned: true,
          uid: [String(context.userId)],
          mesimabetahaliches: [newMbId],
        },
        context.jwt,
        context.fetch
      )
      .catch(() => {
        /* one stubborn checklist row must not undo the acceptance */
      });
  }

  // Spin up the Monter for a recurring service, and archive the losing
  // candidacies once — and only once — the mission is actually full
  // (docs/inprogress/PLAN_SHIFTS.md §2.2).
  //
  // The Monter is now sent on its own rather than riding the first archive
  // iteration: it used to be skipped entirely whenever there was exactly one
  // Ask on the mission (`otherAsks.length > 1`), which is the ordinary case
  // for a service that only one client asked for.
  {
    const chiluzh = responseData.data?.createMesimabetahalich?.data?.id;
    const otherAsks: any[] = responseData.data?.updateOpenMission?.data?.attributes?.asks?.data || [];
    const siblingAsks = otherAsks.filter((a) => String(a.id) !== String(askId));

    const startDate = sqedualed
      ? (new Date(sqedualed) > d ? sqedualed : now)
      : now;

    if (variant === 'allVoted' && iskvua && chiluzh) {
      await context.fetch(graphqlUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          query: `mutation {
            createMonter(data: {
              mesimabetahalich: "${chiluzh}",
              ani: "mesimabetahalich"
              start: "${startDate}"
              ${deadline ? `finish: "${deadline}"` : ''}
            }) { data { id } }
          }`,
        }),
      });
    }

    // The past months the rikma just signed together with the mission.
    if (iskvua && chiluzh) {
      await settleOpenMissionBackfill(run, {
        openMissionId: String(openMid),
        missionId: String(chiluzh),
        projectId: String(projectId),
        templateId: hasMissionTemplate(missId) ? String(missId) : null,
        name: String(finalName ?? ''),
        userId: String(acceptedUserId),
        rate: finalValph,
        plannedHours: finalNhours,
        start: finalSqedualed,
      });
    }

    if (headcount.archiveSiblingAsks) {
      for (const sibling of siblingAsks) {
        await context.fetch(graphqlUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            query: `mutation { updateAsk(id: "${sibling.id}", data: { archived: true }) { data { id } } }`,
          }),
        });
      }
    }
  }

  // Fetch the accepted client's info and send acceptance email
  try {
    const userRes = await strapi.execute(
      '24userJSONQue',
      { uid: acceptedUserId },
      context.jwt,
      context.fetch
    );
    const userData = userRes?.usersPermissionsUser?.data;
    if (userData?.attributes?.email) {
      const attrs = userData.attributes;
      const emailService = new EmailService();
      await emailService.sendBulk(
        [{
          id: String(acceptedUserId),
          username: acceptedUserName || attrs.username || '',
          email: attrs.email,
          lang: attrs.lang || context.lang || 'he',
          noMail: attrs.noMail ?? false,
          machshirs: attrs.machshirs?.data ?? [],
        }],
        {
          title: { he: 'התקבלת למשימה', en: 'You were accepted to a mission' },
          body: { he: `משימה: ${finalName}`, en: `Mission: ${finalName}` },
        },
        'MissionAccepted',
        context,
        {
          user: acceptedUserName || attrs.username || '',
          projectName,
          projectSrc,
          missionName: finalName,
        }
      );
    }
  } catch (emailErr) {
    // Non-fatal: log but don't fail the action
    console.error('[finalizeAskAcceptance] email send failed:', emailErr);
  }

  return {
    data: {
      ...responseData.data,
      headcount: {
        need: headcount.before.need,
        filled: headcount.filledAfter,
        remaining: headcount.remainingAfter,
        isFull: headcount.archiveOpenMission,
      },
    },
    updateStrategy: { type: 'none' },
  };
};

export const finalizeAskAcceptanceConfig: ActionConfig = {
  key: 'finalizeAskAcceptance',
  description: 'Finalizes acceptance of a service request: creates Mesimabetahalich, archives OpenMission/Ask, sends acceptance email to the client',
  graphqlOperation: finalizeAskAcceptanceHandler,

  paramSchema: {
    variant: {
      type: 'string',
      required: true,
      validate: (v) => v === 'solo' || v === 'allVoted',
      description: '"solo" for single-member project, "allVoted" when all members have voted yes'
    },
    projectId: { type: 'string', required: true },
    // Optional: a need published from a wish often has no mission template (QA C-19).
    missId: { type: 'string', required: false },
    openMid: { type: 'string', required: true },
    askId: { type: 'string', required: true },
    acceptedUserId: { type: 'string', required: true },
    acceptedUserName: { type: 'string', required: false },
    openmissionName: { type: 'string', required: true },
    missionDetails: { type: 'string', required: false },
    nhours: { type: 'number', required: false },
    valph: { type: 'number', required: false },
    iskvua: { type: 'boolean', required: false },
    privatlinks: { type: 'string', required: false },
    publicklinks: { type: 'string', required: false },
    hearotMeyuchadot: { type: 'string', required: false },
    tafkidims: { type: 'array', required: false },
    sqedualed: { type: 'string', required: false },
    deadline: { type: 'string', required: false },
    existingVotes: { type: 'array', required: false },
    // See finalizeJoinAcceptance: refuse with ROUND_MOVED rather than sign newer terms.
    expectRound: { type: 'number', required: false },
    projectName: { type: 'string', required: false },
    projectSrc: { type: 'string', required: false },
  },

  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId', orStakeSigner: true },
      errorMessage: 'Must be a project member to finalize acceptance'
    }
  ],

  notification: {
    recipients: {
      type: 'projectMembers',
      config: { projectIdParam: 'projectId', excludeSender: false }
    },
    templates: {
      title: { he: 'מועמדות למשימה אושרה', en: 'Mission candidacy accepted' },
      body: { he: 'אושרה מועמדות לביצוע משימה ברקמה', en: 'A partner was accepted to take on a mission' }
    },
    intent: 'outcome',
    metadata: { type: 'missionCreated', url: 'lev' }
  },

  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p) =>
      scopeList([scope('project', p.projectId), decisionScope('ask', p.askId), scope('mission', p.openMid), scope('mission', p.missId)]),
    partiesFrom: (p) => [p.acceptedUserId],
  },
};
