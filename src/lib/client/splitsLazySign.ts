// F3 batch 1 — the browser half of lazy split signing. Once per page session
// per rikma, after the replica first syncs: ask the server which profit
// splits it applied, and sign what the chain is missing (planLazySplitSigns).
// Fire-and-forget like every shadow signature: a failure is a gap the next
// session closes, never a page error. Twin of settingsLazySign.ts.

import type { ConsentEvent } from '$lib/consent/event';
import { planLazySplitSigns, type MaturedSplitRow } from '$lib/consent/specs/splitLazy';
import { shadowSignFromCookie } from './shadowSign';

const started = new Set<string>();

/** Number of signatures attempted (0 when skipped). */
export async function signMaturedSplits(
  projectId: string,
  events: Iterable<ConsentEvent>,
  fetchFn: typeof fetch = fetch
): Promise<number> {
  if (started.has(projectId)) return 0;
  started.add(projectId);
  // Snapshot now: the log keeps growing while the request is in flight.
  const seen = [...events];
  try {
    const res = await fetchFn(`/api/consent/splits/${projectId}`, { credentials: 'include' });
    if (!res.ok) return 0;
    const body = (await res.json()) as { matured?: MaturedSplitRow[] };
    const jobs = planLazySplitSigns(body.matured ?? [], seen, projectId, Date.now());
    // In order: a split's timeout before its approvals.
    for (const job of jobs) await shadowSignFromCookie(job.spec, job.params);
    return jobs.length;
  } catch {
    return 0;
  }
}

/** Tests only. */
export function _resetMaturedSplits(): void {
  started.clear();
}
