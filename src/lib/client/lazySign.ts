// The browser half of every lazy signer (F3, PLAN_S2_SUPPORTED_SERVER): once
// per page session per rikma, after the replica first syncs, ask the server
// what it applied without a signature and sign what the chain is missing.
// Fire-and-forget like every shadow signature: a failure is a gap the next
// session closes, never a page error. (settingsLazySign.ts, A2b P3, is the
// original of this pattern and keeps its own copy.)

import type { ConsentEvent } from '$lib/consent/event';
import type { LazySignJob } from '$lib/consent/specs/splitLazy';
import { shadowSignFromCookie } from './shadowSign';

export type LazyPlan<Row> = (rows: Row[], events: ConsentEvent[], projectId: string, now: number) => LazySignJob[];

export function createLazySigner<Row>(endpoint: (projectId: string) => string, plan: LazyPlan<Row>) {
  const started = new Set<string>();
  return {
    /** Number of signatures attempted (0 when skipped). */
    async sign(projectId: string, events: Iterable<ConsentEvent>, fetchFn: typeof fetch = fetch): Promise<number> {
      if (started.has(projectId)) return 0;
      started.add(projectId);
      // Snapshot now: the log keeps growing while the request is in flight.
      const seen = [...events];
      try {
        const res = await fetchFn(endpoint(projectId), { credentials: 'include' });
        if (!res.ok) return 0;
        const body = (await res.json()) as { matured?: Row[] };
        const jobs = plan(body.matured ?? [], seen, projectId, Date.now());
        // In plan order: a timeout before the result it closes into.
        for (const job of jobs) await shadowSignFromCookie(job.spec, job.params);
        return jobs.length;
      } catch {
        return 0;
      }
    },
    /** Tests only. */
    reset(): void {
      started.clear();
    }
  };
}
