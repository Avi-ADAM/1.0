/**
 * Scheduled and agreed-date profit splits (docs/done/PLAN_SPLIT_SCHEDULE.md).
 *
 * A rikma's next split, when its rule is periodic, is a Tosplit row that
 * already exists: `trigger:'scheduled', planState:'waiting'`, `closesAt` = the
 * run, with an ordinary `whatami:'tosplit'` TIMEGRAMA clock at that instant.
 * An agreed proposal whose closing date is still ahead waits the same way
 * (`trigger:'agreedDate'`). When the clock fires, `runPlannedSplit` computes
 * the split from the rikma's numbers *as they are then* and settles it through
 * the same `applyTosplitApproval` a signature or a silence runs.
 *
 * Every read here touches a 1.0b field. `readPlan` returns `null` on any
 * failure, and every caller reads `null` as "an ordinary proposal" — so before
 * the deploy, nothing that worked stops working.
 */

import { applyTosplitApproval, hervachDeltasFrom, type TosplitStrapi, type TosplitVote } from './applyTosplitApproval';
import { planAutoSplit, type AutoSplitPlan } from '$lib/haluka/autoSplit';
import { isPeriodic, nextSplitAt, normalizeSplitRule, ruleOf, type SplitRule } from '$lib/haluka/splitRule';
import { computeSiteShare } from '$lib/revenue/computeSiteShare';
import { DEFAULT_SITE_SHARE_CONFIG } from '$lib/revenue/config';

/** Runs a qid as the service account. */
export type Run = (qid: string, vars: Record<string, unknown>) => Promise<any>;

export const runAs = (strapi: TosplitStrapi, fetch?: typeof globalThis.fetch): Run => (qid, vars) =>
  strapi.execute(qid, vars as Record<string, any>, undefined, fetch);

export type PlanState = 'waiting' | 'ran' | 'empty' | 'cancelled';
export type SplitTrigger = 'manual' | 'scheduled' | 'agreedDate';

export interface SplitPlan {
  id: string;
  finished: boolean;
  trigger: SplitTrigger | null;
  closesAt: Date | null;
  planState: PlanState | null;
  projectId: string | null;
  vots: TosplitVote[];
  halukaIds: string[];
  saleIds: string[];
  timegramaId: string | null;
}

const ids = (rel: any): string[] => (rel?.data ?? []).map((r: any) => String(r.id));
const dateOf = (v: unknown): Date | null => {
  if (!v) return null;
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d;
};

/** A tosplit's plan fields, or `null` when they cannot be read (not deployed, gone). */
export async function readPlan(run: Run, tosplitId: string): Promise<SplitPlan | null> {
  try {
    const res = await run('splitPlanRead', { id: String(tosplitId) });
    const row = res?.data?.tosplit?.data;
    if (!row) return null;
    const a = row.attributes ?? {};
    return {
      id: String(row.id),
      finished: a.finished === true,
      trigger: a.trigger ?? null,
      closesAt: dateOf(a.closesAt),
      planState: a.planState ?? null,
      projectId: a.project?.data?.id != null ? String(a.project.data.id) : null,
      vots: (a.vots ?? [])
        .map((v: any) => ({ what: v?.what === true, users_permissions_user: String(v?.users_permissions_user?.data?.id ?? '') }))
        .filter((v: TosplitVote) => v.users_permissions_user),
      halukaIds: ids(a.halukas),
      saleIds: ids(a.sales),
      timegramaId: a.timegrama?.data?.id != null ? String(a.timegrama.data.id) : null
    };
  } catch (e) {
    console.warn(`[splitSchedule] plan of tosplit ${tosplitId} not read (1.0b not deployed?):`, (e as Error)?.message);
    return null;
  }
}

/** An agreed proposal whose amounts close later — it must wait, not settle now. */
export function shouldDefer(plan: SplitPlan | null, now: Date): plan is SplitPlan & { closesAt: Date } {
  return !!plan && !plan.finished && plan.planState == null && !!plan.closesAt && plan.closesAt.getTime() > now.getTime();
}

// Not a type guard: its false branch must still see a SplitPlan (any other state).
export const isWaitingRun = (plan: SplitPlan | null): boolean =>
  !!plan && !plan.finished && plan.planState === 'waiting';

async function closeClock(run: Run, timegramaId: string | null) {
  if (!timegramaId) return;
  try {
    await run('35updateTimeGrama', { id: timegramaId, done: true });
  } catch (e) {
    console.error(`[splitSchedule] clock ${timegramaId} not closed:`, e);
  }
}

