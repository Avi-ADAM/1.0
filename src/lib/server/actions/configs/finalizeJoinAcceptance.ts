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
    // `why` (the voter's words) is part of the vote — carry it through the
    // rewrite instead of dropping it on acceptance.
    const why = attrs.why ? ` why:${JSON.stringify(String(attrs.why))}` : '';
    return `{what:${what} users_permissions_user:${uid} order:${order} ide:${ide} zman:"${zman}"${why}}`;
  }).join(',');
}

const finalizeJoinAcceptanceHandler: ActionExecutionHandler = async (params, context, { strapi, notifier }) => {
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
    timegramaId,
    existingMemberIds: clientMemberIds = [],  // the card's project.user_1s — a fallback only
    projectName = '',
    projectSrc = '',
    expectRound,
  } = params;

  const voterUserId = context.userId;
  const d = new Date();
  const now = d.toISOString();

  // Filled from the server's authoritative vote rows once the gate has run.
  let votesStr = '';

  // Apply the latest negotiated round's terms (if any) to the materialized
  // Mesimabetahalich. When a candidate proposed custom terms and the member
  // approves ("אישור"), the agreed (round) terms must win over the OpenMission
  // baseline that the client passes in. Resolved server-side so client props
  // can't make the materialization wrong.
  let fName = openmissionName;
  let fDescrip = missionDetails;
  let fHearot = hearotMeyuchadot;
  let fHours = nhours;
  let fPer = valph;
  let fTafkidims = Array.isArray(tafkidims) ? tafkidims.slice() : [];
  let fStart = sqedualed;
  let fDates = deadline;
  // One fetch feeds both the consent gate and the negotiated terms. It must
  // succeed: without it we cannot tell an assigned offer from an application,
  // and materializing blind is exactly the failure this guard exists to stop.
  let askAttributes: any = null;
  try {
    const roundsRes = await strapi.execute(
      'getAskNegoRounds',
      { id: askId },
      context.jwt,
      context.fetch
    );
    askAttributes = roundsRes?.data?.ask?.data?.attributes ?? null;
  } catch (e) {
    console.error('[finalizeJoinAcceptance] ask fetch failed:', e);
  }
  if (!askAttributes) throw new Error(`Ask ${askId} could not be loaded - acceptance aborted`);

  // A gap of a customer's deal (QA C-19): she pays for whatever this ends on, so she
  // signs it too. A read error throws — it must not pass for "nobody pays".
  const run = (qid: string, vars: Record<string, unknown>) => strapi.execute(qid, vars, context.jwt, context.fetch);
  const offerDeal = await loadCandidacyDeal(run, 'ask', String(askId));

  // ── Consent gate ──────────────────────────────────────────────────────────
  // The same bilateral rule the timegrama finalizer applies at restime: an
  // ASSIGNED offer (open_mission.isRishon — a member created the mission on
  // someone else's behalf) may never be registered under the assignee's name
  // without their explicit yes. Client-computed vote counts are advisory only.
  const check = evaluateAskAcceptance({
    askAttributes,
    callerId: context.userId,
    acceptedUserId,
    clientIds: offerDeal?.clientIds ?? [],
    quorum: await candidacyQuorum(execFromContext(context), askAttributes, 'ask'),
    now: d,
  });
  if (check.reason !== 'archived') assertStandingRound(expectRound, check.L);

  // The member list is the DB's, not the card's: `user_1s` below is written as a
  // whole list, so a card loaded before somebody else joined would remove them.
  const existingMemberIds: string[] = check.memberIds.length
    ? check.memberIds
    : (clientMemberIds as unknown[]).map(String);
  const newnew = !existingMemberIds.includes(String(acceptedUserId));

  if (!check.allowed) {
    if (check.reason === 'awaitingAssigneeConsent' || check.reason === 'awaitingClientConsent') {
      // Not a failure: the approving member's yes is real and must be kept.
      // Store it at the current round and leave the Ask open — the assignee
      // still has until the timegrama expires to agree, counter or talk.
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

  // `variant: 'allVoted'` is the card's count of a list it loaded earlier. The
  // rikma has decided only when every member has said yes to the standing
  // terms; until then this yes is a vote like any other, and the rest of the
  // rikma keeps its restime (silence still completes it, via the timegrama).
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

  // Persist the server's own view of the votes (DB rows + this approver's yes
  // at the current round) rather than the client-supplied array.
  votesStr = formatVotesForInline(check.vots);

  const latest = askAttributes?.negopendmissions?.data?.[0]?.attributes ?? null;
  if (latest) {
    if (latest.name != null) fName = latest.name;
    if (latest.descrip != null) fDescrip = latest.descrip;
    if (latest.hearotMeyuchadot != null) fHearot = latest.hearotMeyuchadot;
    if (latest.noofhours != null) fHours = latest.noofhours;
    if (latest.perhour != null) fPer = latest.perhour;
    if (latest.tafkidims?.data?.length > 0) fTafkidims = latest.tafkidims.data.map((c: any) => c.id);
    if (latest.date != null) fStart = latest.date;
    if (latest.dates != null) fDates = latest.dates;
  }

  // How much of the hourly value is for the risk, as the same round left it.
  const baseRate = storedBase(
    fPer,
    baseAfterRound(askAttributes?.open_mission?.data?.attributes ?? {}, latest)
  );

  const dateFragment = fDates ? `admaticedai: "${fDates}"` : '';
  const sdateFragment = fStart ? `start: "${fStart}"` : '';
  const tafkidimsStr = Array.isArray(fTafkidims) ? fTafkidims.join(',') : '';
  // Always pull sibling asks so other candidates' offers get archived on
  // acceptance — in BOTH the solo and allVoted variants.
  const otherAsksFragment = 'asks { data { id } } acts { data { id } }';

  // A mission created for several people (`howMeny`) does not close on the
  // first person to join: the need is still on the table, and so are the other
  // candidacies (docs/inprogress/PLAN_SHIFTS.md §2). Read before the mutation, because
  // afterwards this acceptance is already part of the count.
  const headcount = await acceptanceEffect(strapi, context, openMid);

  const welcomeFragment = newnew
    ? `createWelcomTop(data: {
        users_permissions_user: "${acceptedUserId}",
        project: "${projectId}",
        publishedAt: "${now}"
      }) { data { id } }`
    : '';

  const newMemberIds = newnew
    ? [...existingMemberIds.map(String), String(acceptedUserId)]
    : [];

  const adduserFragment = newnew
    ? `updateProject(id: "${projectId}", data: { user_1s: [${newMemberIds.map(id => `"${id}"`).join(',')}] }) {
        data { attributes { user_1s { data { id attributes { email lang username nameLatin nameArabic nameCyrillic nameHebrew } } } } }
      }`
    : '';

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
      hearotMeyuchadot: ${gqlString(fHearot)},
      name: ${gqlString(fName)},
      descrip: ${gqlString(fDescrip)},
      hoursassinged: ${fHours},
      perhour: ${fPer},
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
      data { id attributes { archived ${otherAsksFragment} } }
    }

    ${welcomeFragment}
    ${adduserFragment}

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

  const chiluzh = responseData.data?.createMesimabetahalich?.data?.id;

  // The customer's deal takes the line at the terms everyone signed (QA C-19).
  if (offerDeal && chiluzh) {
    await fillOfferIntoDeal(run, offerDeal, {
      takerId: String(acceptedUserId),
      amount: Number(fHours) || 0,
      unitPrice: Number(fPer) || 0,
      mesimabetahalichId: String(chiluzh),
    });
  }
  // Start the dormancy clock: from here on, silence has a deadline
  // (PLAN_OBJECT_ARCHIVAL). Best-effort — a missing clock only means
  // the mission is never asked about, not a failed assignment.
  if (chiluzh) {
    await touchDormancy(execFromContext(context), String(chiluzh)).catch(() => null);
  }

  // The shift commitment agreed on this candidacy — the latest round that
  // states one, else the request itself — lands on the assignment, like hours
  // and rate (PLAN_SHIFTS §3.8). Best-effort; the acceptance stands either way.
  if (chiluzh && shiftsEnabled()) {
    try {
      const exec = asShiftUser(context);
      const commitment = await commitmentForAsk(exec, String(askId));
      if (commitment) await setMissionCommitment(exec, String(chiluzh), commitment);
    } catch (e) {
      console.error('[finalizeJoinAcceptance] shift commitment not carried:', e);
    }
  }

  // A mission that was proposed with a subsistence stipend attached carries it
  // to whoever takes it (PLAN_STIPEND §13): the terms move onto the mission in
  // progress, and when a funder was already named the bilateral pledge opens
  // itself with their signature on it. Best-effort — the assignment stands
  // either way.
  if (chiluzh) {
    await carryStipendToMission(execFromContext(context), {
      openMissionId: String(openMid),
      mesimabetahalichId: String(chiluzh),
      projectId: String(projectId),
      recipientId: String(acceptedUserId),
      hours: Number(nhours) || null,
      iskvua: iskvua === true,
      missionName: String(openmissionName ?? ""),
    }).catch(() => null);
  }
  const openMissionAttrs = responseData.data?.updateOpenMission?.data?.attributes || {};
  // The accepted checklist: the winning round's list when it has one, else the
  // OpenMission baseline (see helpers/roundActs.ts).
  const actIds: string[] = resolveAcceptedActs(
    askAttributes?.negopendmissions?.data,
    openMissionAttrs.acts
  );

  // Inherit process anchors from the OpenMission
  if (chiluzh && openMid) {
    try {
      const partofRes = await strapi.execute(
        '97getOpenMissionPartofs',
        { id: openMid },
        context.jwt,
        context.fetch
      );
      const partofIds: string[] =
        partofRes?.data?.openMission?.data?.attributes?.partofs?.data?.map((e: any) => String(e.id)) || [];
      if (partofIds.length > 0) {
        await strapi.execute(
          '95updateMesimabetahalichPartofs',
          { id: chiluzh, partofIds },
          context.jwt,
          context.fetch
        );
      }
    } catch {
      // Non-fatal: process anchors are best-effort
    }
  }

  // Spin up a Monter for recurring missions, and — only once the mission is
  // actually full — archive the other candidates' asks. While seats remain,
  // those candidacies are still live proposals on a need that still exists;
  // archiving them would silently withdraw people who never withdrew
  // (docs/inprogress/PLAN_SHIFTS.md §2.2). Runs for BOTH variants — a single-member
  // (solo) project still needs sibling asks archived once it closes.
  const otherAsks: any[] = openMissionAttrs.asks?.data || [];
  const siblingAsks = otherAsks.filter((a) => String(a.id) !== String(askId));
  const startDate = fStart
    ? (new Date(fStart) > d ? fStart : now)
    : now;
  const monterFragment = iskvua && chiluzh
    ? `createMonter(data: {
        mesimabetahalich: "${chiluzh}",
        ani: "mesimabetahalich"
        start: "${startDate}"
        ${fDates ? `finish: "${fDates}"` : ''}
      }) { data { id } }`
    : '';

  if (monterFragment) {
    await context.fetch(graphqlUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: `mutation { ${monterFragment} }` }),
    });
  }

  // The past months the rikma just signed together with the mission.
  if (iskvua && chiluzh) {
    await settleOpenMissionBackfill(run, {
      openMissionId: String(openMid),
      missionId: String(chiluzh),
      projectId: String(projectId),
      templateId: hasMissionTemplate(missId) ? String(missId) : null,
      name: String(fName ?? ''),
      userId: String(acceptedUserId),
      rate: fPer,
      plannedHours: fHours,
      start: fStart,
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

  // Update timegrama if provided
  if (timegramaId) {
    await strapi.execute(
      '35updateTimeGrama',
      { id: timegramaId, done: true },
      context.jwt,
      context.fetch
    );
  }

  // Update acts (tasks): mark as assigned
  for (const actId of actIds) {
    try {
      await strapi.execute(
        '31updateTask',
        {
          id: actId,
          myIshur: true,
          isAssigned: true,
          uid: [String(voterUserId)],
          mesimabetahaliches: [chiluzh],
        },
        context.jwt,
        context.fetch
      );
    } catch {
      // Non-fatal
    }
  }

  // Send acceptance email to the newly added member
  if (newnew) {
    try {
      const userList: any[] = responseData.data?.updateProject?.data?.attributes?.user_1s?.data || [];
      const memberInfo = userList.find((u: any) => String(u.id) === String(acceptedUserId));

      if (memberInfo?.attributes?.email) {
        const attrs = memberInfo.attributes;
        const emailService = new EmailService();
        await emailService.sendBulk(
          [{
            id: String(acceptedUserId),
            username: acceptedUserName || attrs.username || '',
            email: attrs.email,
            lang: attrs.lang || context.lang || 'he',
            noMail: false,
            machshirs: [],
          }],
          {
            title: { he: 'התקבלת למשימה', en: 'You were accepted to a mission' },
            body: { he: `משימה: ${fName}`, en: `Mission: ${fName}` },
          },
          'MissionAccepted',
          context,
          {
            user: acceptedUserName || attrs.username || '',
            projectName,
            projectSrc,
            missionName: fName,
          }
        );
      }
    } catch (emailErr) {
      console.error('[finalizeJoinAcceptance] email send failed:', emailErr);
    }
  }

  return {
    data: {
      ...responseData.data,
      // So the client can say "3 of 5 joined — the mission stays open" instead
      // of the flat "accepted" it shows today.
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

export const finalizeJoinAcceptanceConfig: ActionConfig = {
  key: 'finalizeJoinAcceptance',
  description: 'Finalizes acceptance of a join-project mission request: creates Mesimabetahalich, archives OpenMission/Ask, adds new member to project.user_1s + WelcomTop, sends acceptance email',
  graphqlOperation: finalizeJoinAcceptanceHandler,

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
    timegramaId: { type: 'string', required: false },
    existingMemberIds: { type: 'array', required: true },
    existingVotes: { type: 'array', required: false },
    // The round the caller was shown; when it is no longer the standing one the
    // action refuses with ROUND_MOVED instead of signing newer terms.
    expectRound: { type: 'number', required: false },
    projectName: { type: 'string', required: false },
    projectSrc: { type: 'string', required: false },
  },

  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId', orStakeSigner: true },
      errorMessage: 'Must be a project member to finalize join acceptance'
    }
  ],

  notification: {
    recipients: {
      type: 'projectMembers',
      config: { projectIdParam: 'projectId', excludeSender: false }
    },
    templates: {
      title: { he: 'חבר חדש הצטרף לפרויקט', en: 'New member joined the project' },
      body: { he: 'משימה חדשה נוצרה לחבר צוות', en: 'A new mission was created for a team member' }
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
