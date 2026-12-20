/**
 * Reading a timer's interval list while something may be writing it.
 *
 * Strapi replaces a repeatable component in separate statements, outside a
 * transaction: the old rows go, the new ones are made, the timer's own columns
 * change, and the links appear one by one. A read in between gets a short list,
 * or an empty one, with no error — seen on the live site (2026-12-20: 13 of 47
 * reads during rewrites of one 12-interval timer). A save that believed it would
 * file fewer hours, and write the short list back for good.
 *
 * The timer's own columns give it away: `totalHours` is the sum of the closed
 * intervals, and `isActive` means one of them is open. A read that contradicts
 * itself is repeated. Some old timers really do carry a counter that drifted
 * from the list, so one that stays exactly the same over SAME_READS reads is
 * accepted as it stands.
 */

import { totalHours as hoursOfIntervals, openIntervals } from '$lib/timers/intervals.js';

export interface TimerSnapshot {
	id: string;
	totalHours?: number | string | null;
	isActive?: boolean | null;
	timers?: { start?: string | null; stop?: string | null }[] | null;
}

export const SAME_READS = 4;
export const MAX_READS = 12;
export const READ_GAP_MS = 250;

/** Two roundings of the same list may differ by this much, never by a minute. */
const HOURS_EPSILON = 0.001;

/** Do the timer's columns and its interval list tell the same story? */
export function isConsistent(t: TimerSnapshot): boolean {
	const list = (t.timers ?? []) as { start: string; stop?: string | null }[];
	if (Math.abs(hoursOfIntervals(list) - (Number(t.totalHours) || 0)) > HOURS_EPSILON) return false;
	return (t.isActive === true) === openIntervals(list).length > 0;
}

const fingerprint = (t: TimerSnapshot): string =>
	JSON.stringify([t.totalHours ?? null, t.isActive ?? null, (t.timers ?? []).map((i) => [i?.start, i?.stop ?? null])]);

/**
 * Repeats `read` until every timer in it is settled. `unsettled` names the ones
 * that were still changing at the last read — their list must not be trusted.
 */
export async function readSettled<T>(
	read: () => Promise<T>,
	timersOf: (value: T) => TimerSnapshot[],
	wait: (ms: number) => Promise<unknown> = (ms) => new Promise((r) => setTimeout(r, ms))
): Promise<{ value: T; unsettled: Set<string> }> {
	let seen = new Map<string, { print: string; times: number }>();
	for (let n = 1; ; n++) {
		const value = await read();
		const unsettled = new Set<string>();
		const next: typeof seen = new Map();
		for (const t of timersOf(value)) {
			const print = fingerprint(t);
			const before = seen.get(t.id);
			const times = before?.print === print ? before.times + 1 : 1;
			next.set(t.id, { print, times });
			if (!isConsistent(t) && times < SAME_READS) unsettled.add(t.id);
		}
		if (unsettled.size === 0 || n >= MAX_READS) return { value, unsettled };
		seen = next;
		await wait(READ_GAP_MS);
	}
}
