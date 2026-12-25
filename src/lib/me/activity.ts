/**
 * "My month" — the arithmetic of `/me/calendar` (docs/inprogress/PLAN_MY_MONTH.md).
 *
 * Two halves, because only one of them can run on the server:
 *
 *  - `readWork` / `readResourceValue` flatten Strapi's answer into small rows
 *    with instants in them. No calendar, so the server may do it.
 *  - `piecesOf`, `monthOf` and `trendOf` say which day and month a row belongs
 *    to. That depends on the reader's timezone, so they run in the browser.
 *
 * What an hour is worth is decided in one place, `$lib/timers/rate`: the stamp
 * the timer carries, else the mission's value. An hour with no known value is
 * counted as time and never given a price.
 *
 * Amounts of different currencies are never added together.
 */

import { rikmaCurrency } from '$lib/money/resolve.js';
import type { CurrencyCode } from '$lib/money/currencies.js';
import { segmentsFromTimers } from '$lib/recurring/missionMonths.js';
import { normalizeSaveLinks } from '$lib/timers/saveLinks.js';
import { timerRate } from '$lib/timers/rate.js';

const HOUR_MS = 3_600_000;
/** A note is shown beside the hours it explains; the whole of it is in the mission's log. */
const NOTE_MAX = 280;

/**
 * Where the hours stand:
 *  - `running`: the clock is ticking now;
 *  - `open`: stopped, and not sent to the rikma yet;
 *  - `waiting`: sent, and the rikma has not settled it;
 *  - `filed`: recorded.
 */
export type WorkState = 'running' | 'open' | 'waiting' | 'filed';
export const WORK_STATES: readonly WorkState[] = ['running', 'open', 'waiting', 'filed'];

export interface Rikma {
  id: string;
  name: string;
  pic: string | null;
  currency: CurrencyCode;
}

export interface Mission {
  id: string;
  name: string;
  rikmaId: string;
}

export interface WorkSession {
  key: string;
  missionId: string;
  rikmaId: string;
  startMs: number;
  /** null while the clock is running: it is measured up to now. */
  stopMs: number | null;
  /** What an hour of it is worth; null when nothing says. */
  rate: number | null;
  state: WorkState;
  note: string;
  acts: string[];
  links: string[];
}

export interface Work {
  sessions: WorkSession[];
  missions: Record<string, Mission>;
  rikmas: Record<string, Rikma>;
}

/** One resource, as much as the rikma recorded of it at one moment. */
export interface ResourceEntry {
  id: string;
  name: string;
  rikma: Rikma;
  atMs: number;
  value: number;
}

const rows = (rel: any): any[] => (Array.isArray(rel?.data) ? rel.data : []);

function rikmaOf(node: any): Rikma {
  const a = node?.data?.attributes;
  return {
    id: String(node?.data?.id ?? ''),
    name: String(a?.projectName ?? ''),
    pic: a?.profilePic?.data?.attributes?.formats?.thumbnail?.url ?? a?.profilePic?.data?.attributes?.url ?? null,
    currency: rikmaCurrency(a)
  };
}

function stateOf(a: any, running: boolean): WorkState {
  if (running) return 'running';
  if (!a?.saved) return 'open';
  // A vote on these hours that is still open. A rikma of one files without a vote.
  return rows(a.finiapruvals).some((f) => f?.attributes?.archived !== true) ? 'waiting' : 'filed';
}

/** @param attributes `usersPermissionsUser.data.attributes` from qid 37 */
export function readWork(attributes: any): Work {
  const work: Work = { sessions: [], missions: {}, rikmas: {} };
  for (const timer of rows(attributes?.timers)) {
    const a = timer?.attributes ?? {};
    const mission = a.mesimabetahalich?.data;
    const rikma = rikmaOf(a.project);
    const missionId = String(mission?.id ?? '');
    work.rikmas[rikma.id] ??= rikma;
    work.missions[missionId] ??= { id: missionId, name: String(mission?.attributes?.name ?? ''), rikmaId: rikma.id };

    const rate = timerRate(a, mission?.attributes?.perhour);
    const note = typeof a.saveText === 'string' ? a.saveText.trim().slice(0, NOTE_MAX) : '';
    const acts = rows(a.acts).map((act) => String(act?.attributes?.shem ?? '')).filter(Boolean);
    const links = normalizeSaveLinks(a.saveLinks);

    segmentsFromTimers([timer]).forEach((segment, i) => {
      const startMs = segment?.start ? new Date(segment.start).getTime() : NaN;
      if (!Number.isFinite(startMs)) return;
      const stopMs = segment.stop ? new Date(segment.stop).getTime() : null;
      // A stretch nobody closed on a timer that is not running has no length to
      // count: measured "up to now" it would grow for ever.
      const running = stopMs === null && a.isActive === true;
      if (!running && !(Number(stopMs) > startMs)) return;
      work.sessions.push({
        key: `${timer.id}-${i}`,
        missionId,
        rikmaId: rikma.id,
        startMs,
        stopMs,
        rate,
        state: stateOf(a, running),
        note,
        acts,
        links
      });
    });
  }
  work.sessions.sort((x, y) => x.startMs - y.startMs);
  return work;
}

