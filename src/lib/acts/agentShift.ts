/**
 * "Seeing the shift happen" (docs/inprogress/PLAN_AGENT_WORK.md, AW6): in a rikma,
 * how much of the work now goes through agents, and whether it costs quality.
 * Read from the acts' work logs (AW3); pure.
 *
 * Per calendar month (UTC): tasks reported done, and how many of those through
 * an agent; tasks validated; "not yet" answers; and the median time from a
 * task's opening to its validation. Validation has no timestamp of its own, so
 * a validated task's last update stands in for it — close enough for a median.
 */

import { handoffsOf } from './handoffs';

export interface ShiftAct {
  createdAt: string | null;
  updatedAt: string | null;
  validated: boolean;
  handoffs: unknown;
}

export interface ShiftMonth {
  month: string; // YYYY-MM
  done: number;
  doneThroughAgent: number;
  validated: number;
  returned: number;
  medianHoursToValidation: number | null;
}

const monthOf = (iso: string | null | undefined) => (iso ? String(iso).slice(0, 7) : null);

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** The months `[previous, current]` relative to `now`. */
export function lastTwoMonths(now: Date): [string, string] {
  const cur = now.toISOString().slice(0, 7);
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
  return [prev, cur];
}

export function shiftByMonth(acts: ShiftAct[], months: string[]): ShiftMonth[] {
  return months.map((month) => {
    let done = 0;
    let doneThroughAgent = 0;
    let returned = 0;
    const hours: number[] = [];
    let validated = 0;
    for (const a of acts) {
      const log = handoffsOf(a.handoffs);
      // A task counts once per month it was reported done, by whoever reported it last that month.
      const dones = log.filter((h) => h.phase === 'done' && monthOf(h.at) === month);
      if (dones.length) {
        done += 1;
        if (dones[dones.length - 1].via === 'agent') doneThroughAgent += 1;
      }
      returned += log.filter((h) => h.phase === 'return' && monthOf(h.at) === month).length;
      if (a.validated && monthOf(a.updatedAt) === month) {
        validated += 1;
        const opened = Date.parse(String(a.createdAt ?? ''));
        const closed = Date.parse(String(a.updatedAt ?? ''));
        if (Number.isFinite(opened) && Number.isFinite(closed) && closed >= opened) hours.push((closed - opened) / 3_600_000);
      }
    }
    const m = median(hours);
    return { month, done, doneThroughAgent, validated, returned, medianHoursToValidation: m == null ? null : Math.round(m * 10) / 10 };
  });
}

/** A row of the `agentShiftActs` query. */
export function shiftActOf(node: any): ShiftAct {
  const a = node?.attributes ?? {};
  return { createdAt: a.createdAt ?? null, updatedAt: a.updatedAt ?? null, validated: a.valiIshur === true, handoffs: a.handoffs };
}