async function openClock(run: Run, tosplitId: string, at: Date) {
  await run('32createTimeGrama', { whatami: 'tosplit', tosplit: String(tosplitId), date: at.toISOString() });
}

/**
 * The proposal was agreed (every signature, or silence) but its amounts close
 * later: keep the signatures, mark it waiting, and move its clock to the
 * closing instant. The transfers it was proposed with are dropped from it —
 * they were never approved (`ushar:false`), so no screen shows them, and the
 * run recomputes from the numbers of the day.
 */
export async function deferAgreedSplit(
  run: Run,
  plan: SplitPlan & { closesAt: Date },
  vots: TosplitVote[]
): Promise<void> {
  await run('splitPlanUpdate', {
    id: plan.id,
    data: { vots, planState: 'waiting', trigger: 'agreedDate', halukas: [] }
  });
  await closeClock(run, plan.timegramaId);
  await openClock(run, plan.id, plan.closesAt);
}

/** The rikma's waiting rows, oldest closing first. Empty on a failed read. */
async function waitingRuns(run: Run, projectId: string) {
  try {
    const res = await run('splitWaitingOfProject', { pid: String(projectId) });
    return (res?.data?.tosplits?.data ?? [])
      .map((r: any) => ({
        id: String(r.id),
        trigger: (r.attributes?.trigger ?? null) as SplitTrigger | null,
        closesAt: dateOf(r.attributes?.closesAt),
        timegramaId: r.attributes?.timegrama?.data?.id != null ? String(r.attributes.timegrama.data.id) : null
      }))
      .sort((a: any, b: any) => (a.closesAt?.getTime() ?? 0) - (b.closesAt?.getTime() ?? 0));
  } catch (e) {
    console.warn(`[splitSchedule] waiting runs of rikma ${projectId} not read:`, (e as Error)?.message);
    return [];
  }
}

async function cancelRun(run: Run, row: { id: string; timegramaId: string | null }) {
  await run('splitPlanUpdate', { id: row.id, data: { planState: 'cancelled', finished: true } });
  await closeClock(run, row.timegramaId);
}

/**
 * Make the rikma's scheduled run match its rule: one waiting row at the next
 * date for a periodic rule, none for `onPropose`. Agreed-date rows are the
 * members' own agreement and are left alone. Returns the next run, if any.
 */
export async function reconcileSchedule(run: Run, projectId: string, rule: SplitRule, now: Date): Promise<Date | null> {
  const scheduled = (await waitingRuns(run, projectId)).filter((r: any) => r.trigger === 'scheduled');
  const next = nextSplitAt(rule, now);

  if (!next || !isPeriodic(rule)) {
    for (const row of scheduled) await cancelRun(run, row);
    return null;
  }

  const [keep, ...extra] = scheduled;
  for (const row of extra) await cancelRun(run, row);

  if (keep) {
    if (keep.closesAt?.getTime() !== next.getTime()) {
      await run('splitPlanUpdate', { id: keep.id, data: { closesAt: next.toISOString() } });
      if (keep.timegramaId) await run('35updateTimeGrama', { id: keep.timegramaId, date: next.toISOString(), done: false });
      else await openClock(run, keep.id, next);
    }
    return next;
  }

  const created = await run('70.5createTosplit', {
    data: {
      project: String(projectId),
      publishedAt: now.toISOString(),
      trigger: 'scheduled',
      planState: 'waiting',
      closesAt: next.toISOString(),
      finished: false,
      halukas: [],
      hervachti: [],
      vots: []
    }
  });
  const id = created?.data?.createTosplit?.data?.id;
  if (!id) throw new Error(`scheduled split for rikma ${projectId} not created`);
  await openClock(run, String(id), next);
  return next;
}

/** Write the rule and bring the schedule in line with it. */
export async function applySplitRule(run: Run, projectId: string, rule: SplitRule, now: Date) {
  await run('splitRuleWrite', { id: String(projectId), rule });
  return reconcileSchedule(run, projectId, rule, now);
}

/** The approved `splitRule` Decision → the rule. Both consent paths call this. */
export async function applySplitRuleDecision(run: Run, decisionId: string, projectId: string, now = new Date()) {
  const res = await run('splitRuleDecisionRead', { id: String(decisionId) });
  const raw = res?.data?.decision?.data?.attributes?.newSplitRule;
  const rule = normalizeSplitRule(raw);
  if (!rule) throw new Error(`decision ${decisionId} carries no valid split rule`);
  return applySplitRule(run, projectId, rule, now);
}

