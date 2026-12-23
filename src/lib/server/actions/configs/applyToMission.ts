import { noticeSubject, voteHref } from '$lib/notices/links';
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { STRAPI_URL } from '$lib/server/strapiUrl.js';
import { touchDormancy } from '$lib/server/archive/dormancyClock.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { carryStipendToMission } from '$lib/server/stipend/fromMission.js';
import { gqlString } from './actionUtils.js';
import { createVolunteerProposal } from '$lib/server/wish/volunteerProposal.js';
import { shiftsEnabled } from '$lib/server/shifts/mode.js';
import { asUser as asShiftUser } from '$lib/server/shifts/exec.js';
import { setAskCommitment, setMissionCommitment } from '$lib/server/shifts/store.js';
import { loadOfferDeal, notifyDealClients } from '$lib/server/deal/offerDeal.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';
import { acceptShownRoleRules } from '$lib/server/fulfillment/roleRules';

/**
 * "I can do only 2 shifts a week" / "I want up to 7" (PLAN_SHIFTS §3.8): a
 * term the candidate states with the request, like hours and rate. Null when
 * the candidate said nothing, or while SHIFTS=off.
 */
function statedCommitment(params: Record<string, any>) {
  if (!shiftsEnabled()) return null;
  const has = (v: unknown) => v != null && v !== '';
  if (!has(params.shiftsMin) && !has(params.shiftsMax)) return null;
  return { min: has(params.shiftsMin) ? Number(params.shiftsMin) : null, max: has(params.shiftsMax) ? Number(params.shiftsMax) : null };
}

/**
 * The applicant's Ask still on the table for this opening, if any: not
 * archived (archived = accepted, or closed when someone else got it) and not
 * lapsed. Null when there is none.
 */
export async function findStandingAsk(
  strapi: { execute: (qid: string, vars: Record<string, unknown>, jwt?: string, fetchFn?: any) => Promise<any> },
  context: { userId?: string | number; jwt?: string; fetch?: any },
  openMissionId: string
): Promise<string | null> {
  const res = await strapi.execute(
    'standingAskByUserAndMission',
    { uid: String(context.userId), omId: openMissionId },
    context.jwt,
    context.fetch
  );
  const rows: any[] = res?.data?.asks?.data ?? [];
  const open = rows.find((r) => r?.attributes?.archived !== true && !r?.attributes?.lapsedAt);
  return open ? String(open.id) : null;
}

