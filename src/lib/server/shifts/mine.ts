/**
 * A member's coming shifts, from every rikma, as "my month" shows them
 * (docs/inprogress/PLAN_SHIFTS.md §9.3).
 *
 * Read with the member's own session, and the id is the session's too, never the address's.
 * Throws when a read fails: the page says so instead of showing no shifts.
 */
import { asUser } from './exec.js';
import { loadMyAssignments, loadPlanLabels } from './store.js';

export interface MyShift {
  id: string;
  start: string;
  end: string;
  /** 1 comes; above it, the place in line. */
  rank: number;
  draft: boolean;
  planName: string;
  projectId: string | null;
  projectName: string;
  timeZone: string;
}

export async function loadMyShifts(uid: string, jwt: string | undefined, fetch: typeof globalThis.fetch): Promise<MyShift[]> {
  const exec = asUser({ jwt, fetch });
  const mine = await loadMyAssignments(exec, uid, new Date().toISOString());
  const labels = await loadPlanLabels(exec, mine.map((a) => a.shift?.planId ?? '').filter(Boolean));
  return mine
    .flatMap((a) => {
      if (!a.shift || a.shift.state === 'cancelled') return [];
      const label = a.shift.planId ? labels[a.shift.planId] : undefined;
      return {
        id: a.id,
        start: a.shift.start,
        end: a.shift.end,
        rank: a.rank,
        draft: a.state === 'draft',
        planName: label?.name ?? '',
        projectId: label?.projectId ?? a.projectId,
        projectName: label?.projectName ?? '',
        timeZone: label?.timeZone || 'Asia/Jerusalem'
      };
    })
    .sort((x, y) => x.start.localeCompare(y.start) || x.rank - y.rank);
}
