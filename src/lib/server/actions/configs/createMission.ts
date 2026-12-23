/**
 * Action: createMission
 *
 * Server-authoritative mission creation. Handles all 4 branches:
 *
 * Branch 1 — Multi-user, open vote (Pendm)
 *   userCount > 1 && !assignedUserId
 *   → createMission (if new) → createPendm (with initial YES vote)
 *     → createTimegrama(pendm) → notification(kind:'pend')
 *
 * Branch 2 — Multi-user, assigned to specific member (OpenMission + Ask)
 *   userCount > 1 && assignedUserId set
 *   → createMission (if new) → createOpenMission(rishon, archived:true, isRishon:true)
 *     → createAsk(open_mission, assignedUser, initial vote)
 *     → createTimegrama(ask) → notification(kind:'pendAsk')
 *
 * Branch 3 — Solo project, open (OpenMission isRishon:false)
 *   userCount === 1 && !assignedUserId
 *   → createMission (if new) → createOpenMission(isRishon:false)
 *
 * Branch 4 — Solo project, assigned to self (Mesimabetahalich)
 *   userCount === 1 && assignedUserId === context.userId (self)
 *   → createMission (if new) → createMesimabetahalich(userId=self)
 *
 * After entity creation (all branches):
 *   → attachEntityToProcess (if processId)
 *   → createTask for each checklist item
 *
 * Client sends pre-resolved IDs (skill IDs, role IDs, workway IDs, vallue IDs)
 * so the server doesn't need to look up names.
 */

import { noticeSubject } from '$lib/notices/links';
import { ENTRY_CURRENCY_PARAM, entryFields, normalizeEntry } from '$lib/server/money/normalizeEntry.js';
import { rikmaCurrency } from '$lib/money/resolve.js';
import { storedBase } from '$lib/missions/riskRate';
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { calcDeadlineMs, restimeLabel, voteUrl } from './actionUtils.js';
import { createMissionConsentSpec } from '$lib/consent/specs/s2b';
import { matchOpenMissionToUsers } from '$lib/server/matching/engine';
import {
  inviteToOpenMission,
  normalizeInviteEmail,
  type MissionInviteOutcome
} from '$lib/server/invites/missionInvite.js';
import { storePendingInvite } from '$lib/server/invites/pendingInvites.js';
import { normalizeNeed } from '$lib/missions/headcount.js';
import { validatePattern } from '$lib/shifts/pattern.js';
import { shiftsEnabled } from '$lib/server/shifts/mode.js';
import { asUser as asShiftUser } from '$lib/server/shifts/exec.js';
import { createPlan } from '$lib/server/shifts/store.js';
import { findOrCreateMissionTemplate } from '$lib/server/missions/missionTemplate.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';
import { backfillPayload, readBackfillEntries } from '$lib/recurring/backfill';
import {
  missionBackfillBook,
  missionBackfillCycles,
  missionBackfillProblem
} from '$lib/recurring/missionBackfill';
import { settleMissionBackfill } from '$lib/server/missions/settleMissionBackfill';

interface ChecklistItem {
  shem: string;
  des?: string;
  link?: string;
  dateS?: string;
  dateF?: string;
}

function buildLocationInput(
  isOnline?: boolean,
  lat?: number | null,
  lng?: number | null,
  radius?: number | null,
  location_hint?: string | null
): Record<string, unknown> | null {
  if (lat == null && lng == null && !location_hint && isOnline === undefined) return null;
  const loc: Record<string, unknown> = {};
  if (lat != null) loc.lat = lat;
  if (lng != null) loc.lng = lng;
  if (radius != null) loc.radius = Math.round(radius);
  if (location_hint) loc.location_hint = location_hint;
  if (isOnline === true) loc.location_mode = 'online';
  return Object.keys(loc).length > 0 ? loc : null;
}

