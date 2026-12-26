/**
 * What happens to a report's context after it was sent: the server's lines are added once
 * they have reached the log store, and the whole of it is deleted when its time is over.
 */
import { requestIds, type ReportContext } from '$lib/report/context.js';
import { fetchServerLines, type ServerLine } from './serverLines.js';

export type StoredContext = ReportContext & { server?: ServerLine[] };
type Run = (qid: string, vars: Record<string, unknown>) => Promise<any>;
export type ReportRow = { id: string; attributes: { userId?: string | null; createdAt?: string; context?: StoredContext | null } };

/** Lines are looked for once a report is this old; they take a while to arrive. */
const SETTLE_MS = 2 * 60_000;

/** The context with the server's lines, fetched and stored if they were not there yet. */
export async function withServerLines(row: ReportRow, run: Run, now = Date.now(), fetchFn?: typeof fetch): Promise<StoredContext | null> {
  const context = row.attributes.context;
  if (!context || context.server) return context ?? null;
  const sentAt = new Date(row.attributes.createdAt ?? now);
  const lines = await fetchServerLines({ ids: requestIds(context), reporter: row.attributes.userId || null, around: sentAt }, fetchFn);
  if (lines === null) return context;
  const full: StoredContext = { ...context, server: lines };
  // Kept only when it is final: an answer from before the lines arrived is not.
  if (now - sentAt.getTime() >= SETTLE_MS) {
    await run('setSiteReportContext', { id: row.id, context: full }).catch((e) => console.warn('[report] lines not stored', e));
  }
  return full;
}

export async function reportsUpkeep(run: Run, now = new Date(), fetchFn?: typeof fetch): Promise<{ filled: number; cleared: number }> {
  let cleared = 0;
  for (let round = 0; round < 20; round++) {
    const res = await run('siteReportsPastContext', { now: now.toISOString() });
    const rows: { id: string }[] = res?.data?.siteReports?.data ?? [];
    if (!rows.length) break;
    for (const { id } of rows) {
      await run('clearSiteReportContext', { id });
      cleared++;
    }
  }

  let filled = 0;
  const since = new Date(now.getTime() - 3 * 86_400_000).toISOString();
  const recent = await run('siteReportsWithContext', { since });
  for (const row of (recent?.data?.siteReports?.data ?? []) as ReportRow[]) {
    if (!row.attributes.context || row.attributes.context.server) continue;
    if (now.getTime() - Date.parse(row.attributes.createdAt ?? '') < SETTLE_MS) continue;
    const full = await withServerLines(row, run, now.getTime(), fetchFn);
    if (full?.server) filled++;
  }
  return { filled, cleared };
}
