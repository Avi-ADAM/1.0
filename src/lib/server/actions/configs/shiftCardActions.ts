/**
 * The shift actions behind the heart's cards (docs/inprogress/PLAN_SHIFTS.md §7, §7.1, §7.2).
 *
 *   getShiftWork          — which cards I have (declare / my draft / holes)
 *   releaseShiftAssignment — I cannot come after all. Never blocked, never
 *                           penalised: the place goes back, the next person in
 *                           line is told at once, and the balance simply
 *                           stops counting it as mine.
 *   claimShiftHole        — "I'll take it". Allowed even beyond my agreed
 *                           maximum: a person may always choose to do more;
 *                           only the algorithm may not choose it for them.
 *   reopenForShiftHole    — "open the mission to one more candidate". Silence
 *                           at the cycle's close does the same (engine.ts);
 *                           this only makes it happen sooner.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { shiftError } from '$lib/shifts/errors.js';
import { asUser } from '$lib/server/shifts/exec.js';
import { shiftsEnabled, shiftsLive, shiftsMode } from '$lib/server/shifts/mode.js';
import { loadShiftWork, EMPTY_WORK } from '$lib/server/shifts/work.js';
import {
  createAssignment,
  loadAssignment,
  loadCommitments,
  loadPeriod,
  loadPlanForPendm,
  loadShift,
  loadWindow,
  markPeriodReopened,
  recruitOneMore,
  updateAssignment,
  upsertDeclaration
} from '$lib/server/shifts/store.js';
import { coverageOf, nextInLine } from '$lib/shifts/coverage.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

const skipped = (why: string) => ({ data: { skipped: true, reason: why }, updateStrategy: { type: 'none' as const } });

// ── getShiftWork ─────────────────────────────────────────────────────────────

const getShiftWork: ActionExecutionHandler = async (_params, context) => {
  if (!shiftsEnabled()) return { data: EMPTY_WORK, updateStrategy: { type: 'none' } };
  const work = await loadShiftWork(asUser(context), String(context.userId), shiftsMode());
  return { data: work, updateStrategy: { type: 'none' } };
};

export const getShiftWorkConfig: ActionConfig = {
  key: 'getShiftWork',
  description: "The caller's shift cards: cycles to declare for, published drafts they are in, and coming holes.",
  graphqlOperation: getShiftWork,
  paramSchema: {},
  authRules: [{ type: 'jwt' }],
  updateStrategy: { type: 'none' }
};

// ── getPendmShiftPlan ────────────────────────────────────────────────────────

// The staffing hours a mission proposal carries, for the vote card and the
// negotiation form: members approve them in the same vote as the mission, so
// they must be able to see them there. Read-only; the pattern only.
const getPendmShiftPlan: ActionExecutionHandler = async (params, context) => {
  if (!shiftsEnabled()) return { data: { plan: null }, updateStrategy: { type: 'none' } };
  const plan = await loadPlanForPendm(asUser(context), String(params.pendmId));
  // A plan hangs on its own rikma; never answer for another one's proposal.
  if (!plan || (plan.projectId && plan.projectId !== String(params.projectId))) {
    return { data: { plan: null }, updateStrategy: { type: 'none' } };
  }
  return {
    data: {
      plan: { id: plan.id, pattern: plan.pattern, timezone: plan.timezone, cycleDays: plan.cycleDays },
      previous: await previousShiftTerms(context, String(params.pendmId))
    },
    updateStrategy: { type: 'none' }
  };
};

/**
 * The hours as they stood before the latest round that changed them, from the
 * round's snapshot (`negopendmission.shiftPattern`). Best effort: a Strapi
 * without that field yet answers with an error, which only means "no history".
 */
async function previousShiftTerms(context: any, pendmId: string) {
  try {
    const res = await asUser(context)(
      `query ($id: ID!) { negopendmissions(filters: { pendm: { id: { eq: $id } } }, sort: "createdAt:desc", pagination: { limit: 50 }) {
        data { id attributes { createdAt shiftPattern } } } }`,
      { id: pendmId }
    );
    if (res?.errors?.length) return null;
    const hit = (res?.data?.negopendmissions?.data ?? []).find((n: any) => n?.attributes?.shiftPattern != null);
    if (!hit) return null;
    const sp = hit.attributes.shiftPattern;
    return { enabled: sp.enabled === true, pattern: sp.enabled === true ? (sp.pattern ?? null) : null, at: hit.attributes.createdAt ?? null };
  } catch {
    return null;
  }
}

export const getPendmShiftPlanConfig: ActionConfig = {
  key: 'getPendmShiftPlan',
  description: 'The staffing pattern a mission proposal (pendm) carries, shown on its vote card and in its negotiation.',
  graphqlOperation: getPendmShiftPlan,
  paramSchema: {
    pendmId: { type: 'string', required: true, description: 'The mission proposal (pendm) id' },
    projectId: { type: 'string', required: true, description: 'The rikma the proposal belongs to (membership check)' }
  },
  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Must be a project member to see a proposal'
    }
  ],
  updateStrategy: { type: 'none' }
};

