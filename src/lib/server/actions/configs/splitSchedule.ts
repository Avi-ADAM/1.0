/**
 * Actions: when a rikma splits its profits (docs/done/PLAN_SPLIT_SCHEDULE.md).
 *
 *  - `proposeSplitRule`   — put a rule to the rikma (a `splitRule` Decision);
 *                           a rikma of one sets it directly.
 *  - `counterSplitRule`   — answer a standing rule proposal with another rule
 *                           (including "no fixed time"). A new round, not a veto.
 *  - `counterTosplitDate` — answer a split proposal with a later closing date.
 *  - `getSplitCalendar`   — the split screen's calendar: rule, next, past.
 *
 * Reads and writes run as the service account after the member checks below:
 * the fields are new (1.0b) and nothing here is the member's to address row by
 * row. Every handler fails with `UNAVAILABLE` — never a crash — when 1.0b is
 * not deployed yet.
 */

import { noticeSubject } from '$lib/notices/links';
import type { ActionConfig, ActionExecutionHandler } from '../types';
import { ActionError } from '../errors.js';
import { calcDeadlineMs } from './actionUtils.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';
import { normalizeSplitRule, ruleOf, sameRule, upcomingSplits, isPeriodic, type SplitRule } from '$lib/haluka/splitRule';
import { applySplitRule, readPlan, runAs, type Run } from '$lib/server/haluka/splitSchedule';
import { nextOrder, standingOrder } from '$lib/decision/rounds';

const unavailable = (what: string, e?: unknown) => {
  console.warn(`[splitSchedule] ${what} — 1.0b not deployed?`, (e as Error)?.message ?? '');
  return new ActionError('UNAVAILABLE', 'Split scheduling is not available on this server yet');
};

/** A rikma's members, restime and rule, read as the service. */
async function readRikma(run: Run, projectId: string) {
  let cal;
  try {
    cal = await run('splitCalendarRead', { pid: projectId });
  } catch (e) {
    throw unavailable('calendar read refused', e);
  }
  const p = cal?.data?.project?.data?.attributes;
  if (!p) throw new ActionError('NOT_FOUND', 'Rikma not found');
  const base = await run('saleClaimProjectInfo', { pid: projectId });
  const memberIds: string[] = (base?.data?.project?.data?.attributes?.user_1s?.data ?? []).map((m: any) => String(m.id));
  return {
    rule: ruleOf(p.splitRule),
    restime: String(p.restime ?? 'feh'),
    memberIds,
    openDecisions: (p.decisions?.data ?? []) as any[],
    tosplits: (p.tosplits?.data ?? []) as any[]
  };
}

function readRuleParam(raw: unknown): SplitRule {
  const rule = normalizeSplitRule(raw ?? null);
  if (!rule) throw new ActionError('VALIDATION_FAILED', 'Not a valid split rule');
  return rule;
}

const voteOf = (userId: string, order: number, now: Date) => ({
  what: true,
  users_permissions_user: String(userId),
  ide: parseInt(String(userId), 10),
  zman: now.toISOString(),
  order
});

/** Restart a clock at the rikma's pace — a counter-proposal resets it. */
async function restartClock(
  run: Run,
  timegramaId: string | null | undefined,
  target: { whatami: 'decision' | 'tosplit'; id: string },
  at: Date
) {
  if (timegramaId) {
    await run('35updateTimeGrama', { id: String(timegramaId), date: at.toISOString(), done: false });
  } else {
    await run('32createTimeGrama', { whatami: target.whatami, [target.whatami]: target.id, date: at.toISOString() });
  }
}

// ── proposeSplitRule ────────────────────────────────────────────────────────

const proposeHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const projectId = String(params.projectId);
  const rule = readRuleParam(params.rule);
  const run = runAs(strapi, context.fetch);
  const now = new Date();
  const rikma = await readRikma(run, projectId);

  if (sameRule(rule, rikma.rule)) {
    return { success: true, data: { applied: false, unchanged: true }, updateStrategy: { type: 'none' as const } };
  }
  if (rikma.openDecisions.length > 0) {
    // One rule on the table at a time; answering it is a counter.
    throw new ActionError('CONFLICT', 'A split rule proposal is already open — counter it instead', {
      decisionId: String(rikma.openDecisions[0].id)
    });
  }

  if (rikma.memberIds.length <= 1) {
    const nextAt = await applySplitRule(run, projectId, rule, now);
    return {
      success: true,
      data: { applied: true, rule, nextAt: nextAt?.toISOString() ?? null },
      updateStrategy: { type: 'none' as const }
    };
  }

  let decisionId: string | undefined;
  try {
    const res = await run('splitRuleDecisionCreate', {
      projectIds: [projectId],
      publishedAt: now.toISOString(),
      decisionName: 'splitRule',
      rule,
      vots: [voteOf(String(context.userId), 0, now)]
    });
    decisionId = res?.data?.createDecision?.data?.id;
  } catch (e) {
    throw unavailable('split rule decision refused', e);
  }
  if (!decisionId) throw new ActionError('ACTION_FAILED', 'Could not open the split rule proposal');
  const deadline = new Date(now.getTime() + calcDeadlineMs(rikma.restime));
  await restartClock(run, null, { whatami: 'decision', id: String(decisionId) }, deadline);

  return {
    success: true,
    data: { applied: false, decisionId: String(decisionId), rule, deadline: deadline.toISOString() },
    updateStrategy: { type: 'none' as const }
  };
};