/**
 * The partners' own giving to 1💗1 on a split that ran by itself
 * (PLAN_SPLIT_SCHEDULE §3.2, the per-member model of PLAN_SITE_SHARE_PER_MEMBER).
 *
 * Nobody is at the split screen to be asked, so every member with a share gets
 * the same `pending` decision a proposed split seeds (`seedSiteShareDecisions`):
 * its basis is their share of this split, its suggestion `pctProvider` of it.
 * The heart shows it as the "giving to 1💗1" card — give the suggestion, another
 * amount, or skip — and a decided amount becomes a transfer request to the
 * platform's receiving member (createSiteShareTransfer). Nothing is deducted:
 * the split itself is untouched, and skipping costs nothing.
 *
 * An agreed-date split was seeded when it was proposed, on the amounts of that
 * day; a still-pending row is brought up to the amounts it actually ran on.
 * A decision the member already made is never touched. Never throws.
 */
export async function seedSiteShareForSplit(
  run: Run,
  input: { tosplitId: string; projectId: string; hervachti: Array<{ users_permissions_user: number | string; amount: number }> }
): Promise<number> {
  let seeded = 0;
  try {
    const pp = await run('205getPlatformProject', {});
    const platformId = pp?.data?.projects?.data?.[0]?.id;
    // No platform rikma configured, or this is the platform's own split.
    if (!platformId || String(platformId) === String(input.projectId)) return 0;

    for (const h of input.hervachti) {
      const userId = String(h.users_permissions_user ?? '');
      const basisAmount = Number(h.amount) || 0;
      if (!userId || basisAmount <= 0) continue;
      const proposedAmount = computeSiteShare({
        payerRole: 'provider',
        baseAmount: basisAmount,
        matbea: '2',
        config: DEFAULT_SITE_SHARE_CONFIG
      }).siteAmount;
      try {
        const existing = (
          await run('209getSiteShareContributionByUserTosplit', { user: userId, tosplit: input.tosplitId })
        )?.data?.siteShareContributions?.data?.[0];
        if (existing?.id) {
          if (existing.attributes?.des_status === 'pending') {
            await run('208updateSiteShareContribution', { id: String(existing.id), data: { basisAmount, proposedAmount } });
            seeded++;
          }
          continue;
        }
        const res = await run('207createSiteShareContribution', {
          data: {
            users_permissions_user: userId,
            tosplit: input.tosplitId,
            project: input.projectId,
            des_status: 'pending',
            amount: 0,
            direction: 'as_is',
            basisAmount,
            proposedAmount,
            recive_project: String(platformId),
            matbea: '2',
            // A draft is hidden from the live reads the heart's reminder uses.
            publishedAt: new Date().toISOString()
          }
        });
        if (res?.data?.createSiteShareContribution?.data?.id) seeded++;
      } catch (e) {
        console.error(`[splitSchedule] giving decision for member ${userId} of split ${input.tosplitId} not seeded:`, e);
      }
    }
  } catch (e) {
    console.error(`[splitSchedule] giving decisions of split ${input.tosplitId} not seeded:`, e);
  }
  return seeded;
}

export type RunOutcome =
  | { outcome: 'skipped'; reason: string }
  | { outcome: 'notYet' }
  | { outcome: 'cancelled'; projectId: string }
  | { outcome: 'empty' | 'ran'; projectId: string; plan: AutoSplitPlan; nextAt: Date | null };

/**
 * The clock of a waiting row fired. Compute the split from the rikma's numbers
 * now, write it, settle it, and open the next scheduled run.
 *
 * Throws only before anything was written (the caller leaves the clock open
 * and retries next run). Once the transfers exist the run goes to the end.
 */