// ── releaseShiftAssignment ───────────────────────────────────────────────────

const releaseShiftAssignment: ActionExecutionHandler = async (params, context, { notifier }) => {
  if (!shiftsLive()) return skipped('SHIFTS is not on');
  const exec = asUser(context);
  const a = await loadAssignment(exec, String(params.assignmentId));
  if (!a || !a.shift) throw shiftError('notFound');
  if (String(a.userId) !== String(context.userId)) {
    throw shiftError('notYours');
  }
  if (a.state === 'released') return { data: { released: true, already: true }, updateStrategy: { type: 'none' } };
  if (a.state === 'done' || new Date(a.shift.start).getTime() <= Date.now()) {
    throw shiftError('started');
  }

  const now = new Date().toISOString();
  const reason = params.reason ? String(params.reason).slice(0, 500) : undefined;
  await updateAssignment(exec, a.id, { state: 'released', releasedAt: now, ...(reason ? { releaseReason: reason } : {}) });

  // A backup leaving the chain changes nothing for the shift itself.
  let calledUserId: string | null = null;
  if (a.rank === 1 && a.planId) {
    const win = await loadWindow(exec, [a.planId], a.shift.start, new Date(new Date(a.shift.start).getTime() + 1).toISOString());
    const shift = win.shifts.find((s) => s.id === a.shift!.id);
    if (shift) {
      const next = nextInLine(coverageOf(shift, win.assignments.filter((x) => x.id !== a.id)));
      calledUserId = next ? String(next.userId) : null;
    }
  }

  if (calledUserId && notifier) {
    notifier
      .notify(
        {
          recipients: { type: 'specificUsers', config: { userIdsParam: 'recipients' } },
          templates: {
            title: { he: 'התפנה מקום במשמרת - המקום הבא בתור הוא שלך', en: 'A shift place opened - you are next in line' },
            body: {
              he: 'מישהו שחרר משמרת שהיית בה בתור. אם מתאים לך להגיע - אפשר לקחת אותה מהלב בלחיצה אחת.',
              en: 'Someone released a shift you were in line for. If you can come, you can take it from the heart in one tap.'
            }
          },
          // The next in line is invited to take the place; nothing runs against them.
          intent: 'personal',
          metadata: { type: 'shiftCall', url: 'lev', priority: 'high' }
        },
        { recipients: [calledUserId], projectId: a.projectId },
        { shiftId: a.shift.id },
        context
      )
      .catch((e: unknown) => console.warn('[releaseShiftAssignment] call notification failed:', e));
  }

  return { data: { released: true, calledUserId, projectId: a.projectId ?? null, shiftId: a.shift.id }, updateStrategy: { type: 'fullRefresh' } };
};

export const releaseShiftAssignmentConfig: ActionConfig = {
  key: 'releaseShiftAssignment',
  description: 'Release my own shift place. Never blocked; the next person in the backup chain is told at once.',
  graphqlOperation: releaseShiftAssignment,
  paramSchema: {
    assignmentId: { type: 'string', required: true, description: 'The shift-assignment to release - must be the caller’s own' },
    reason: { type: 'string', required: false, description: 'Optional note for the rikma' }
  },
  authRules: [{ type: 'jwt' }],
  updateStrategy: { type: 'fullRefresh' },

  realtime: {
    scopes: (_p, r) =>
      scopeList([scope('project', r?.data?.projectId), scope('shift', r?.data?.shiftId)]),
  },
};

// ── claimShiftHole ───────────────────────────────────────────────────────────