const ruleNotice = {
  he: 'הצעה לקבוע מתי הרקמה מחלקת רווחים — אפשר לאשר, להציע מועד אחר או לדבר על זה בלב',
  en: 'A proposal for when the rikma splits its profits — approve it, propose another time, or discuss it in your heart',
  ar: 'اقتراح لتحديد موعد تقسيم أرباح الريكما — يمكنك الموافقة أو اقتراح موعد آخر أو مناقشته في القلب'
};

export const proposeSplitRuleConfig: ActionConfig = {
  key: 'proposeSplitRule',
  description:
    "Propose when the rikma splits its profits: on proposal (as before), daily, weekly on a weekday, monthly on a date, or yearly on a date. Applied directly in a one-member rikma; otherwise opens a 'splitRule' Decision that matures on consent or restime silence.",
  graphqlOperation: proposeHandler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    rule: { type: 'object', required: true }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated' },
    { type: 'projectMember', config: { projectIdParam: 'projectId' }, errorMessage: 'Must be a member of the rikma' }
  ],
  notification: {
    when: (_p, r) => !!r?.data?.decisionId,
    recipients: { type: 'projectMembers', config: { projectIdParam: 'projectId', excludeSender: true } },
    templates: {
      title: { he: 'מתי מחלקים רווחים?', en: 'When do we split profits?', ar: 'متى نقسم الأرباح؟' },
      body: ruleNotice
    },
    intent: 'consent',
    subject: (p, r) => (r?.data?.decisionId ? noticeSubject('decision', r.data.decisionId, p.projectId, 'hachla') : null),
    metadata: { type: 'base', url: '/moach/{{projectId}}/split' }
  },
  updateStrategy: { type: 'none' },
  realtime: {
    scopes: (p, r) => scopeList([scope('project', p.projectId), decisionScope('decision', r?.data?.decisionId)])
  }
};

// ── counterSplitRule ────────────────────────────────────────────────────────

const counterRuleHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const projectId = String(params.projectId);
  const decisionId = String(params.decisionId);
  const rule = readRuleParam(params.rule);
  const run = runAs(strapi, context.fetch);
  const now = new Date();

  let d;
  try {
    d = (await run('splitRuleDecisionRead', { id: decisionId }))?.data?.decision?.data?.attributes;
  } catch (e) {
    throw unavailable('split rule decision read refused', e);
  }
  if (!d || d.kind !== 'splitRule') throw new ActionError('NOT_FOUND', 'Split rule proposal not found');
  if (d.archived) throw new ActionError('CONFLICT', 'This proposal is already closed');
  const project = (d.projects?.data ?? []).find((p: any) => String(p.id) === projectId);
  if (!project) throw new ActionError('NOT_FOUND', 'The proposal is not of this rikma');
  if (sameRule(rule, d.newSplitRule)) {
    return { success: true, data: { unchanged: true, decisionId }, updateStrategy: { type: 'none' as const } };
  }

  // A counter is a new round: the version on the table changes, everyone's
  // earlier yes was to the old version, so the round starts from this one.
  // nextOrder: a counter round starts at 2 — order 1 is the legacy "changed"
  // marker the card leaves out ($lib/decision/rounds).
  const round = nextOrder(d.vots ?? []);
  await run('splitRuleDecisionCounter', { id: decisionId, rule, vots: [voteOf(String(context.userId), round, now)] });
  const deadline = new Date(now.getTime() + calcDeadlineMs(String(project.attributes?.restime ?? 'feh')));
  await restartClock(run, d.timegrama?.data?.id, { whatami: 'decision', id: decisionId }, deadline);

  return {
    success: true,
    data: { decisionId, rule, round, deadline: deadline.toISOString() },
    updateStrategy: { type: 'none' as const }
  };
};