export async function runPlannedSplit(
  run: Run,
  strapi: TosplitStrapi,
  tosplitId: string,
  now = new Date(),
  /** Raw transport for the transfers' pay clocks (the admin one, from the cron). */
  exec?: (query: string) => Promise<any>,
  /** For telling a partner rikma its share waits for someone to hold it. */
  notifyFetch?: typeof globalThis.fetch
): Promise<RunOutcome> {
  const plan = await readPlan(run, tosplitId);
  if (!plan) return { outcome: 'skipped', reason: 'plan not readable' };
  if (!isWaitingRun(plan)) return { outcome: 'skipped', reason: `not waiting (${plan.planState}, finished=${plan.finished})` };
  if (!plan.projectId) return { outcome: 'skipped', reason: 'no rikma' };
  const closesAt = plan.closesAt ?? now;
  // The scheduler looks an hour ahead; never run before the agreed instant.
  if (closesAt.getTime() > now.getTime() + 60_000) return { outcome: 'notYet' };

  const fin = await run('splitRunFinancials', { pid: plan.projectId });
  const p = fin?.data?.project?.data?.attributes;
  if (!p) throw new Error(`rikma ${plan.projectId} not read`);
  const rule = ruleOf(p.splitRule);

  // The rule was changed to "when proposed" after this row was opened —
  // reconcileSchedule should have cancelled it; a stale row does not run.
  if (plan.trigger === 'scheduled' && !isPeriodic(rule)) {
    await cancelRun(run, { id: plan.id, timegramaId: null });
    return { outcome: 'cancelled', projectId: plan.projectId };
  }

  const users = (p.user_1s?.data ?? []).map((u: any) => ({ id: String(u.id), attributes: { username: u.attributes?.username ?? '' } }));
  const auto = planAutoSplit({
    users,
    fmiData: p.finnished_missions?.data ?? [],
    rikmashes: p.rikmashes?.data ?? [],
    stipendPayments: p.stipend_payments?.data ?? [],
    sales: (p.sales?.data ?? []).map((s: any) => ({ id: s.id, attributes: s.attributes ?? {} })),
    closesAt,
    ownTosplitId: plan.id
  });

  // From now, not from closesAt: a run that fired late (the clock was down)
  // must not leave a trail of past dates that would all fire at once.
  const scheduleNext = async () =>
    plan.trigger === 'scheduled' ? reconcileSchedule(run, plan.projectId!, rule, now) : null;

  // With every share held by partner rikmas there are transfers and no member earnings — that is a split.
  if (auto.revach <= 0 || (auto.hervachti.length === 0 && auto.transfers.length === 0)) {
    await run('splitPlanUpdate', {
      id: plan.id,
      data: { planState: 'empty', finished: true, closesAt: closesAt.toISOString(), halukas: [], sales: [] }
    });
    const nextAt = await scheduleNext();
    return { outcome: 'empty', projectId: plan.projectId, plan: auto, nextAt };
  }

  const publishedAt = now.toISOString();
  const halukaIds: string[] = [];
  for (const t of auto.transfers) {
    try {
      const res = await run('69createHaluka', {
        data: {
          project: plan.projectId,
          usersend: t.from,
          // A partner rikma's share waits for one of its members to take it (PLAN_RIKMA_AS_PARTNER
          // §1.3): the row names the rikma and no person.
          ...(t.toProject != null ? { recive_project: t.toProject } : { userrecive: t.to }),
          amount: t.amount,
          matbea: '2',
          confirmed: false,
          publishedAt
        }
      });
      const id = res?.data?.createHaluka?.data?.id;
      if (id) halukaIds.push(String(id));
    } catch (e) {
      if (halukaIds.length === 0) throw e; // nothing written yet — retry the whole run
      console.error(`[splitSchedule] transfer ${t.from}→${t.toProject != null ? `rikma ${t.toProject}` : t.to} of split ${plan.id} not created:`, e);
    }
  }

  await run('splitPlanUpdate', {
    id: plan.id,
    data: {
      halukas: halukaIds,
      hervachti: auto.hervachti,
      sales: auto.saleIds,
      planState: 'ran',
      closesAt: closesAt.toISOString()
    }
  });
  for (const saleId of auto.saleIds) {
    try {
      await run('71updateSaleSplited', { id: saleId, pending: true, tosplits: [plan.id] });
    } catch (e) {
      console.error(`[splitSchedule] sale ${saleId} not marked pending:`, e);
    }
  }

  await applyTosplitApproval(strapi, { exec, notifyFetch }, {
    tosplitId: plan.id,
    // A scheduled run has no signatures; an agreed-date one keeps the ones it got.
    vots: plan.vots,
    halukot: halukaIds,
    sales: auto.saleIds,
    hervachUpdates: hervachDeltasFrom(auto.hervachti)
  });

  // Each partner's own giving to 1💗1 — a suggestion on their share, never a deduction.
  await seedSiteShareForSplit(run, { tosplitId: plan.id, projectId: plan.projectId, hervachti: auto.hervachti });

  const nextAt = await scheduleNext();
  return { outcome: 'ran', projectId: plan.projectId, plan: auto, nextAt };
}
