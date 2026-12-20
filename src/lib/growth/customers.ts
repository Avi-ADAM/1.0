/**
 * A rikma's possible customers (docs/inprogress/PLAN_GROWTH_AGENT.md §13) — the
 * same prospects, stages and log as the platform team's pipeline, on a shorter
 * way: found → researched → a message waits for approval → ready to send → sent
 * → interested → customer. There is no proposed profile and no join link, and no
 * step of it runs on the platform's AI: the member's own Claude searches,
 * researches and writes over MCP, and this is where the results are read.
 */

import { isFollowUpDue } from './insights';
import { isClosed, type Stage } from './stages';
import type { Prospect, ProspectSummary } from './types';

/** The stages a possible customer can be in; the rest belong to recruiting businesses. */
export const CUSTOMER_STAGES: readonly Stage[] = [
  'discovered',
  'researched',
  'awaitingApproval',
  'invitationReady',
  'invitationSent',
  'interested',
  'joined',
  'declined',
  'doNotContact'
];

/** One rikma's list. Enough for real work, and a runaway agent stops somewhere. */
export const MAX_CUSTOMERS = 2000;
/** How many finds one call may hand in. */
export const MAX_BATCH = 50;

export const CUSTOMER_VIEWS = ['all', 'prepare', 'approve', 'send', 'sent', 'followups', 'interested', 'customers', 'closed'] as const;
export type CustomerView = (typeof CUSTOMER_VIEWS)[number];

export function isCustomerView(v: unknown): v is CustomerView {
  return (CUSTOMER_VIEWS as readonly unknown[]).includes(v);
}

export function inCustomerView(p: ProspectSummary, view: CustomerView, now: number): boolean {
  switch (view) {
    case 'prepare':
      return p.stage === 'discovered' || p.stage === 'researching' || p.stage === 'researched';
    case 'approve':
      return p.stage === 'awaitingApproval';
    case 'send':
      return p.stage === 'invitationReady';
    case 'sent':
      return p.stage === 'invitationSent';
    case 'followups':
      return isFollowUpDue(p, now);
    case 'interested':
      return p.stage === 'interested';
    case 'customers':
      return p.stage === 'joined';
    case 'closed':
      return isClosed(p.stage);
    default:
      return true;
  }
}

export function customerCounts(rows: ProspectSummary[], now: number): Record<CustomerView, number> {
  return Object.fromEntries(
    CUSTOMER_VIEWS.map((v) => [v, rows.filter((p) => inCustomerView(p, v, now)).length])
  ) as Record<CustomerView, number>;
}

/** What waits for a person comes first: a due follow-up, an answer, a send, an approval. */
const ATTENTION: Partial<Record<Stage, number>> = { interested: 4, invitationReady: 3, awaitingApproval: 2 };

export function byAttention(rows: ProspectSummary[], now: number): ProspectSummary[] {
  const weight = (p: ProspectSummary) => (isFollowUpDue(p, now) ? 5 : isClosed(p.stage) ? -1 : (ATTENTION[p.stage] ?? 0));
  return [...rows].sort((a, b) => weight(b) - weight(a) || (a.updatedAt < b.updatedAt ? 1 : -1));
}

/** The way a possible customer walks, in order; `declined` / `doNotContact` step off it. */
export const CUSTOMER_PATH: readonly Stage[] = CUSTOMER_STAGES.filter((s) => !isClosed(s));

export type CustomerNextStep = 'research' | 'write' | 'approve' | 'send' | 'answer' | 'lead' | 'customer';

/**
 * The one thing a member should do now on a business's page, so the page can
 * say it in a line at the top. `null` once the door is closed.
 */
export function customerNextStep(p: Pick<Prospect, 'stage' | 'research' | 'outreach'>): CustomerNextStep | null {
  if (isClosed(p.stage)) return null;
  switch (p.stage) {
    case 'joined':
      return 'customer';
    case 'interested':
      return 'lead';
    case 'invitationSent':
      return 'answer';
    case 'invitationReady':
      return 'send';
    case 'awaitingApproval':
      return p.outreach?.approved ? 'send' : 'approve';
    default:
      if (p.outreach?.approved) return 'send';
      if (p.outreach?.variants.length) return 'approve';
      return p.research ? 'write' : 'research';
  }
}