export const counterSplitRuleConfig: ActionConfig = {
  key: 'counterSplitRule',
  description:
    'Answer an open split-rule proposal with another rule (another day, another frequency, or no fixed time). Starts a new round from the counter and restarts the rikma clock.',
  graphqlOperation: counterRuleHandler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    decisionId: { type: 'string', required: true },
    rule: { type: 'object', required: true }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated' },
    { type: 'projectMember', config: { projectIdParam: 'projectId' }, errorMessage: 'Must be a member of the rikma' }
  ],
  notification: {
    when: (_p, r) => !r?.data?.unchanged,
    recipients: { type: 'projectMembers', config: { projectIdParam: 'projectId', excludeSender: true } },
    templates: {
      title: { he: 'הצעה נגדית: מתי מחלקים רווחים', en: 'A counter-proposal on when to split', ar: 'اقتراح مضاد بشأن موعد التقسيم' },
      body: ruleNotice
    },
    intent: 'consent',
    subject: (p) => noticeSubject('decision', p.decisionId, p.projectId, 'hachla'),
    metadata: { type: 'base', url: '/moach/{{projectId}}/split' }
  },
  updateStrategy: { type: 'none' },
  realtime: {
    scopes: (p) => scopeList([scope('project', p.projectId), decisionScope('decision', p.decisionId)])
  }
};

// ── counterTosplitDate ──────────────────────────────────────────────────────

const YEAR = 366 * 24 * 3600 * 1000;

const counterDateHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const projectId = String(params.projectId);
  const tosplitId = String(params.tosplitId);
  const closesAt = new Date(String(params.closesAt));
  const now = new Date();
  if (Number.isNaN(closesAt.getTime())) throw new ActionError('VALIDATION_FAILED', 'Not a valid date');
  if (closesAt.getTime() <= now.getTime() + 3600_000) throw new ActionError('VALIDATION_FAILED', 'The closing date must be in the future');
  if (closesAt.getTime() > now.getTime() + YEAR) throw new ActionError('VALIDATION_FAILED', 'The closing date is more than a year away');

  const run = runAs(strapi, context.fetch);
  const plan = await readPlan(run, tosplitId);
  if (!plan) throw unavailable('split plan read refused');
  if (plan.projectId !== projectId) throw new ActionError('NOT_FOUND', 'The split is not of this rikma');
  if (plan.finished || plan.planState != null) throw new ActionError('CONFLICT', 'This split is no longer open for negotiation');

  const base = await run('saleClaimProjectInfo', { pid: projectId });
  const restime = String(base?.data?.project?.data?.attributes?.restime ?? 'feh');

  // The version on the table is now "these amounts, closed on that date" —
  // the earlier signatures were for another version.
  await run('splitPlanUpdate', {
    id: tosplitId,
    data: { closesAt: closesAt.toISOString(), vots: [{ what: true, users_permissions_user: String(context.userId) }] }
  });
  const deadline = new Date(now.getTime() + calcDeadlineMs(restime));
  await restartClock(run, plan.timegramaId, { whatami: 'tosplit', id: tosplitId }, deadline);

  return {
    success: true,
    data: { tosplitId, closesAt: closesAt.toISOString(), deadline: deadline.toISOString() },
    updateStrategy: { type: 'refetchScope' as const, config: { dataKeys: ['halukas'], projectId } }
  };
};

export const counterTosplitDateConfig: ActionConfig = {
  key: 'counterTosplitDate',
  description:
    "Answer a profit-split proposal with a later closing date for its amounts ('a week from now'). Restarts the votes from the counter and the rikma clock; once agreed, the split waits for that date and runs on that day's numbers.",
  graphqlOperation: counterDateHandler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    tosplitId: { type: 'string', required: true },
    closesAt: { type: 'string', required: true }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated' },
    { type: 'projectMember', config: { projectIdParam: 'projectId' }, errorMessage: 'Must be a member of the rikma' }
  ],
  notification: {
    recipients: { type: 'projectMembers', config: { projectIdParam: 'projectId', excludeSender: true } },
    templates: {
      title: { he: 'הוצע לסגור את החלוקה במועד מאוחר יותר', en: 'A later closing date was proposed for the split', ar: 'اقتُرح موعد لاحق لإغلاق التقسيم' },
      body: {
        he: 'אחד החברים הציע שהסכומים ייסגרו במועד אחר. אפשר לאשר, להציע מועד אחר או לדבר על זה בלב',
        en: 'A member proposed that the amounts close on another date. Approve it, propose another date, or discuss it in your heart',
        ar: 'اقترح أحد الأعضاء أن تُغلق المبالغ في موعد آخر. يمكنك الموافقة أو اقتراح موعد آخر أو مناقشته في القلب'
      }
    },
    intent: 'consent',
    subject: (p) => noticeSubject('tosplit', p.tosplitId, p.projectId),
    metadata: { type: 'base', url: 'lev' }
  },
  updateStrategy: { type: 'refetchScope', config: { dataKeys: ['halukas'] } },
  realtime: {
    scopes: (p) => scopeList([scope('project', p.projectId), decisionScope('tosplit', p.tosplitId)])
  }
};