/**
 * What the rikmas recorded for the member's resources, and when.
 *
 * A resource given once is one entry, on the day it was recorded. A recurring
 * one is an entry per settled month; a delivery line of units and not of money
 * takes its part of the total.
 *
 * @param attributes `usersPermissionsUser.data.attributes` from qid 309
 */
export function readResourceValue(attributes: any): ResourceEntry[] {
  const out: ResourceEntry[] = [];
  for (const node of rows(attributes?.rikmashes)) {
    const a = node?.attributes ?? {};
    const rikma = rikmaOf(a.project);
    const total = Number(a.total ?? a.agprice ?? a.price ?? 0) || 0;
    const base = { name: String(a.sp?.data?.attributes?.name || a.name || ''), rikma };
    const lines = (a.deliveries ?? []).filter((d: any) => d?.deliveredAt);
    const units = lines.reduce((sum: number, d: any) => sum + (Number(d.quantity) || 0), 0);
    if (lines.length && units > 0) {
      lines.forEach((d: any, i: number) => {
        const atMs = new Date(d.deliveredAt).getTime();
        if (Number.isFinite(atMs)) {
          out.push({ ...base, id: `${node.id}-${i}`, atMs, value: (total * (Number(d.quantity) || 0)) / units });
        }
      });
      continue;
    }
    const atMs = new Date(a.createdAt).getTime();
    if (Number.isFinite(atMs)) out.push({ ...base, id: String(node.id), atMs, value: total });
  }
  return out;
}

/* ── the calendar: from here on, the reader's own timezone ─────────────────── */

const two = (n: number) => String(n).padStart(2, '0');