const handler: ActionExecutionHandler = async (params, context, { strapi, notifier }) => {
  const {
    projectId,
    existingMissionId,
    missionName,
    descrip,
    skillIds = [],
    roleIds = [],
    workwayIds = [],
    vallueIds = [],
    nhours = 0,
    valph: valphTyped = 0,
    // How much of `valph` the hour is worth without the risk (riskRate.ts): the
    // rikma votes on both numbers. Absent = no premium.
    baseRate: baseRateTyped,
    iskvua = false,
    howMeny,              // how many people the mission needs (PLAN_SHIFTS §2)
    dateStart,
    dateEnd,
    publicklinks,
    privatlinks,
    spnot,
    assignedUserId,       // set → assigned to someone; null/absent → open
    checklist = [],
    processId,
    isOnline,
    lat,
    lng,
    radius,
    location_hint,
    // The mission's own subsistence-stipend need (PLAN_STIPEND §13): "this
    // mission also wants ₪X an hour of living money, and here is whether it
    // dilutes". Stated on the proposal so the rikma answers both in one vote.
    stipendRate: stipendRateTyped,
    stipendCostShare,
    stipendMode,
    stipendFunderId,
    // "This mission needs to be staffed at these hours" (PLAN_SHIFTS §13.6):
    // part of the proposal, so the rikma answers it in the same vote.
    shiftPlan,
    // "Invite someone new to this mission" (PLAN_INVITE_PARTNER_TO_MISSION):
    // the mission stays open; the invitee offers themselves and the rikma
    // approves as usual. `{ email? }` — without an email it is a link-only invite.
    invite,
  } = params;

  const { userId } = context;

  // Checked before anything is written, so a bad address cannot leave a
  // mission behind whose invite was silently lost.
  const wantsInvite = invite != null && typeof invite === 'object';
  const inviteEmail = wantsInvite ? normalizeInviteEmail((invite as any).email) : undefined;
  if (wantsInvite && assignedUserId) {
    throw new Error('A mission with an invite is open — it cannot also be assigned');
  }
  const now = new Date();
  const nowISO = now.toISOString();

  // Validated before anything is written: a bad pattern must not leave half a
  // mission behind. Ignored entirely while SHIFTS=off.
  const planToCreate = shiftsEnabled() && shiftPlan ? checkedShiftPlan(shiftPlan) : null;

  // 1. Fetch project to determine member count and restime
  const projRes = await strapi.execute(
    '128getProjectMembersAndRestime',
    { pid: projectId },
    context.jwt,
    context.fetch,
  );
  const projAttrs = projRes?.data?.project?.data?.attributes;
  if (!projAttrs) throw new Error('Project not found');

  const members: any[] = projAttrs.user_1s?.data ?? [];
  const userCount = members.length;
  const restime: string = projAttrs.restime ?? 'feh';
  const deadlineISO = new Date(Date.now() + calcDeadlineMs(restime)).toISOString();

  // A multi-member rikma votes on the mission first, and inviting someone to
  // a mission it has not approved would be acting for it — so the invite waits
  // on the pendm and is emailed when it matures (pendingInvites.ts). Nobody is
  // there to hand a link to at that moment, so here the email is required.
  if (wantsInvite && userCount > 1 && !inviteEmail) {
    throw new Error('An invite in a rikma that votes needs an email — it is sent when the vote matures');
  }

  // Past months of a recurring mission ($lib/recurring/missionBackfill) — only at
  // creation, and only for a named member: the creator, or another member who
  // must then agree explicitly. Checked before anything is written. In a rikma
  // of one the form sends `'self'` as the assignee.
  const assignedToMember =
    userCount > 1 ? members.some((m) => String(m.id) === String(assignedUserId ?? '')) : Boolean(assignedUserId);
  const backfillProblem = missionBackfillProblem(params.backfill, {
    iskvua: iskvua === true,
    isAssigned: assignedToMember,
    anchor: dateStart
  });
  if (backfillProblem) throw new Error(backfillProblem);
  const backfillCycles =
    readBackfillEntries(params.backfill).length > 0
      ? missionBackfillCycles(params.backfill, { anchor: dateStart })
      : [];

  // Context for the case-specific notifications sent at the end of the handler.
  const projectName: string = projAttrs.projectName ?? '';
  const projectPic: string =
    projAttrs.profilePic?.data?.attributes?.url ??
    'https://1lev1.com/brand/icon-coin-192.png';
  const memberName = (id: unknown): string =>
    members.find((m) => String(m.id) === String(id))?.attributes?.username ?? '';
  const creatorName = memberName(userId);

  // 2. The catalogue template. `missionName` is unique there, so a name that
  //    already exists reuses its template instead of failing the whole publish.
  let missionId: string;
  let templateCreated = false;
  if (existingMissionId) {
    missionId = String(existingMissionId);
  } else {
    const template = await findOrCreateMissionTemplate(
      strapi,
      {
        missionName,
        descrip: descrip ?? null,
        skills: skillIds,
        tafkidims: roleIds,
        publishedAt: deadlineISO,
      },
      context.jwt,
      context.fetch,
    );
    missionId = template.id;
    templateCreated = template.created;
  }

  const locationInput = buildLocationInput(isOnline, lat, lng, radius, location_hint);

  // The hourly value and the stipend were typed in the proposer's currency;
  // the rikma counts in its own (PLAN_MULTI_CURRENCY C5). One rate for both.
  const entry = await normalizeEntry({
    amounts: {
      valph: Number(valphTyped) || 0,
      baseRate: baseRateTyped != null ? Number(baseRateTyped) : null,
      stipendRate: Number(stipendRateTyped) > 0 ? Number(stipendRateTyped) : null
    },
    entryCurrency: params.entryCurrency,
    projectId,
    jwt: context.jwt as string,
    fetchFn: context.fetch as typeof fetch,
    rikmaCurrency: rikmaCurrency(projAttrs)
  });
  const valph = entry.values.valph ?? 0;
  const baseRate = storedBase(valph, entry.values.baseRate);
  const stipendRate = entry.values.stipendRate;

  // A stipend rate above the mission's own market rate would drive the
  // recipient's equity negative — the same guard the pledge action applies,
  // enforced here so a mission can never be *created* carrying illegal terms.
  const rate = Number(stipendRate) > 0 ? Number(stipendRate) : null;
  if (rate != null && Number(valph) > 0 && rate > Number(valph)) {
    throw new Error(
      'The stipend rate cannot exceed the mission’s own hourly value — that would push the recipient’s equity below zero',
    );
  }
  const stipendFields: Record<string, unknown> = rate == null
    ? {}
    : {
        stipendRate: rate,
        // α: 1 (the default) = the recipient carries it and nobody is diluted.
        stipendCostShare:
          stipendCostShare != null ? Math.min(1, Math.max(0, Number(stipendCostShare))) : 1,
        // `advance` was removed as a choice; a value arriving from an old
        // client is read as the gift it always behaved like.
        stipendMode:
          stipendMode === 'gift' || stipendMode === 'advance' ? 'gift' : 'equity',
        ...(stipendFunderId ? { stipendFunder: String(stipendFunderId) } : {}),
      };

  // 2b. Fire-and-forget: create Strapi localizations for newly created Mission entries
  if (templateCreated && missionId) {
    const sourceLocale = (context as any).lang ?? 'he';
    // Use the request-scoped fetch so the request carries auth cookies
    (context.fetch('/api/translations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentType: 'missions', entryId: Number(missionId), sourceLocale }),
    }).catch((e: unknown) => {
      console.warn('[createMission] localization trigger failed:', e);
    })) as Promise<void>;
  }

  // Common fields for OpenMission / Pendm
  const commonFields: Record<string, unknown> = {
    projectId,
    missionId,
    name: missionName,
    descrip: descrip ?? null,
    skills: skillIds,
    tafkidims: roleIds,
    workWays: workwayIds,
    vallues: vallueIds,
    noofhours: nhours > 0 ? nhours : null,
    perhour: valph > 0 ? valph : null,
    baseRate,
    iskvua,
    // An assigned mission is an offer to ONE named person (branch 2): its
    // OpenMission is created archived and is never offered to anyone else, so
    // a multi-seat need only makes sense published open.
    howMeny: assignedUserId ? 1 : normalizeNeed(howMeny),
    isshift: planToCreate != null,
    sqadualed: dateStart ?? null,
    dates: dateEnd ?? null,
    publicklinks: publicklinks ?? null,
    privatlinks: privatlinks ?? null,
    hearotMeyuchadot: spnot ?? null,
    publishedAt: nowISO,
    ...(locationInput ? { location: locationInput } : {}),
    ...stipendFields,
    ...entryFields(entry),
  };

  const initialVote = [
    {
      what: true,
      users_permissions_user: userId,
      ide: parseInt(String(userId), 10),
      order: 0,
      zman: nowISO,
    },
  ];

  let createdEntityId: string | null = null;
  let createdEntityType: string | null = null;
  let notificationKind: string | null = null;
  let createdAskId: string | null = null;
  let inviteOutcome: MissionInviteOutcome | null = null;
  let backfillNotBooked = false;

  // ── BRANCH 1: Multi-user, open vote → Pendm ──────────────────────────────
  if (userCount > 1 && !assignedUserId) {
    const pendmRes = await strapi.execute(
      '163createPendm',
      { ...commonFields, users: initialVote },
      context.jwt,
      context.fetch,
    );
    createdEntityId = pendmRes?.data?.createPendm?.data?.id;
    if (!createdEntityId) throw new Error('Failed to create Pendm');
    createdEntityType = 'pendm';

    await strapi.execute(
      '165createTimegramaForPendm',
      { date: deadlineISO, pendmId: createdEntityId },
      context.jwt,
      context.fetch,
    );
    notificationKind = 'pend';

    if (wantsInvite && inviteEmail) {
      const stored = await storePendingInvite(
        'pendm',
        String(createdEntityId),
        { email: inviteEmail, invitedBy: String(userId), at: nowISO, lang: context.lang },
        strapi,
      );
      inviteOutcome = { result: stored ? 'pendingVote' : 'notStored' };
    }
  }
  // ── BRANCH 2: Multi-user, assigned → OpenMission + Ask ───────────────────
  else if (userCount > 1 && assignedUserId) {
    const openRes = await strapi.execute(
      '164createOpenMission',
      {
        ...commonFields,
        isRishon: true,
        rishon: String(assignedUserId),
        archived: true,
      },
      context.jwt,
      context.fetch,
    );
    createdEntityId = openRes?.data?.createOpenMission?.data?.id;
    if (!createdEntityId) throw new Error('Failed to create OpenMission (branch 2)');
    createdEntityType = 'openMission';

    // The past months go on the request itself, so the rikma signs them together
    // with the mission, in one vote, and acceptance reads them from there. Before
    // the Ask: a table that was not saved must not reach a vote without it.
    if (backfillCycles.length > 0) {
      await strapi.execute(
        'setOpenMissionBackfill',
        { id: createdEntityId, backfill: backfillPayload(backfillCycles) },
        context.jwt,
        context.fetch,
      );
    }

    // Create Ask for the assigned person
    const askRes = await strapi.execute(
      '81.5createAsk',
      {
        userId: String(assignedUserId),
        openMissionId: createdEntityId,
        projectId,
        publishedAt: nowISO,
        vote: initialVote,
      },
      context.jwt,
      context.fetch,
    );
    const askId = askRes?.data?.createAsk?.data?.id;
    if (askId) {
      createdAskId = String(askId);
      await strapi.execute(
        '82createTimegramaForAsk',
        { date: deadlineISO, whatami: 'ask', askId },
        context.jwt,
        context.fetch,
      );
    }
    notificationKind = 'pendAsk';
  }
  // ── BRANCH 3: Solo, open → OpenMission (isRishon:false) ──────────────────
  else if (userCount <= 1 && !assignedUserId) {
    const openRes = await strapi.execute(
      '164createOpenMission',
      {
        ...commonFields,
        isRishon: false,
        rishon: null,
        archived: false,
      },
      context.jwt,
      context.fetch,
    );
    createdEntityId = openRes?.data?.createOpenMission?.data?.id;
    if (!createdEntityId) throw new Error('Failed to create OpenMission (branch 3)');
    createdEntityType = 'openMission';

    // Tag every relevant user with a match-suggestion (+ email) so the lev
    // page can pull ready-made suggestions instead of matching client-side.
    await matchOpenMissionToUsers(String(createdEntityId), 'missionCreated', {
      strapi,
      fetch: context.fetch,
      lang: context.lang
    });

    if (wantsInvite) {
      inviteOutcome = await inviteToOpenMission(
        {
          projectId: String(projectId),
          projectName,
          openMissionId: String(createdEntityId),
          missionName,
          inviterId: String(userId),
          email: inviteEmail
        },
        { strapi, fetch: context.fetch, lang: context.lang }
      );
    }
  }
  // ── BRANCH 4: Solo, self-assigned → Mesimabetahalich ─────────────────────
  else {
    // userCount <= 1 && assignedUserId (= self)
    const mbRes = await strapi.execute(
      '72createMesimabetahalich',
      {
        projectId,
        missId: missionId,
        userId: String(userId),
        openmissionName: missionName,
        missionDetails: descrip ?? null,
        nhours: nhours > 0 ? nhours : 0,
        valph: valph > 0 ? valph : 0,
        baseRate,
        iskvua,
        hearotMeyuchadot: spnot ?? null,
        privatlinks: privatlinks ?? null,
        publicklinks: publicklinks ?? null,
        tafkidims: roleIds,
        publishedAt: nowISO,
        sqedualed: dateStart ?? null,
        deadline: dateEnd ?? null,
        ...stipendFields,
        ...entryFields(entry),
      },
      context.jwt,
      context.fetch,
    );
    createdEntityId = mbRes?.data?.createMesimabetahalich?.data?.id;
    if (!createdEntityId) throw new Error('Failed to create Mesimabetahalich');
    createdEntityType = 'mesimabetahalich';

    // A solo creator is the whole quorum, so the months are booked now. The
    // mission stands either way; report it instead of inviting a second one.
    if (backfillCycles.length > 0) {
      try {
        await settleMissionBackfill(
          (qid, vars) => strapi.execute(qid, vars, context.jwt, context.fetch),
          {
            missionId: String(createdEntityId),
            projectId: String(projectId),
            templateId: String(missionId),
            name: missionName,
            userId: String(userId),
            rate: valph,
            plannedHours: nhours,
            cycles: backfillCycles,
          },
        );
      } catch (e) {
        backfillNotBooked = true;
        console.error('[createMission] past months not booked:', e);
      }
    }
  }

  // 3. Attach to process (if processId provided)
  if (processId && createdEntityId && createdEntityType) {
    await strapi.execute(
      'attachEntityToProcess',
      {
        processId: String(processId),
        projectId: String(projectId),
        entityType: createdEntityType,
        entityId: String(createdEntityId),
        name: missionName,
      },
      context.jwt,
      context.fetch,
    ).catch(() => {
      // Non-fatal: process attachment failure shouldn't block mission creation
    });
  }

  // 4. Create checklist tasks
  for (const item of (checklist as ChecklistItem[])) {
    const taskParams: Record<string, any> = {
      pid: projectId,
      shem: item.shem,
      des: item.des ?? null,
      link: item.link ?? null,
      publishedAt: nowISO,
      askId: userId,
      dateS: item.dateS ?? null,
      dateF: item.dateF ?? null,
      myIshur: null,
      assignedId: null,
    };
    // Wire the checklist task to the right entity type
    if (createdEntityType === 'pendm') {
      taskParams.pendm = createdEntityId;
      taskParams.open_mission = null;
      taskParams.mbId = null;
    } else if (createdEntityType === 'openMission') {
      taskParams.pendm = null;
      taskParams.open_mission = createdEntityId;
      taskParams.mbId = null;
    } else if (createdEntityType === 'mesimabetahalich') {
      taskParams.pendm = null;
      taskParams.open_mission = null;
      taskParams.mbId = [createdEntityId];
    }

    await strapi.execute('4crtask', taskParams, context.jwt, context.fetch).catch(() => {});
  }

  // 4b. The staffing plan. On a proposal (pendm) it waits, paused, for the vote
  //     that approves the mission; on a published mission it starts now. A
  //     self-assigned solo mission has no OpenMission to staff and gets none.
  let shiftPlanId: string | null = null;
  let shiftPlanError: string | null = null;
  if (planToCreate && createdEntityId && (createdEntityType === 'pendm' || createdEntityType === 'openMission')) {
    try {
      const plan = await createPlan(asShiftUser(context), {
        ...planToCreate,
        projectId: String(projectId),
        missionId: String(missionId),
        name: planToCreate.name || String(missionName ?? ''),
        ...(createdEntityType === 'pendm'
          ? { pendmId: String(createdEntityId), status: 'paused' as const }
          : { openMissionId: String(createdEntityId), status: 'active' as const })
      });
      shiftPlanId = plan.id;
    } catch (e) {
      // The mission stands; the plan can be added again. Say so rather than fail.
      shiftPlanError = e instanceof Error ? e.message.slice(0, 300) : 'shift plan failed';
      console.error('[createMission] shift plan not created:', e);
    }
  }

  // 5. Case-specific notifications (fire-and-forget — never block the response).
  //    Branch 1 (pendm): every member gets a deep link to the vote page plus an
  //    explanation that during the restime they may reshape the proposal.
  //    Branch 2 (assigned): the assigned member gets a personal invitation
  //    (nothing happens without their consent); the rest get the regular notice.
  //    Branches 3/4 are solo projects — nobody to notify.
  if (notifier && createdEntityId) {
    const restimeHe = restimeLabel(restime, 'he');
    const restimeEn = restimeLabel(restime, 'en');

    if (notificationKind === 'pend') {
      const url = voteUrl(projectId, 'pendm', createdEntityId);
      // Voters see the invite before they vote — it is part of what they approve.
      const invites = inviteOutcome?.result === 'pendingVote';
      const inviteNote = {
        he: invites ? ' ההצעה כוללת הזמנה של שותף חדש מחוץ לרקמה - היא תישלח רק אם המשימה תאושר.' : '',
        en: invites ? ' The proposal includes inviting a new partner from outside the rikma - it is sent only if the mission is approved.' : '',
      };
      notifier
        .notify(
          {
            recipients: {
              type: 'projectMembers',
              config: { projectIdParam: 'projectId', excludeSender: true },
            },
            templates: {
              title: {
                he: `משימה חדשה להצבעה: "${missionName}"`,
                en: `New mission up for a vote: "${missionName}"`,
              },
              body: {
                he: `${creatorName} הציע/ה ברקמה "${projectName}" את המשימה "${missionName}". במהלך ${restimeHe} של זמן התגובה אפשר לאשר, לפתוח שיחה או להציע גרסה מדויקת משלך - ההצעה משתנה כרצונך וההצעה האחרונה שעל השולחן מאושרת אוטומטית בתום הזמן.${inviteNote.he} לחצו להצבעה.`,
                en: `${creatorName} proposed the mission "${missionName}" in the "${projectName}" rikma. During the ${restimeEn} response window you can approve, open a discussion or counter with your own refined version - the proposal is yours to shape, and the last version on the table is auto-approved when time runs out.${inviteNote.en} Tap to vote.`,
              },
            },
            intent: 'consent',
            subject: () => noticeSubject('pendm', createdEntityId, projectId),
            emailTemplate: 'PendJustCreated',
            emailTemplateData: {
              un: creatorName,
              pl: projectPic,
              pn: projectName,
              kind: 'pend',
              rishon: '',
              name: missionName,
              restime,
              pid: projectId,
              eid: createdEntityId,
            },
            metadata: { type: 'voteUpdate', url },
          },
          params,
          { projectId, createdEntityId },
          context,
        )
        .catch((e: unknown) => console.warn('[createMission] pend notification failed:', e));
    } else if (notificationKind === 'pendAsk' && createdAskId) {
      const url = voteUrl(projectId, 'ask', createdAskId);
      const assigneeName = memberName(assignedUserId);
      const selfAssigned = String(assignedUserId) === String(userId);
      // Everyone is told before they vote: approving the mission books these hours.
      const pastHours = missionBackfillBook(backfillCycles, valph).hours;
      const pastNote = {
        he: backfillCycles.length ? ` ההצעה כוללת גם ${backfillCycles.length} חודשים קודמים, ${pastHours} שעות, שיירשמו עם אישור המשימה.` : '',
        en: backfillCycles.length ? ` The proposal also includes ${backfillCycles.length} past months, ${pastHours} hours, booked when the mission is approved.` : '',
      };

      // 5a. Personal invitation to the assigned member — recruiter style.
      //     Skipped when the creator took the mission themselves (self-proposal):
      //     no point inviting yourself; the other members still get 5b.
      if (!selfAssigned) notifier
        .notify(
          {
            recipients: { type: 'specificUsers', config: { userIdsParam: 'recipients' } },
            templates: {
              title: {
                he: `✨ ${creatorName} חושב/ת שרק את/ה מתאימ/ה למשימה "${missionName}"`,
                en: `✨ ${creatorName} thinks you're the one for "${missionName}"`,
              },
              body: {
                he: `ברקמה "${projectName}" נולדה משימה חדשה - "${missionName}" - ו${creatorName} בחר/ה דווקא בך.${pastNote.he} שום דבר לא קורה בלי ההסכמה שלך: המשימה תירשם על שמך רק אם תאשר/י אותה. יש לך ${restimeHe} לאשר, לדייק את התנאים בהצעה נגדית או לפתוח שיחה; אם לא תגיב/י עד אז, ההצעה תיפתח לכל החברים והרקמה תחפש מישהו אחר. לחצו כדי לצפות בכל הפרטים ולהצביע.`,
                en: `A new mission was born in "${projectName}" - "${missionName}" - and ${creatorName} picked you for it.${pastNote.en} Nothing happens without your consent: the mission is registered under your name only once you approve. You have ${restimeEn} to approve, refine the terms with a counter-offer or open a discussion; if you don't respond in time the offer opens up to everyone and the rikma looks for someone else. Tap to see the full details and vote.`,
              },
            },
            intent: 'consent',
            emailTemplate: 'MissionInvite',
            emailTemplateData: {
              un: creatorName,
              pl: projectPic,
              pn: projectName,
              name: missionName,
              descrip: descrip ?? '',
              nhours: nhours > 0 ? nhours : null,
              valph: valph > 0 ? valph : null,
              dateStart: dateStart ?? null,
              dateEnd: dateEnd ?? null,
              restime,
              pid: projectId,
              askId: createdAskId,
            },
            metadata: { type: 'voteUpdate', url, priority: 'high' },
          },
          { recipients: [String(assignedUserId)], projectId },
          { projectId, createdEntityId, askId: createdAskId },
          context,
        )
        .catch((e: unknown) => console.warn('[createMission] invite notification failed:', e));

      // 5b. Regular notice to the remaining members (not the sender, not the assignee).
      const otherMemberIds = members
        .map((m) => String(m.id))
        .filter((id) => id !== String(userId) && id !== String(assignedUserId));
      if (otherMemberIds.length > 0) {
        const memberTemplates = selfAssigned
          ? {
              title: {
                he: `${creatorName} מציע/ה לקחת את המשימה "${missionName}"`,
                en: `${creatorName} offers to take on "${missionName}"`,
              },
              body: {
                he: `${creatorName} הציע/ה ברקמה "${projectName}" את המשימה "${missionName}" ומציע/ה לבצע אותה בעצמו/ה.${pastNote.he} במהלך ${restimeHe} של זמן התגובה אפשר לאשר, לדייק את התנאים או לפתוח שיחה - ההצעה האחרונה שעל השולחן מאושרת אוטומטית בתום הזמן. לחצו להצבעה.`,
                en: `${creatorName} proposed the mission "${missionName}" in "${projectName}" and offers to carry it out themselves.${pastNote.en} During the ${restimeEn} response window you can approve, refine the terms or open a discussion - the last version on the table is auto-approved when time runs out. Tap to vote.`,
              },
            }
          : {
              title: {
                he: `משימה חדשה בדרך אל ${assigneeName}: "${missionName}"`,
                en: `New mission on its way to ${assigneeName}: "${missionName}"`,
              },
              body: {
                he: `${creatorName} הציע/ה ברקמה "${projectName}" את המשימה "${missionName}" והועיד/ה אותה ל${assigneeName}.${pastNote.he} ההצעה ממתינה להסכמתו/ה, וגם אתם מוזמנים להביע עמדה, לדייק או לפתוח שיחה במהלך ${restimeHe} של זמן התגובה. לחצו להצבעה.`,
                en: `${creatorName} proposed the mission "${missionName}" in "${projectName}" and offered it to ${assigneeName}.${pastNote.en} It now awaits their consent - and you too can weigh in, refine or open a discussion during the ${restimeEn} response window. Tap to vote.`,
              },
            };
        notifier
          .notify(
            {
              recipients: { type: 'specificUsers', config: { userIdsParam: 'recipients' } },
              templates: memberTemplates,
              intent: 'consent',
              emailTemplate: 'PendJustCreated',
              emailTemplateData: {
                un: creatorName,
                pl: projectPic,
                pn: projectName,
                kind: 'pendAsk',
                rishon: assigneeName,
                name: missionName,
                restime,
                pid: projectId,
                eid: createdAskId,
              },
              metadata: { type: 'voteUpdate', url },
            },
            { recipients: otherMemberIds, projectId },
            { projectId, createdEntityId, askId: createdAskId },
            context,
          )
          .catch((e: unknown) => console.warn('[createMission] pendAsk notification failed:', e));
      }
    }
  }

  return {
    data: {
      missionId,
      createdEntityId,
      createdEntityType,
      askId: createdAskId,
      notificationKind,
      userCount,
      shiftPlanId,
      shiftPlanError,
      invite: inviteOutcome,
      backfillNotBooked,
    },
    updateStrategy: { type: 'none' },
  };
};

