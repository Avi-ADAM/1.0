/**
 * The hub's opening paragraph: what the member needs to know today, said as
 * sentences instead of counters (docs/inprogress/PLAN_DISCOVERY_NETWORK.md §8.1–8.2).
 *
 * A template, never a language model: the numbers come from the hub summary
 * (qid 85) and the daily-brief payload (`composeDigest`) the page already
 * reads, and each clause is one `$t('hub.sentence.<key>')`. So the paragraph
 * says exactly what the counters said, and the morning digest can word itself
 * from the same clauses later.
 *
 * Two stages, because the page streams: the summary arrives first and gives
 * the votes; the brief arrives after it and adds work, news and suggestions.
 * `payload` is null until then, and the paragraph simply grows.
 *
 * Pure. `now` is injectable for the tests.
 */

import type { HubFeedItem, HubKpi } from './hubSummary.js';
import type { DigestPayload } from './compose.js';

export type BriefClauseKey =
  | 'waiting'
  | 'caughtUp'
  | 'silence'
  | 'backed'
  | 'missions'
  | 'overdue'
  | 'leads'
  | 'sales'
  | 'whatsNew'
  | 'rikmaMessages'
  | 'found';

export interface BriefClause {
  key: BriefClauseKey;
  /** Interpolated into the string (`{{count}}`). */
  count?: number;
  /** ISO time a clause names (`silence`, `backed`): the renderer formats it in the reader's locale. */
  at?: string;
  /** Where the clause leads, when there is one place to act on it. */
  href?: string;
}

export interface BriefSummaryInput {
  kpi: Pick<HubKpi, 'votes'>;
  topFive: Pick<HubFeedItem, 'deadline' | 'clockRuns'>[];
}

/**
 * The nearest deadline that silence will still meet. An item whose clock has
 * stopped waits for a signature, and "approved by silence" would be a promise
 * nothing keeps (`clockRuns`, PLAN_CONVERSION_FUNNEL C1).
 */
export function nearestSilence(
  items: BriefSummaryInput['topFive'],
  now: number = Date.now()
): string | null {
  let best: { iso: string; t: number } | null = null;
  for (const item of items) {
    if (!item.clockRuns || !item.deadline) continue;
    const t = new Date(item.deadline).getTime();
    if (!Number.isFinite(t) || t <= now) continue;
    if (!best || t < best.t) best = { iso: item.deadline, t };
  }
  return best?.iso ?? null;
}

export function briefClauses(
  summary: BriefSummaryInput,
  payload: DigestPayload | null | undefined,
  now: number = Date.now()
): BriefClause[] {
  const out: BriefClause[] = [];
  const votes = summary.kpi.votes;

  if (votes > 0) {
    out.push({ key: 'waiting', count: votes, href: '/lev?focus=votes' });
    const at = nearestSilence(summary.topFive, now);
    if (at) out.push({ key: 'silence', at });
  } else {
    out.push({ key: 'caughtUp' });
  }

  if (!payload) return out;
  const s = payload.sections;

  // Good news first: the reader's own applications a member said yes to, and
  // when silence approves the nearest one (PLAN_DAILY_DIGEST §4.7).
  const backed = s.backed;
  if (backed && backed.count > 0 && backed.items[0]) {
    out.push({ key: 'backed', count: backed.count, at: backed.items[0].deadline, href: backed.items[0].url });
  }

  if (s.missions.active > 0) out.push({ key: 'missions', count: s.missions.active, href: '/lev?focus=mtaha' });
  if (s.tasks.overdue > 0) out.push({ key: 'overdue', count: s.tasks.overdue, href: '/myacts' });
  const leads = s.leads?.attention ?? 0;
  if (leads > 0) out.push({ key: 'leads', count: leads });

  const sales = s.whatsNew.byKind.sales ?? 0;
  const messages = s.whatsNew.byKind.messages ?? 0;
  const otherNew = s.whatsNew.total - sales - messages;
  if (sales > 0) out.push({ key: 'sales', count: sales });
  if (otherNew > 0) out.push({ key: 'whatsNew', count: otherNew });
  if (messages > 0) out.push({ key: 'rikmaMessages', count: messages, href: '/forum' });

  if (s.suggestions.count > 0) out.push({ key: 'found', count: s.suggestions.count, href: s.suggestions.top[0]?.url ?? '/lev?focus=meData' });

  return out;
}