const applyToMissionHandler: ActionExecutionHandler = async (params, context, { strapi, notifier }) => {
  const { openMissionId, projectId } = params;

  const now = new Date();
  const nowISO = now.toISOString();

  // ── CONCIERGE CASE: source='concierge' open missions have no project ────────
  // A community member taking a wish need published by `publishWishNeedToCommunity`
  // puts a proposal in front of the wisher instead of going through the rikma's
  // Ask/vote flow (there is no rikma) — see `createVolunteerProposal`, which the
  // "customize" path (`proposeOnOpenMission`) shares.
  if (!projectId) {
    return createVolunteerProposal(strapi, context, notifier, { openMissionId, params });
  }

  // Fetch project members + restime in one call
  const projectRes = await strapi.execute(
    '128getProjectMembersAndRestime',
    { pid: projectId },
    context.jwt,
    context.fetch
  );
  const projectAttrs = projectRes?.data?.project?.data?.attributes;
  const memberIds: string[] = (projectAttrs?.user_1s?.data || []).map((m: any) => String(m.id));
  const restime: string = projectAttrs?.restime ?? '';

  // Fetch existing asked IDs server-side so clients don't need to send them
  const askedsRes = await strapi.execute(
    '80usersPermissionsUserWithAskeds',
    { id: context.userId },
    context.jwt,
    context.fetch
  );
  const existingAskedIds: string[] =
    askedsRes?.data?.usersPermissionsUser?.data?.attributes?.askeds?.data?.map((a: any) => String(a.id)) ?? [];

  // ── SOLO CASE: single-member project where that member is the applicant ──
  // Creating an Ask with an initial self-vote would leave it permanently stuck
  // (the voter can never see it to approve). Skip the Ask entirely and create
  // a Mesimabetahalich (mission-in-progress) directly — mirroring what
  // finalizeJoinAcceptance does for the 'solo' variant.
  // A gap of a customer's deal (QA C-19): she pays for whoever takes it, so it is never
  // taken without her signature — not even by the only member of the rikma.
  const dealGap = await loadOfferDeal(
    (qid, vars) => strapi.execute(qid, vars, context.jwt, context.fetch),
    'mission',
    String(openMissionId)
  );
  const isSolo = memberIds.length === 1 && memberIds[0] === String(context.userId) && !dealGap;

  if (isSolo) {
    // 1. Fetch OpenMission details (name, mission link, hours, acts, etc.)
    const omRes = await strapi.execute(
      '51GetOpenMissionById',
      { id: openMissionId },
      context.jwt,
      context.fetch
    );
    const omAttrs = omRes?.data?.openMission?.data?.attributes;
    if (!omAttrs) throw new Error('OpenMission not found');

    const missId = omAttrs.mission?.data?.id;
    if (!missId) throw new Error('OpenMission has no linked mission entity');

    const iskvua: boolean = omAttrs.iskvua ?? false;
    const deadline: string | null = omAttrs.dates ?? null;
    const sqedualed: string | null = omAttrs.sqadualed ?? null;
    const acts: any[] = omAttrs.acts?.data ?? [];
    const tafkidimsStr = (omAttrs.tafkidims?.data ?? [])
      .map((t: any) => `"${t.id}"`)
      .join(',');
    const dateFragment = deadline ? `admaticedai: "${deadline}"` : '';
    const sdateFragment = sqedualed ? `start: "${sqedualed}"` : '';

    // 2. Atomic mutation: createMesimabetahalich + updateOpenMission (archive)
    //    (same pattern as finalizeJoinAcceptance main mutation, minus Ask/member parts)
    const strapiUrl = STRAPI_URL;
    const graphqlUrl = `${strapiUrl}/graphql`;
    const headers = {
      Authorization: `bearer ${context.jwt}`,
      'Content-Type': 'application/json',
    };

    const mainMutation = `mutation {
      createMesimabetahalich(data: {
        project: "${projectId}",
        mission: "${missId}",
        hearotMeyuchadot: ${gqlString(omAttrs.hearotMeyuchadot)},
        name: ${gqlString(omAttrs.name)},
        descrip: ${gqlString(omAttrs.descrip)},
        hoursassinged: ${omAttrs.noofhours ?? 0},
        perhour: ${omAttrs.perhour ?? 0},
        ${omAttrs.baseRate != null ? `baseRate: ${Number(omAttrs.baseRate)},` : ''}
        iskvua: ${iskvua},
        privatlinks: ${gqlString(omAttrs.privatlinks)},
        publicklinks: ${gqlString(omAttrs.publicklinks)},
        users_permissions_user: "${context.userId}",
        tafkidims: [${tafkidimsStr}],
        publishedAt: "${nowISO}",
        open_missions: ["${openMissionId}"],
        ${dateFragment}
        ${sdateFragment}
      }) { data { id attributes { project { data { id } } } } }

      updateOpenMission(id: "${openMissionId}", data: { archived: true }) {
        data { id attributes { archived acts { data { id } } } }
      }
    }`;

    const res = await context.fetch(graphqlUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: mainMutation }),
    });
    const responseData = await res.json();
    if (responseData.errors) {
      throw new Error(`Solo mission creation failed: ${JSON.stringify(responseData.errors)}`);
    }

    const chiluzh: string = responseData.data?.createMesimabetahalich?.data?.id;
    // Start the dormancy clock: from here on, silence has a deadline
    // (PLAN_OBJECT_ARCHIVAL). Best-effort — a missing clock only means
    // the mission is never asked about, not a failed assignment.
    if (chiluzh) {
      await touchDormancy(execFromContext(context), String(chiluzh)).catch(() => null);
    }
    if (!chiluzh) throw new Error('Failed to create Mesimabetahalich (solo path)');

    // Solo: nobody else to agree with, so the stated commitment is the agreed one.
    const soloCommitment = statedCommitment(params);
    if (soloCommitment) {
      await setMissionCommitment(asShiftUser(context), String(chiluzh), soloCommitment).catch((e) =>
        console.error('[applyToMission] shift commitment not saved:', e)
      );
    }

  // A mission that was proposed with a subsistence stipend attached carries it
  // to whoever takes it (PLAN_STIPEND §13): the terms move onto the mission in
  // progress, and when a funder was already named the bilateral pledge opens
  // itself with their signature on it. Best-effort — the assignment stands
  // either way.
  if (chiluzh) {
    await carryStipendToMission(execFromContext(context), {
      openMissionId: String(openMissionId),
      mesimabetahalichId: String(chiluzh),
      projectId: String(projectId),
      recipientId: String(context.userId),
      hours: Number(omAttrs.noofhours) || null,
      iskvua: iskvua === true,
      missionName: String(omAttrs.name ?? ""),
    }).catch(() => null);
  }

    // 3. Inherit process anchors (partofs) from OpenMission → Mesimabetahalich
    try {
      const partofRes = await strapi.execute(
        '97getOpenMissionPartofs',
        { id: openMissionId },
        context.jwt,
        context.fetch
      );
      const partofIds: string[] =
        partofRes?.data?.openMission?.data?.attributes?.partofs?.data?.map((e: any) => String(e.id)) ?? [];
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

    // 4. Create Monter for recurring missions (iskvua)
    if (iskvua) {
      const startDate =
        sqedualed && new Date(sqedualed) > now ? sqedualed : nowISO;
      const monterQuery = `mutation {
        createMonter(data: {
          mesimabetahalich: "${chiluzh}",
          ani: "mesimabetahalich"
          start: "${startDate}"
          ${deadline ? `finish: "${deadline}"` : ''}
        }) { data { id } }
      }`;
      await context.fetch(graphqlUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ query: monterQuery }),
      });
    }

    // 5. Update acts (tasks from OpenMission): mark as assigned to this user
    for (const act of acts) {
      try {
        await strapi.execute(
          '31updateTask',
          {
            id: act.id,
            myIshur: true,
            isAssigned: true,
            uid: [String(context.userId)],
            mesimabetahaliches: [chiluzh],
          },
          context.jwt,
          context.fetch
        );
      } catch {
        // Non-fatal
      }
    }

    // 6. Update user.askeds (keep consistent state)
    const newAskedIds = [...existingAskedIds.map(String), String(openMissionId)];
    await strapi.execute(
      '81updateAskeds',
      { userId: context.userId, askedsList: newAskedIds },
      context.jwt,
      context.fetch
    );

    const acceptedRules = await acceptShownRoleRules((qid, vars) => strapi.execute(qid, vars, context.jwt, context.fetch), String(context.userId), {
      projectId: String(projectId),
      openMissionId: String(openMissionId),
      roleIds: (omAttrs.tafkidims?.data ?? []).map((t: any) => String(t.id)),
      ruleIds: params.acceptedRuleIds
    });

    return {
      data: { mesimabetahalichId: chiluzh, openMissionId, solo: true, acceptedRules },
      updateStrategy: { type: 'none' },
    };
  }

  // ── NORMAL CASE: multi-member project → create Ask with vote ─────────────

  // One standing candidacy per person per opening. A second call (a double
  // click, the MCP tool and the site button, an agent retrying) returns the
  // Ask already on the table instead of opening a parallel vote on the same
  // terms — two of them split the members' signatures and the updates feed
  // counts the candidate twice. A lapsed Ask is revived (reviveLapsedAsk),
  // not duplicated either, so only an open one short-circuits here.
  const standing = await findStandingAsk(strapi, context, String(openMissionId));
  if (standing) {
    return {
      data: {
        askId: standing,
        openMissionId,
        alreadyApplied: true,
        voteUrl: voteHref(String(projectId), 'ask', standing),
        message: 'Already applied: this candidacy is already open on this mission. Nothing new was sent.',
      },
      updateStrategy: { type: 'none' },
    };
  }

  // Add initial vote (current user is a project member)
  const vote = memberIds.includes(String(context.userId))
    ? [{ what: true, users_permissions_user: context.userId, ide: parseInt(String(context.userId), 10), zman: nowISO }]
    : undefined;

  // Update user.askeds with the new open mission appended
  const newAskedIds = [...existingAskedIds.map(String), String(openMissionId)];
  await strapi.execute(
    '81updateAskeds',
    { userId: context.userId, askedsList: newAskedIds },
    context.jwt,
    context.fetch
  );

  // Create Ask
  const askRes = await strapi.execute(
    '81.5createAsk',
    {
      userId: context.userId,
      openMissionId,
      projectId,
      publishedAt: nowISO,
      vote,
    },
    context.jwt,
    context.fetch
  );
  const askId = askRes?.data?.createAsk?.data?.id;
  if (!askId) throw new Error('Failed to create Ask');

  if (dealGap) await notifyDealClients(notifier, context, dealGap, null);

  // Stated on the request; the acceptance copies it onto the assignment.
  const commitment = statedCommitment(params);
  if (commitment) {
    await setAskCommitment(asShiftUser(context), String(askId), commitment).catch((e) =>
      console.error('[applyToMission] shift commitment not saved:', e)
    );
  }

  // Create Timegrama deadline ONLY when the applicant is a rikma member (Path C:
  // their own favorable vote already exists, so the auto-approval clock can run).
  // For an external candidate (Path A) the timegrama is deferred until a member
  // first engages — created then by addVote (the ask vote path).
  // When silence approves this candidacy; null while nobody has engaged yet.
  let silenceDeadline: string | null = null;
  if (memberIds.includes(String(context.userId))) {
    const resMs: Record<string, number> = {
      feh: 48 * 3_600_000,
      sth: 72 * 3_600_000,
      nsh: 96 * 3_600_000,
      sevend: 168 * 3_600_000,
    };
    const offsetMs = resMs[restime] ?? 0;
    if (offsetMs > 0) {
      const deadline = new Date(now.getTime() + offsetMs);
      silenceDeadline = deadline.toISOString();
      await strapi.execute(
        '82createTimegramaForAsk',
        { date: deadline.toISOString(), whatami: 'ask', askId },
        context.jwt,
        context.fetch
      );
    }
  }

  const acceptedRules = await acceptShownRoleRules((qid, vars) => strapi.execute(qid, vars, context.jwt, context.fetch), String(context.userId), {
    projectId: String(projectId),
    openMissionId: String(openMissionId),
    ruleIds: params.acceptedRuleIds
  });

  return {
    data: { askId, openMissionId, acceptedRules, silenceDeadline },
    updateStrategy: { type: 'none' },
  };
};