/**
 * The plan as the client sent it, checked. Only the pattern and the timing
 * fields are taken — nothing else a client adds can reach the collection.
 */
function checkedShiftPlan(raw: any) {
  const pattern = raw?.pattern;
  const issues = validatePattern(pattern);
  if (!pattern || issues.length) {
    throw new Error(`Invalid shift pattern: ${issues.map((i) => `${i.path}:${i.code}`).join(', ') || 'missing'}`);
  }
  if (!(pattern.days ?? []).some((d: any) => (d.windows ?? []).length)) {
    throw new Error('Invalid shift pattern: no staffed window');
  }
  const int = (v: unknown, min: number) =>
    v == null || v === '' || !Number.isFinite(Number(v)) ? null : Math.max(min, Math.floor(Number(v)));
  return {
    name: typeof raw.name === 'string' ? raw.name.slice(0, 200) : '',
    pattern,
    timezone: typeof raw.timezone === 'string' && raw.timezone ? raw.timezone : null,
    cycleDays: int(raw.cycleDays, 1),
    closeOffsetHours: int(raw.closeOffsetHours, 0),
    draftWindowHours: int(raw.draftWindowHours, 0),
    minRestHours: int(raw.minRestHours, 0)
  };
}

export const createMissionConfig: ActionConfig = {
  key: 'createMission',
  // S2b shadow event (mission.create) — signed client-side via
  // shadowSignRegistry after the server returns missionId/createdEntityId.
  consentSpec: createMissionConsentSpec,
  description:
    'Create a mission with all 4 branches: Pendm (multi-user open vote), OpenMission+Ask (multi-user assigned), OpenMission solo, or Mesimabetahalich (self-assigned solo). Server resolves user count and deadline from project.',
  graphqlOperation: handler,

  paramSchema: {
    projectId:          { type: 'string',  required: true,  description: 'Project ID' },
    existingMissionId:  { type: 'string',  required: false, description: 'Reuse existing Mission entity ID (edit mode). Without it, a catalogue template with the same missionName is reused; one is created only when the name is new' },
    missionName:        { type: 'string',  required: true,  description: 'Mission name' },
    descrip:            { type: 'string',  required: false, description: 'Rich-text description (HTML)' },
    skillIds:           { type: 'array',   required: false, description: 'Skill entity IDs' },
    roleIds:            { type: 'array',   required: false, description: 'Role (tafkidim) entity IDs' },
    workwayIds:         { type: 'array',   required: false, description: 'WorkWay entity IDs' },
    vallueIds:          { type: 'array',   required: false, description: 'Vallue entity IDs from project' },
    nhours:             { type: 'number',  required: false, description: 'Number of hours' },
    valph:              { type: 'number',  required: false, description: 'Value per hour' },
    baseRate:           { type: 'number',  required: false, description: 'What of `valph` the hour is worth without the risk premium agreed for this mission (< valph). Omit when there is no premium' },
    entryCurrency:      ENTRY_CURRENCY_PARAM,
    iskvua:             { type: 'boolean', required: false, description: 'Is recurring mission' },
    backfill:           { type: 'array',   required: false, description: 'Recurring mission only, at creation only, assigned to a member only (the creator, or another member who must agree explicitly): the hours of each past month, [{ key: "YYYY-MM", amount }]. Signed with the mission and booked on activation — src/lib/recurring/missionBackfill.ts' },
    howMeny:            { type: 'number',  required: false, description: 'How many people the mission needs (default 1). The OpenMission stays open, and other candidacies stay valid, until that many have joined — docs/inprogress/PLAN_SHIFTS.md §2' },
    shiftPlan:          { type: 'object',  required: false, description: 'Staffing plan { pattern, name?, timezone?, cycleDays?, closeOffsetHours?, draftWindowHours?, minRestHours? } — created with the mission; waits for the vote on a proposal. Ignored while SHIFTS=off — docs/inprogress/PLAN_SHIFTS.md §13.6' },
    dateStart:          { type: 'string',  required: false, description: 'Start date ISO string' },
    dateEnd:            { type: 'string',  required: false, description: 'End date ISO string' },
    isOnline:           { type: 'boolean', required: false, description: 'Whether the mission can happen online' },
    lat:                { type: 'number',  required: false, description: 'Mission latitude' },
    lng:                { type: 'number',  required: false, description: 'Mission longitude' },
    radius:             { type: 'number',  required: false, description: 'Mission service radius in km' },
    location_hint:      { type: 'string',  required: false, description: 'Human-readable location hint' },
    publicklinks:       { type: 'string',  required: false, description: 'Public links' },
    privatlinks:        { type: 'string',  required: false, description: 'Private links' },
    spnot:              { type: 'string',  required: false, description: 'Special notes (hearotMeyuchadot)' },
    assignedUserId:     { type: 'string',  required: false, description: 'Assigned user ID (branch 2: specific member, branch 4: self = context.userId)' },
    checklist:          { type: 'array',   required: false, description: 'Checklist tasks [{shem, des?, link?, dateS?, dateF?}]' },
    processId:          { type: 'string',  required: false, description: 'Process ID to attach created entity to' },
    stipendRate:        { type: 'number',  required: false, description: "Subsistence stipend this mission comes with, in the rikma's currency per approved hour (≤ valph)" },
    stipendCostShare:   { type: 'number',  required: false, description: 'α — 1 (default) the recipient carries it and nobody is diluted, 0 the whole rikma does' },
    stipendMode:        { type: 'string',  required: false, description: 'equity (default) | gift' },
    stipendFunderId:    { type: 'string',  required: false, description: 'Member offering to fund it, when there already is one' },
    invite:             { type: 'object',  required: false, description: 'Invite someone new to this open mission: { email? }. Solo rikma → sent now, data.invite { result, link }; a rikma that votes needs the email and gets { result: pendingVote } — it is sent when the pendm matures. Cannot be combined with assignedUserId — docs/done/PLAN_INVITE_PARTNER_TO_MISSION.md' },
  },

  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Must be a project member to create a mission',
    },
  ],

  // Notifications are sent from the handler itself (case-specific per branch:
  // pendm open vote / personal invitation to an assigned member / regular
  // member notice) — no static notification config here to avoid doubles.

  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p, r) =>
      scopeList([
        scope('project', p.projectId),
        r?.data?.createdEntityType === 'pendm'
          ? decisionScope('pendm', r?.data?.createdEntityId)
          : scope('mission', r?.data?.createdEntityId),
      ]),
  },
};