// ── getSplitCalendar ────────────────────────────────────────────────────────

export interface CalendarSplit {
  id: string;
  /** When its amounts closed / will close. */
  date: string | null;
  trigger: 'manual' | 'scheduled' | 'agreedDate';
  state: 'waiting' | 'open' | 'done' | 'empty';
  total: number;
  transfers: number;
  confirmed: number;
  /** The open proposal's silence deadline, or a waiting run's clock. */
  clockAt: string | null;
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const calendarHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const projectId = String(params.projectId);
  const run = runAs(strapi, context.fetch);
  const now = new Date();
  let rikma;
  try {
    rikma = await readRikma(run, projectId);
  } catch (e) {
    if (e instanceof ActionError && e.code === 'UNAVAILABLE') {
      return { success: true, data: { available: false }, updateStrategy: { type: 'none' as const } };
    }
    throw e;
  }

  const splits: CalendarSplit[] = [];
  for (const row of rikma.tosplits) {
    const a = row.attributes ?? {};
    if (a.planState === 'cancelled') continue;
    const halukas = a.halukas?.data ?? [];
    const state: CalendarSplit['state'] =
      a.planState === 'waiting' ? 'waiting' : a.planState === 'empty' ? 'empty' : a.finished ? 'done' : 'open';
    const clock = a.timegrama?.data?.attributes;
    splits.push({
      id: String(row.id),
      date: a.closesAt ?? (state === 'done' ? a.updatedAt : a.createdAt) ?? null,
      trigger: a.trigger ?? 'manual',
      state,
      // What the members earned, and what a partner rikma did (PLAN_RIKMA_AS_PARTNER §1.3).
      total: round2(
        (a.hervachti ?? []).reduce((s: number, h: any) => s + (Number(h?.amount) || 0), 0) +
          halukas.reduce((s: number, h: any) => s + (h?.attributes?.recive_project?.data ? Number(h.attributes.amount) || 0 : 0), 0)
      ),
      transfers: halukas.length,
      confirmed: halukas.filter((h: any) => h?.attributes?.confirmed).length,
      clockAt: clock && !clock.done ? clock.date ?? null : null
    });
  }

  const upcoming = splits
    .filter((s) => s.state === 'waiting' || s.state === 'open')
    .sort((x, y) => String(x.date).localeCompare(String(y.date)));
  const past = splits
    .filter((s) => s.state === 'done' || s.state === 'empty')
    .sort((x, y) => String(y.date).localeCompare(String(x.date)));

  // What the rule says comes after the waiting run — the calendar's horizon.
  const lastWaiting = upcoming.filter((s) => s.trigger === 'scheduled').map((s) => new Date(String(s.date)));
  const from = lastWaiting.length ? lastWaiting[lastWaiting.length - 1] : now;
  const projected = isPeriodic(rikma.rule)
    ? upcomingSplits(rikma.rule, from, lastWaiting.length ? 3 : 4).map((d) => d.toISOString())
    : [];

  const open = rikma.openDecisions[0];
  const proposal = open
    ? {
        decisionId: String(open.id),
        rule: ruleOf(open.attributes?.newSplitRule),
        round: standingOrder(open.attributes?.vots ?? []),
        yes: (open.attributes?.vots ?? []).filter((v: any) => v?.what === true).map((v: any) =>
          String(v?.users_permissions_user?.data?.id ?? v?.ide ?? '')
        ),
        deadline: open.attributes?.timegrama?.data?.attributes?.date ?? null
      }
    : null;

  return {
    success: true,
    data: {
      available: true,
      rule: rikma.rule,
      members: rikma.memberIds.length,
      proposal,
      upcoming,
      projected,
      past
    },
    updateStrategy: { type: 'none' as const }
  };
};

export const getSplitCalendarConfig: ActionConfig = {
  key: 'getSplitCalendar',
  description:
    "The rikma's split calendar: its rule for when profits are split, an open proposal to change it, the waiting/open splits, the dates the rule projects next, and the past splits.",
  graphqlOperation: calendarHandler,
  paramSchema: { projectId: { type: 'string', required: true } },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated' },
    { type: 'projectMember', config: { projectIdParam: 'projectId' }, errorMessage: 'Must be a member of the rikma' }
  ],
  updateStrategy: { type: 'none' }
};
