/**
 * Timers somebody forgot to stop (the rules: `$lib/timers/forgotten`).
 *
 * Two moments, two callers:
 * - `askForgottenTimers` — /api/cron/timers, every few minutes: finds the
 *   stretches that reached their limit, asks the member "still working?" and
 *   sets the timer's clock (a `timegrama` of kind `timer`);
 * - `matureTimerClock` — the timegrama dispatcher, when that clock runs out:
 *   stops the timer, unless the member answered, stopped or restarted it.
 *
 * Only ever stops the clock. Nothing is saved or sent to the rikma: the hours
 * stay on the member's unsaved timer, theirs to correct before they file them.
 *
 * Off: FORGOTTEN_TIMERS=off — nobody is asked and nothing is stopped.
 */

import { env } from '$env/dynamic/private';
import { dateField, fields, gqlStr, numField, run, strField, type Exec } from '../archive/gql.js';
import { closeOpenIntervals, totalHours, type Interval } from '$lib/timers/intervals.js';
import { clockOf, forgottenLimits, isAboutStretch, GRACE_H, openSince, pendingStop, type TimerClock } from '$lib/timers/forgotten.js';
import { timerAutoStopped, timerStillRunning } from '../notifications/maturedNotices.js';
import type { MaturedNotice } from '../notifications/matured.js';
import { readSettled } from './settledRead.js';

const HOUR_MS = 3_600_000;
/** A held clock may fire a moment before its date; more than this and the date was moved. */
const EARLY_MS = 60_000;
/** More running timers than this at once would be a different problem. */
const PAGE = 500;

export interface ForgottenDeps {
  exec: Exec;
  tell: (notice: MaturedNotice) => Promise<void>;
  /** Tell the member's own open tabs to read their timers again. */
  refresh: (ownerId: string) => Promise<void>;
  now?: number;
  /** The gap between two reads of a timer that is being written (tests pass a no-op). */
  wait?: (ms: number) => Promise<unknown>;
}

export const forgottenTimersOn = (): boolean => String(env.FORGOTTEN_TIMERS ?? '').toLowerCase() !== 'off';

const TIMER_SELECTION = `id attributes {
  isActive saved totalHours timers { start stop }
  timegrama { data { id attributes { date done } } }
  users_permissions_user { data { id } }
  activeMesimabetahalich { data { id attributes {
    name finnished lifecycle users_permissions_user { data { id } }
  } } }
}`;

interface RunningTimer {
  id: string;
  since: number;
  intervals: Interval[];
  clock: TimerClock | null;
  ownerId: string;
  missionId: string;
  missionName: string;
}

/**
 * The timer as this module needs it, or null when it is none of our business:
 * not running, already saved, or hanging on no mission in progress — a row
 * nobody can see or correct any more is left exactly as it is.
 */
function runningTimer(node: any): RunningTimer | null {
  const a = node?.attributes;
  if (node?.id == null || a?.isActive !== true || a.saved === true) return null;
  const intervals: Interval[] = (a.timers ?? []).map((i: any) => ({ start: i?.start, stop: i?.stop ?? null }));
  const since = openSince(intervals);
  const mission = a.activeMesimabetahalich?.data;
  const m = mission?.attributes;
  if (since == null || !m || m.finnished === true || m.lifecycle === 'archived' || m.lifecycle === 'released') return null;
  const ownerId = a.users_permissions_user?.data?.id ?? m.users_permissions_user?.data?.id;
  if (ownerId == null) return null;
  return {
    id: String(node.id),
    since,
    intervals,
    clock: clockOf(a),
    ownerId: String(ownerId),
    missionId: String(mission.id),
    missionName: m.name ?? ''
  };
}

/** Set the timer's one clock — the row it already has, or its first. */
async function setClock(exec: Exec, timerId: string, clock: TimerClock | null, at: number, done: boolean): Promise<void> {
  const data = fields(dateField('date', new Date(at)), `done: ${done}`);
  await run(
    exec,
    clock?.id
      ? `mutation { updateTimegrama(id: ${gqlStr(clock.id)}, data: { ${data} }) { data { id } } }`
      : `mutation { createTimegrama(data: { ${data}, ${strField('whatami', 'timer')}, ${strField('timer', timerId)} }) { data { id } } }`,
    'forgottenTimer:clock'
  );
}