/** `YYYY-MM` */
export const monthKey = (at: Date | number): string => {
  const d = new Date(at);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}`;
};
/** `YYYY-MM-DD` */
export const dayKey = (at: Date | number): string => `${monthKey(at)}-${two(new Date(at).getDate())}`;

export const isMonthKey = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);

/** Midnight of the first of the month. */
export function monthStart(month: string): Date {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1);
}

export function addMonths(month: string, by: number): string {
  const d = monthStart(month);
  return monthKey(new Date(d.getFullYear(), d.getMonth() + by, 1));
}

/** Midnight of a `YYYY-MM-DD`. */
export function dayStart(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** The part of a session that falls inside one day. */
export interface WorkPiece {
  day: string;
  startMs: number;
  stopMs: number;
  hours: number;
  session: WorkSession;
}

/** Cut every session at midnight, so a night's work is counted in the day, and the month, it was done in. */
export function piecesOf(sessions: WorkSession[], nowMs: number): WorkPiece[] {
  const out: WorkPiece[] = [];
  for (const session of sessions) {
    const stop = session.stopMs ?? nowMs;
    let from = session.startMs;
    while (from < stop) {
      const d = new Date(from);
      // The next midnight by the calendar, not 24 hours on: a clock change makes a day of 23 or 25.
      const to = Math.min(stop, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime());
      out.push({ day: dayKey(from), startMs: from, stopMs: to, hours: (to - from) / HOUR_MS, session });
      from = to;
    }
  }
  return out;
}

/** What was accrued in one currency. */
export interface Accrued {
  currency: CurrencyCode;
  work: number;
  resources: number;
  total: number;
}

export interface RikmaMonth extends Rikma {
  hours: number;
  work: number;
  resources: number;
  total: number;
}

export interface MissionMonth extends Mission {
  hours: number;
  /** null when none of its hours has a known value. */
  value: number | null;
  currency: CurrencyCode;
  rikmaName: string;
}

export interface DayWork {
  day: string;
  hours: number;
  byRikma: { rikmaId: string; hours: number }[];
  pieces: WorkPiece[];
}

export interface Month {
  month: string;
  hours: number;
  /** Per currency, the largest first. Empty when nothing was accrued. */
  accrued: Accrued[];
  /** Hours whose value nothing says; they are in `hours` and in no amount. */
  unpriced: number;
  days: Map<string, DayWork>;
  rikmas: RikmaMonth[];
  missions: MissionMonth[];
  /** Hours by where they stand. */
  states: Record<WorkState, number>;
  busiest: DayWork | null;
  entries: ResourceEntry[];
}

/**
 * One month, from everything there is.
 *
 * @param untilMs stop here — the same day of an earlier month, for a comparison
 *   that is fair to a month still running.
 */
export function monthOf(
  month: string,
  work: Work,
  pieces: WorkPiece[],
  entries: ResourceEntry[],
  untilMs = Infinity
): Month {
  const days = new Map<string, DayWork>();
  const rikmas = new Map<string, RikmaMonth>();
  const missions = new Map<string, MissionMonth>();
  const states: Record<WorkState, number> = { running: 0, open: 0, waiting: 0, filed: 0 };
  let hours = 0;
  let unpriced = 0;

  const rikmaRow = (rikma: Rikma): RikmaMonth => {
    let row = rikmas.get(rikma.id);
    if (!row) rikmas.set(rikma.id, (row = { ...rikma, hours: 0, work: 0, resources: 0, total: 0 }));
    return row;
  };

  for (const whole of pieces) {
    if (!whole.day.startsWith(month) || whole.startMs >= untilMs) continue;
    const piece =
      whole.stopMs > untilMs
        ? { ...whole, stopMs: untilMs, hours: (untilMs - whole.startMs) / HOUR_MS }
        : whole;
    const { session } = piece;
    hours += piece.hours;
    states[session.state] += piece.hours;

    let day = days.get(piece.day);
    if (!day) days.set(piece.day, (day = { day: piece.day, hours: 0, byRikma: [], pieces: [] }));
    day.hours += piece.hours;
    day.pieces.push(piece);
    const share = day.byRikma.find((r) => r.rikmaId === session.rikmaId);
    if (share) share.hours += piece.hours;
    else day.byRikma.push({ rikmaId: session.rikmaId, hours: piece.hours });

    const rikma = rikmaRow(work.rikmas[session.rikmaId]);
    rikma.hours += piece.hours;

    let mission = missions.get(session.missionId);
    if (!mission) {
      mission = { ...work.missions[session.missionId], hours: 0, value: null, currency: rikma.currency, rikmaName: rikma.name };
      missions.set(session.missionId, mission);
    }
    mission.hours += piece.hours;

    if (session.rate === null) unpriced += piece.hours;
    else {
      const value = piece.hours * session.rate;
      rikma.work += value;
      mission.value = (mission.value ?? 0) + value;
    }
  }

  const mine = entries.filter((e) => monthKey(e.atMs) === month && e.atMs < untilMs);
  for (const entry of mine) rikmaRow(entry.rikma).resources += entry.value;

  const byCurrency = new Map<CurrencyCode, Accrued>();
  for (const rikma of rikmas.values()) {
    rikma.total = rikma.work + rikma.resources;
    if (!rikma.total) continue;
    let sum = byCurrency.get(rikma.currency);
    if (!sum) byCurrency.set(rikma.currency, (sum = { currency: rikma.currency, work: 0, resources: 0, total: 0 }));
    sum.work += rikma.work;
    sum.resources += rikma.resources;
    sum.total += rikma.total;
  }

  let busiest: DayWork | null = null;
  for (const day of days.values()) if (!busiest || day.hours > busiest.hours) busiest = day;

  return {
    month,
    hours,
    accrued: [...byCurrency.values()].sort((a, b) => b.total - a.total),
    unpriced,
    days,
    rikmas: [...rikmas.values()].sort((a, b) => b.hours - a.hours || b.total - a.total),
    missions: [...missions.values()].sort((a, b) => b.hours - a.hours),
    states,
    busiest,
    entries: mine.sort((a, b) => a.atMs - b.atMs)
  };
}

/**
 * The month before, and up to where: a month that is still running is compared
 * with the same days of the one before it, and a finished month with all of it.
 */
export function comparedTo(month: string, nowMs: number): { month: string; untilMs: number } {
  const previous = addMonths(month, -1);
  if (monthKey(nowMs) !== month) return { month: previous, untilMs: Infinity };
  const now = new Date(nowMs);
  const from = monthStart(previous);
  const last = new Date(from.getFullYear(), from.getMonth() + 1, 0).getDate();
  if (now.getDate() > last) return { month: previous, untilMs: Infinity };
  return {
    month: previous,
    untilMs: new Date(from.getFullYear(), from.getMonth(), now.getDate(), now.getHours(), now.getMinutes()).getTime()
  };
}

/**
 * The last months' hours, the oldest first, ending in `month`. Months with
 * nothing in them are there too: a gap is part of the picture.
 */
export function trendOf(
  month: string,
  pieces: WorkPiece[],
  count = 12
): { month: string; hours: number; byRikma: Record<string, number> }[] {
  const out = Array.from({ length: count }, (_, i) => ({
    month: addMonths(month, i - count + 1),
    hours: 0,
    byRikma: {} as Record<string, number>
  }));
  const at = new Map(out.map((m) => [m.month, m]));
  for (const piece of pieces) {
    const row = at.get(piece.day.slice(0, 7));
    if (!row) continue;
    row.hours += piece.hours;
    row.byRikma[piece.session.rikmaId] = (row.byRikma[piece.session.rikmaId] ?? 0) + piece.hours;
  }
  return out;
}

/**
 * The rikmas in the order they get a colour: by all the hours there ever were,
 * so turning to another month repaints nothing.
 */
export function rikmaOrder(work: Work, pieces: WorkPiece[]): string[] {
  const hours = new Map<string, number>();
  for (const p of pieces) hours.set(p.session.rikmaId, (hours.get(p.session.rikmaId) ?? 0) + p.hours);
  return Object.keys(work.rikmas).sort((a, b) => (hours.get(b) ?? 0) - (hours.get(a) ?? 0) || a.localeCompare(b));
}

/** Weeks of a month, whole ones: the days before the 1st and after the last belong to the neighbours. */
export function weeksOf(month: string, firstDay = 0): string[][] {
  const start = monthStart(month);
  const lead = (start.getDay() - firstDay + 7) % 7;
  const last = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  const weeks: string[][] = [];
  for (let i = 0; i < Math.ceil((lead + last) / 7); i++) {
    weeks.push(
      Array.from({ length: 7 }, (_, j) =>
        dayKey(new Date(start.getFullYear(), start.getMonth(), 1 - lead + i * 7 + j))
      )
    );
  }
  return weeks;
}

/** The day a week opens on, 0 = Sunday. The browser knows most; where it does not, the site's languages do. */
export function weekOpensOn(locale: string, lang: string): number {
  try {
    const l = new Intl.Locale(locale) as any;
    const first = (l.getWeekInfo?.() ?? l.weekInfo)?.firstDay;
    if (first) return first % 7;
  } catch {
    // An older browser: the short list below.
  }
  return ['ru', 'es', 'fr', 'zh'].includes(lang) ? 1 : 0;
}

/** Anything with a start and maybe an end. */
interface Spanning {
  id: string;
  start: string;
  end: string | null;
}

/** Whether it covers any of `[fromMs, toMs)`. No end: it is still out. */
export function covers(b: Spanning, fromMs: number, toMs: number): boolean {
  const s = new Date(b.start).getTime();
  const e = b.end === null ? Infinity : new Date(b.end).getTime();
  // Something that opens and closes in the same instant still happened that day.
  return s < toMs && (e > fromMs || (e === s && s >= fromMs));
}

/**
 * A line of its own for each thread in the month, so a resource runs at one
 * height across the weeks. A line is used again once its resource has come back.
 */
export function lanesOf<T extends Spanning>(bookings: T[]): Map<string, number> {
  const lanes = new Map<string, number>();
  const freeAt: number[] = [];
  const byStart = [...bookings].sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  for (const b of byStart) {
    // Whole days: two threads that touch the same square cannot share a line.
    const from = dayStart(dayKey(new Date(b.start))).getTime();
    const endMs = b.end === null ? Infinity : new Date(b.end).getTime();
    let lane = freeAt.findIndex((t) => t <= from);
    if (lane === -1) lane = freeAt.length;
    const lastDay = Number.isFinite(endMs) ? dayStart(dayKey(Math.max(endMs - 1, from))) : null;
    freeAt[lane] = lastDay
      ? new Date(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate() + 1).getTime()
      : Infinity;
    lanes.set(b.id, lane);
  }
  return lanes;
}
