import { redirect } from '@sveltejs/kit';

/**
 * `/newTimers` is an experiment in drawing the timers, linked from nowhere. Whoever has its
 * address gets the page everyone uses (docs/inprogress/PLAN_TWO_SIDES.md §8, stage 1).
 */
export function load({ url }) {
  redirect(308, '/timers' + url.search);
}
