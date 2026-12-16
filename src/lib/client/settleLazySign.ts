// Signs the split money the chain is missing (planSettleSigns). Unlike the
// other lazy signers this is not once per session: the Space session calls it
// whenever the balances disagree, so a split that closes while the rikma is
// open is caught too. Fire-and-forget: a failure is retried at the next one.

import type { ProjectState } from '$lib/consent/projection';
import { planSettleSigns, type SettledPhaseRow } from '$lib/consent/specs/settleLazy';
import { shadowSignFromCookie } from './shadowSign';

const running = new Set<string>();

/** Number of signatures attempted. `state` is read after the server answered. */
export async function signSettledSplits(
  projectId: string,
  state: () => ProjectState | null,
  fetchFn: typeof fetch = fetch
): Promise<number> {
  if (running.has(projectId)) return 0;
  running.add(projectId);
  try {
    const res = await fetchFn(`/api/consent/settlements/${projectId}`, { credentials: 'include' });
    if (!res.ok) return 0;
    const body = (await res.json()) as { settled?: SettledPhaseRow[] };
    const now = state();
    if (!now) return 0;
    const jobs = planSettleSigns(body.settled ?? [], now, projectId);
    for (const job of jobs) await shadowSignFromCookie(job.spec, job.params);
    return jobs.length;
  } catch {
    return 0;
  } finally {
    running.delete(projectId);
  }
}
