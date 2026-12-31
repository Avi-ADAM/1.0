/**
 * A timer somebody forgot to stop: when we ask, and when it stops by itself.
 *
 * Eight hours in a row on one thing is a real working day; twenty-four is not.
 * So a stretch that reaches ASK_AFTER_H gets "still working?", and with no
 * answer for GRACE_H more it is stopped — ten hours in. A yes is worth
 * ASK_AGAIN_H, not another whole day: somebody who confirmed and then forgot
 * must not be found again only at hour sixteen.
 *
 * The stretch is the open interval alone. A stop and a new start is a new
 * stretch, whatever the timer already holds.
 *
 * What was asked lives on the timer's own clock (a `timegrama` row):
 * - pending (`done` not true): we asked, and at `date` the timer stops;
 * - `done`: answered at `date`, or stopped at `date` — see `wasAutoStopped`.
 *
 * Pure: the server decides with it (`$lib/server/timers/forgotten`) and the time
 * editor shows with it.
 */

const HOUR_MS = 3_600_000;

export const ASK_AFTER_H = 8;
export const GRACE_H = 2;
export const ASK_AGAIN_H = 4;

export interface TimerClock {
  id?: string | null;
  date?: string | null;
  done?: boolean | null;
}

type Interval = { start?: string | null; stop?: string | null };

const ms = (v: unknown): number | null => {
  const n = v ? new Date(String(v)).getTime() : NaN;
  return Number.isFinite(n) ? n : null;
};

/** The timer's clock, out of its Strapi relation. */
export function clockOf(timerAttributes: any): TimerClock | null {
  const d = timerAttributes?.timegrama?.data;
  return d?.id != null ? { id: String(d.id), date: d.attributes?.date ?? null, done: d.attributes?.done ?? null } : null;
}

/** Start of the interval that is still open, or null when nothing runs. */
export function openSince(intervals: readonly Interval[] | null | undefined): number | null {
  const list = Array.isArray(intervals) ? intervals : [];
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i]?.start && !list[i]?.stop) return ms(list[i].start);
  }
  return null;
}

/** When this stretch is asked about, and the most it can come to with no answer. */
export function forgottenLimits(since: number, clock: TimerClock | null): { askAt: number; stopAt: number } {
  const answered = clock?.done === true ? ms(clock.date) : null;
  const askAt = Math.max(since + ASK_AFTER_H * HOUR_MS, answered == null ? 0 : answered + ASK_AGAIN_H * HOUR_MS);
  return { askAt, stopAt: askAt + GRACE_H * HOUR_MS };
}

/** We asked and are waiting: the moment the timer stops. Null when nothing is pending. */
export function pendingStop(clock: TimerClock | null): number | null {
  return clock && clock.done !== true ? ms(clock.date) : null;
}

/**
 * Is the pending question about this stretch? A timer stopped after we asked and
 * started again still carries the old question until its moment passes; a new
 * stretch is asked about in its own time.
 */
export function isAboutStretch(clock: TimerClock | null, since: number): boolean {
  const at = pendingStop(clock);
  return at != null && at >= since + ASK_AFTER_H * HOUR_MS;
}

/** Did this interval end because nobody answered? Its end is the clock's own moment, to the millisecond. */
export function wasAutoStopped(interval: Interval | null | undefined, clock: TimerClock | null): boolean {
  const stop = ms(interval?.stop);
  return stop != null && clock?.done === true && ms(clock.date) === stop;
}
