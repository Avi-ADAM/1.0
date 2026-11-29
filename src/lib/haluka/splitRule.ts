/**
 * When a rikma splits its profits — the rule and its dates
 * (docs/inprogress/PLAN_SPLIT_SCHEDULE.md §2).
 *
 * The single source of truth for "when is the next split". Pure: no clock is
 * read here, every function takes `from` explicitly, so the cron, the calendar
 * and the tests agree on the same instant.
 *
 * `null` / missing / unreadable = legacy = `onPropose` — every rikma that
 * existed before this keeps splitting exactly the way it always did.
 */

export type SplitFreq = 'onPropose' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export type SplitRule =
  | { freq: 'onPropose' }
  | { freq: 'daily' }
  /** 0 = Sunday … 6 = Saturday. */
  | { freq: 'weekly'; weekday: number }
  /** 1–31; past a short month's end it lands on that month's last day. */
  | { freq: 'monthly'; day: number }
  | { freq: 'yearly'; month: number; day: number };

export const SPLIT_FREQS: readonly SplitFreq[] = ['onPropose', 'daily', 'weekly', 'monthly', 'yearly'];

/** The hour (UTC) a scheduled split runs on its day — 08:00/09:00 in Israel. */
export const SPLIT_HOUR_UTC = 6;

export const ON_PROPOSE: SplitRule = { freq: 'onPropose' };

const int = (v: unknown): number | null => {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isInteger(n) ? n : null;
};

/**
 * Read whatever is stored (or sent) into a valid rule, or `null` when it is
 * not one. `normalizeSplitRule(null)` is `onPropose`, not `null`: absence is
 * the legacy rule, a malformed object is an error.
 */
export function normalizeSplitRule(raw: unknown): SplitRule | null {
  if (raw == null) return ON_PROPOSE;
  let v: unknown = raw;
  if (typeof v === 'string') {
    try {
      v = JSON.parse(v);
    } catch {
      return null;
    }
  }
  if (!v || typeof v !== 'object') return null;
  const r = v as Record<string, unknown>;
  switch (r.freq) {
    case 'onPropose':
      return ON_PROPOSE;
    case 'daily':
      return { freq: 'daily' };
    case 'weekly': {
      const weekday = int(r.weekday);
      return weekday != null && weekday >= 0 && weekday <= 6 ? { freq: 'weekly', weekday } : null;
    }
    case 'monthly': {
      const day = int(r.day);
      return day != null && day >= 1 && day <= 31 ? { freq: 'monthly', day } : null;
    }
    case 'yearly': {
      const month = int(r.month);
      const day = int(r.day);
      if (month == null || day == null || month < 1 || month > 12 || day < 1) return null;
      return day <= daysIn(2024, month) ? { freq: 'yearly', month, day } : null; // 2024: Feb 29 is allowed
    }
    default:
      return null;
  }
}

/** The stored rule, read leniently: anything unreadable counts as `onPropose`. */
export function ruleOf(raw: unknown): SplitRule {
  return normalizeSplitRule(raw) ?? ON_PROPOSE;
}

export const isPeriodic = (rule: SplitRule | null | undefined): boolean => !!rule && rule.freq !== 'onPropose';

export function sameRule(a: SplitRule | null | undefined, b: SplitRule | null | undefined): boolean {
  return JSON.stringify(ruleOf(a)) === JSON.stringify(ruleOf(b));
}

function daysIn(year: number, month1: number): number {
  return new Date(Date.UTC(year, month1, 0)).getUTCDate();
}

/** The run instant on a given UTC calendar day; the day clamps to the month's length. */
function at(year: number, month0: number, day: number): Date {
  const d = Math.min(day, daysIn(year, month0 + 1));
  return new Date(Date.UTC(year, month0, d, SPLIT_HOUR_UTC, 0, 0, 0));
}

/**
 * The first run strictly after `from`, or `null` for `onPropose` (no clock —
 * a member proposes). Strictly after, so a run that fires at its own instant
 * and asks for the next one never gets itself back.
 */
export function nextSplitAt(rule: SplitRule | null | undefined, from: Date): Date | null {
  const r = ruleOf(rule);
  const y = from.getUTCFullYear();
  const m = from.getUTCMonth();
  const d = from.getUTCDate();
  const after = (c: Date) => c.getTime() > from.getTime();

  switch (r.freq) {
    case 'onPropose':
      return null;
    case 'daily': {
      const today = at(y, m, d);
      return after(today) ? today : at(y, m, d + 1);
    }
    case 'weekly': {
      const delta = (r.weekday - from.getUTCDay() + 7) % 7;
      const c = new Date(Date.UTC(y, m, d + delta, SPLIT_HOUR_UTC));
      return after(c) ? c : new Date(Date.UTC(y, m, d + delta + 7, SPLIT_HOUR_UTC));
    }
    case 'monthly': {
      const c = at(y, m, r.day);
      if (after(c)) return c;
      return m === 11 ? at(y + 1, 0, r.day) : at(y, m + 1, r.day);
    }
    case 'yearly': {
      const c = at(y, r.month - 1, r.day);
      return after(c) ? c : at(y + 1, r.month - 1, r.day);
    }
  }
}

/** The next `count` runs after `from` — the calendar's "coming up". */
export function upcomingSplits(rule: SplitRule | null | undefined, from: Date, count = 4): Date[] {
  const out: Date[] = [];
  let cursor = from;
  for (let i = 0; i < count; i++) {
    const next = nextSplitAt(rule, cursor);
    if (!next) break;
    out.push(next);
    cursor = next;
  }
  return out;
}
