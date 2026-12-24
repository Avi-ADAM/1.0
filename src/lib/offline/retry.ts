/**
 * What a screen does while it shows a saved copy because the server did not
 * answer: ask again by itself, and call it a problem only once it repeats.
 * One miss is usually gone a few seconds later, and "the server is not
 * answering" frightens a member over nothing they need to act on.
 */

import { browser } from '$app/env';
import { onBackOnline, online } from '$lib/stores/network';

/** Failures in a row before the member is told there is a problem. */
export const TROUBLE_AFTER = 3;

const WAIT_MS = [4_000, 10_000, 30_000, 60_000];

/** How long to wait after the `failures`-th failure in a row. */
export function retryDelay(failures: number): number {
  return WAIT_MS[Math.min(Math.max(failures, 1), WAIT_MS.length) - 1];
}

/**
 * Call `again` once: after the wait, or as soon as the network returns or the
 * tab is shown again. A hidden or offline tab waits for that moment instead of
 * asking in vain. Returns the cancel.
 */
export function retryIn(failures: number, again: () => void): () => void {
  if (!browser) return () => {};
  const cancel = () => {
    clearTimeout(timer);
    off();
  };
  const go = () => {
    cancel();
    again();
  };
  const timer = setTimeout(() => {
    if (online() && document.visibilityState !== 'hidden') go();
  }, retryDelay(failures));
  const off = onBackOnline(go);
  return cancel;
}

/** When a copy was saved, as a member reads it: the hour if it was today, else the date too. */
export function savedWhen(
  savedAt: number,
  locale: string | undefined,
  now = Date.now()
): { today: boolean; when: string } {
  const at = new Date(savedAt);
  const today = at.toDateString() === new Date(now).toDateString();
  const when = new Intl.DateTimeFormat(locale || undefined, {
    ...(today ? {} : { dateStyle: 'short' }),
    timeStyle: 'short'
  }).format(at);
  return { today, when };
}