export const applyToMissionConfig: ActionConfig = {
  key: 'applyToMission',
  description: 'Apply to an open mission. Concierge missions (no projectId): creates volunteer ratsonProposal on the linked wish. Solo project (1 member = self): creates Mesimabetahalich directly + archives OpenMission. Multi-member project: creates Ask + Timegrama deadline. Updates user.askeds in all cases.',
  graphqlOperation: applyToMissionHandler,

  paramSchema: {
    openMissionId: { type: 'string', required: true },
    // projectId is optional: concierge open missions (source='concierge') have no
    // project — the action detects this and routes to the ratsonProposal flow instead.
    projectId: { type: 'string', required: false },
    // Shift commitment per cycle, for a mission staffed in shifts (PLAN_SHIFTS §3.8).
    shiftsMin: { type: 'number', required: false },
    shiftsMax: { type: 'number', required: false },
    // The role rules the page showed with the mission's terms (PLAN_SHOP_OPERATIONS §2.3).
    acceptedRuleIds: { type: 'array', required: false },
  },

  authRules: [{ type: 'jwt' }],

  notification: {
    // A repeat call that returned the standing Ask told nobody anything new.
    when: (_p, r) => r?.data?.alreadyApplied !== true,
    recipients: { type: 'projectMembers', config: { projectIdParam: 'projectId' } },
    templates: {
      title: { he: 'בקשה לביצוע משימה', en: 'Mission application' },
      body: { he: 'יש בקשה חדשה לביצוע משימה בפרויקט', en: 'A new mission application was submitted' },
    },
    intent: 'consent',
    subject: (p, r) => noticeSubject('ask', r?.data?.askId, p.projectId),
    metadata: { type: 'missionApplication', url: 'lev' },
  },

  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p, r) =>
      scopeList([scope('project', p.projectId), scope('mission', p.openMissionId), decisionScope('ask', r?.data?.askId), scope('mission', r?.data?.mesimabetahalichId)]),
  },
};