/** Close the open stretch at `end`, and let the clock remember that this is what ended it. */
async function stopAt(d: ForgottenDeps, t: RunningTimer, end: number): Promise<void> {
  const { intervals } = closeOpenIntervals(t.intervals, new Date(end).toISOString());
  const list = intervals.map((i) => `{ ${fields(dateField('start', i.start), dateField('stop', i.stop))} }`).join(', ');
  await run(
    d.exec,
    `mutation { updateTimer(id: ${gqlStr(t.id)}, data: { ${fields(
      'isActive: false',
      numField('totalHours', totalHours(intervals)),
      `timers: [${list}]`
    )} }) { data { id } } }`,
    'forgottenTimer:stop'
  );
  await setClock(d.exec, t.id, t.clock, end, true);
  await d.refresh(t.ownerId);
  await d.tell(timerAutoStopped({ ownerId: t.ownerId, missionId: t.missionId, name: t.missionName, hours: (end - t.since) / HOUR_MS }));
}

/** One timer read on its own, whole: what is written back is its full interval list. */
async function readOne(d: ForgottenDeps, timerId: string): Promise<any> {
  const { value, unsettled } = await readSettled(
    () => run(d.exec, `{ timer(id: ${gqlStr(timerId)}) { data { ${TIMER_SELECTION} } } }`, 'forgottenTimer:read'),
    (v: any) => {
      const n = v?.timer?.data;
      return n?.id != null ? [{ id: String(n.id), ...n.attributes }] : [];
    },
    d.wait
  );
  if (unsettled.size) throw new Error(`timer ${timerId} is still being written`);
  return value?.timer?.data ?? null;
}

export interface AskReport {
  running: number;
  asked: string[];
  stopped: string[];
  errors: { id: string; error: string }[];
}

/**
 * Ask about every stretch that reached its limit. One that is already past the
 * whole of it — the clock was down, or the timer ran for days before this
 * existed — is stopped at the limit instead: asking "still working?" at hour
 * thirty only adds two hours nobody worked.
 */
export async function askForgottenTimers(d: ForgottenDeps): Promise<AskReport> {
  const now = d.now ?? Date.now();
  const report: AskReport = { running: 0, asked: [], stopped: [], errors: [] };
  const res = await run(
    d.exec,
    `{ timers(filters: { isActive: { eq: true } }, sort: "id:desc", pagination: { limit: ${PAGE} }) { data { ${TIMER_SELECTION} } } }`,
    'forgottenTimer:list'
  );

  for (const node of res?.timers?.data ?? []) {
    let t = runningTimer(node);
    if (!t) continue;
    report.running++;
    if (pendingStop(t.clock) != null || now < forgottenLimits(t.since, t.clock).askAt) continue;
    try {
      // The list is a moment old, and a stop may have landed since.
      t = runningTimer(await readOne(d, t.id));
      if (!t || pendingStop(t.clock) != null) continue;
      const { askAt, stopAt: limit } = forgottenLimits(t.since, t.clock);
      if (now < askAt) continue;
      if (now >= limit) {
        await stopAt(d, t, limit);
        report.stopped.push(t.id);
        continue;
      }
      // Whoever is asked late still gets the whole time to answer.
      await setClock(d.exec, t.id, t.clock, Math.max(limit, now + GRACE_H * HOUR_MS), false);
      await d.refresh(t.ownerId);
      await d.tell(timerStillRunning({ ownerId: t.ownerId, missionId: t.missionId, name: t.missionName, hours: (now - t.since) / HOUR_MS }));
      report.asked.push(t.id);
    } catch (e) {
      report.errors.push({ id: String(node.id), error: (e as Error).message });
    }
  }
  return report;
}

export type ClockOutcome = 'stopped' | 'answered' | 'moved' | 'notRunning' | 'restarted' | 'off';

/**
 * The clock of a timer ran out. Read again before anything is written: the
 * dispatcher may be holding a date from an hour ago, and an answer given since
 * then is on the row, not in its memory. The dispatcher closes the clock on every
 * outcome but `moved`.
 */
export async function matureTimerClock(d: ForgottenDeps, timerId: string): Promise<ClockOutcome> {
  const now = d.now ?? Date.now();
  const node = await readOne(d, timerId);
  const due = pendingStop(clockOf(node?.attributes));
  if (due == null) return 'answered';
  if (due > now + EARLY_MS) return 'moved';

  if (!forgottenTimersOn()) return 'off';
  const t = runningTimer(node);
  if (!t) return 'notRunning';
  // Stopped after we asked and started again: a new stretch, asked about in its own time.
  if (!isAboutStretch(t.clock, t.since)) return 'restarted';
  await stopAt(d, t, due);
  return 'stopped';
}
