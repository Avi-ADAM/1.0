/**
 * The timer widget's view of a member's missions (the Chrome extension,
 * `extensions/chrome-timer`, through `/api/timer-widget`). Pure.
 *
 * Read from `8getMissionsOnProgress` — the member's own missions in progress,
 * so a mission found here is one they hold, and the extension can only ever
 * start or stop their own clock.
 */
import { calculateTotalHours } from '../func/timers.js';

export interface WidgetMission {
  missionId: string;
  missionName: string;
  projectId: string | null;
  projectName: string;
  /** The clock is running now. */
  running: boolean;
  /** Start of the interval still open — what a live clock counts from. */
  runningSince: string | null;
  /** Hours on the current, unsaved timer (stopped intervals plus the open one up to `now`). */
  unsavedHours: number;
}

export interface WidgetState {
  running: WidgetMission | null;
  missions: WidgetMission[];
}

type Interval = { start?: string | null; stop?: string | null };

function openStart(timers: unknown): string | null {
  if (!Array.isArray(timers)) return null;
  for (let i = timers.length - 1; i >= 0; i--) {
    const seg = timers[i] as Interval | null;
    if (seg?.start && !seg.stop) return seg.start;
  }
  return null;
}

/** The raw mission rows of `8getMissionsOnProgress`. */
export function missionRowsOf(res: any): any[] {
  return res?.data?.usersPermissionsUser?.data?.attributes?.mesimabetahaliches?.data ?? [];
}

export function shapeMission(row: any, now: Date = new Date()): WidgetMission {
  const a = row?.attributes ?? {};
  const timer = a.activeTimer?.data?.attributes;
  // A saved timer is history; the next start opens a new one.
  const live = timer && timer.saved !== true ? timer : null;
  const running = !!live?.isActive;
  const intervals: Interval[] = Array.isArray(live?.timers) ? live.timers : [];
  const closedUpToNow = intervals.map((t) => ({ start: t.start, stop: t.stop ?? (running ? now.toISOString() : t.start) }));
  return {
    missionId: String(row.id),
    missionName: a.name ?? '',
    projectId: a.project?.data?.id != null ? String(a.project.data.id) : null,
    projectName: a.project?.data?.attributes?.projectName ?? '',
    running,
    runningSince: running ? openStart(intervals) : null,
    unsavedHours: live ? Math.round(calculateTotalHours(closedUpToNow) * 100) / 100 : 0
  };
}

/** Running first, then missions with unsaved hours, then by name. */
export function widgetState(rows: any[], now: Date = new Date()): WidgetState {
  const missions = rows.map((r) => shapeMission(r, now));
  missions.sort(
    (a, b) =>
      Number(b.running) - Number(a.running) ||
      Number(b.unsavedHours > 0) - Number(a.unsavedHours > 0) ||
      a.missionName.localeCompare(b.missionName)
  );
  return { running: missions.find((m) => m.running) ?? null, missions };
}

export type WidgetAction = 'start' | 'stop';

export type WidgetPlan =
  | { kind: 'start'; row: any; stopFirst: any | null }
  | { kind: 'stop'; row: any }
  | { kind: 'noop'; reason: 'alreadyRunning' | 'notRunning' }
  | { kind: 'refuse'; status: 404 | 409; code: 'notYourMission' | 'otherRunning'; message: string };

/**
 * What one click does. Starting while another mission's clock runs is refused
 * unless the click said `switch` — hours are equity, and a silent switch is how
 * they land on the wrong mission.
 */
export function planWidgetAction(rows: any[], action: WidgetAction, missionId: string | undefined, allowSwitch: boolean): WidgetPlan {
  const runningRow = rows.find((r) => {
    const t = r?.attributes?.activeTimer?.data?.attributes;
    return t?.isActive && t.saved !== true;
  });
  if (action === 'stop') {
    const row = missionId ? rows.find((r) => String(r.id) === String(missionId)) : runningRow;
    if (missionId && !row) return { kind: 'refuse', status: 404, code: 'notYourMission', message: 'Not one of your missions in progress.' };
    const t = row?.attributes?.activeTimer?.data?.attributes;
    if (!row || !t?.isActive) return { kind: 'noop', reason: 'notRunning' };
    return { kind: 'stop', row };
  }
  const row = rows.find((r) => String(r.id) === String(missionId));
  if (!row) return { kind: 'refuse', status: 404, code: 'notYourMission', message: 'Not one of your missions in progress.' };
  if (runningRow && String(runningRow.id) === String(row.id)) return { kind: 'noop', reason: 'alreadyRunning' };
  if (runningRow && !allowSwitch) {
    return {
      kind: 'refuse',
      status: 409,
      code: 'otherRunning',
      message: `A timer is running on "${runningRow.attributes?.name ?? ''}". Send switch: true to stop it and start this one.`
    };
  }
  return { kind: 'start', row, stopFirst: runningRow ?? null };
}