const claimShiftHole: ActionExecutionHandler = async (params, context) => {
  if (!shiftsLive()) return skipped('SHIFTS is not on');
  const uid = String(context.userId);
  const exec = asUser(context);
  const ctx = await loadShift(exec, String(params.shiftId));
  if (!ctx) throw shiftError('notFound');
  const { shift } = ctx;
  if (shift.state === 'cancelled' || new Date(shift.start).getTime() <= Date.now()) {
    throw shiftError('notOpen');
  }
  if (!ctx.openMissionId) throw shiftError('noMission');
  const commitments = await loadCommitments(exec, ctx.openMissionId);
  const me = commitments.find((c) => c.userId === uid);
  if (!me) throw shiftError('notOnMission');

  const win = await loadWindow(exec, [ctx.planId], shift.start, new Date(new Date(shift.start).getTime() + 1).toISOString());
  const cov = coverageOf(shift, win.assignments);
  if (cov.missing <= 0) return { data: { claimed: false, reason: 'covered' }, updateStrategy: { type: 'fullRefresh' } };
  if (cov.coming.some((a) => String(a.userId) === uid)) {
    return { data: { claimed: false, reason: 'alreadyComing' }, updateStrategy: { type: 'none' } };
  }

  // One person, one place at a time: never two overlapping shifts.
  const span = [new Date(shift.start).getTime(), new Date(shift.end).getTime()];
  const around = await loadWindow(
    exec,
    [ctx.planId],
    new Date(span[0] - 86_400_000).toISOString(),
    new Date(span[1]).toISOString()
  );
  const clash = around.assignments.some((a) => {
    if (String(a.userId) !== uid || a.rank !== 1 || a.state === 'released') return false;
    const s = around.shifts.find((x) => x.id === a.shiftId);
    return !!s && new Date(s.start).getTime() < span[1] && span[0] < new Date(s.end).getTime();
  });
  if (clash) throw shiftError('clash');

  // Taking the shift is itself the statement of availability (§1.1).
  await upsertDeclaration(exec, { shiftId: shift.id, planId: ctx.planId, projectId: ctx.projectId, userId: uid, stance: 'want' });

  // Moving up from the backup chain: the old backup row steps aside.
  const myBackup = win.assignments.find((a) => String(a.userId) === uid && a.rank > 1 && a.state !== 'released');
  if (myBackup) await updateAssignment(exec, myBackup.id, { state: 'released', releasedAt: new Date().toISOString() });

  const released = win.assignments.find((a) => a.shiftId === shift.id && a.rank === 1 && a.state === 'released');
  const period = shift.periodId ? await loadPeriod(exec, shift.periodId) : null;
  const assignment = await createAssignment(exec, {
    shiftId: shift.id,
    userId: uid,
    rank: 1,
    state: period?.state === 'draft' ? 'draft' : 'confirmed',
    source: released ? 'cover' : 'volunteer',
    reason: released ? 'cover' : 'volunteered',
    periodId: shift.periodId,
    planId: ctx.planId,
    projectId: ctx.projectId,
    mesimabetahalichId: me.mesimabetahalichId,
    coveredForId: released?.id ?? null
  });
  return { data: { claimed: true, assignmentId: assignment.id, projectId: ctx.projectId, shiftId: shift.id }, updateStrategy: { type: 'fullRefresh' } };
};

export const claimShiftHoleConfig: ActionConfig = {
  key: 'claimShiftHole',
  description: '"I\'ll take it": a member on the mission takes a short shift. Allowed beyond their agreed maximum - by their own choice.',
  graphqlOperation: claimShiftHole,
  paramSchema: { shiftId: { type: 'string', required: true, description: 'The short shift' } },
  authRules: [{ type: 'jwt' }],
  updateStrategy: { type: 'fullRefresh' },

  realtime: {
    scopes: (_p, r) =>
      scopeList([scope('project', r?.data?.projectId), scope('shift', r?.data?.shiftId)]),
  },
};

// ── reopenForShiftHole ───────────────────────────────────────────────────────

const reopenForShiftHole: ActionExecutionHandler = async (params, context) => {
  if (!shiftsLive()) return skipped('SHIFTS is not on');
  const uid = String(context.userId);
  const exec = asUser(context);
  const period = await loadPeriod(exec, String(params.periodId));
  if (!period || !period.planId) throw shiftError('notFound');
  if ((period.quotaSnapshot as any)?.reopenedAt) {
    return { data: { reopened: false, already: true }, updateStrategy: { type: 'none' } };
  }
  const shiftCtx = params.shiftId ? await loadShift(exec, String(params.shiftId)) : null;
  const openMissionId = shiftCtx?.openMissionId;
  if (!openMissionId || shiftCtx?.planId !== period.planId) throw shiftError('wrongRoster');
  const onMission = (await loadCommitments(exec, openMissionId)).some((c) => c.userId === uid);
  if (!onMission) throw shiftError('notOnMission');

  const { howMeny } = await recruitOneMore(exec, openMissionId);
  await markPeriodReopened(exec, period, new Date().toISOString());
  return { data: { reopened: true, howMeny, openMissionId, projectId: shiftCtx?.projectId ?? null }, updateStrategy: { type: 'fullRefresh' } };
};

export const reopenForShiftHoleConfig: ActionConfig = {
  key: 'reopenForShiftHole',
  description: 'Open the mission to one more candidate because this cycle has holes. Once per cycle; silence at the close does the same.',
  graphqlOperation: reopenForShiftHole,
  paramSchema: {
    periodId: { type: 'string', required: true, description: 'The roster period with holes' },
    shiftId: { type: 'string', required: true, description: 'A short shift in it (ties the request to its mission)' }
  },
  authRules: [{ type: 'jwt' }],
  notification: {
    // The rikma is read off the result: no param carries it, so this used to reach nobody.
    recipients: { type: 'projectMembers', config: { projectIdParam: 'data.projectId' } },
    templates: {
      title: { he: 'המשימה נפתחת למועמד נוסף', en: 'The mission is open to one more candidate' },
      body: {
        he: 'במחזור המשמרות יש חורים שאף אחד לא יכול לכסות, ולכן המשימה חוזרת ללוח הפתוח לגיוס אדם נוסף.',
        en: 'The shift cycle has holes nobody can cover, so the mission is back on the open board to recruit one more person.'
      }
    },
    // Activity in the rikma, as today.
    intent: 'ambient',
    metadata: { type: 'shiftReopen', url: 'lev' }
  },
  updateStrategy: { type: 'fullRefresh' },

  realtime: {
    scopes: (p, r) =>
      scopeList([scope('project', r?.data?.projectId), scope('shift', p.shiftId), scope('mission', r?.data?.openMissionId)]),
  },
};
