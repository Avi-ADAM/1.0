/**
 * What the doors found, for the log. Every outcome is counted and the counts are written
 * every five minutes; one finding is written three times, and then only counted.
 * Names, places and kinds only: never a value, a variable or a token.
 */
import { log } from '$lib/server/log.js';
import { Unsupported } from '$lib/dataLayer/values';

const REPORT_MS = 5 * 60_000;
const REPEAT = 3;

/** @param expected outcomes that are only counted */
export function tally(name: string, expected: string[]) {
  const totals = new Map<string, number>();
  const told = new Map<string, number>();
  let changed = false;
  setInterval(() => {
    if (changed) log.info(`${name} totals`, Object.fromEntries(totals));
    changed = false;
  }, REPORT_MS).unref?.();

  return (outcome: string, query: string, detail: Record<string, unknown> = {}): void => {
    totals.set(outcome, (totals.get(outcome) ?? 0) + 1);
    changed = true;
    if (expected.includes(outcome)) return;
    const key = `${outcome}|${query}|${detail.at ?? ''}`;
    const n = (told.get(key) ?? 0) + 1;
    told.set(key, n);
    if (n <= REPEAT) log.warn(name, { outcome, query, ...detail });
  };
}

/** A parser and Postgres both quote the text they choked on; a name and a code say enough. */
export function reasonOf(e: unknown): string {
  const { code, name, message } = e as { code?: string; name?: string; message?: string };
  if (e instanceof Unsupported) return String(message).slice(0, 80);
  return typeof code === 'string' ? code : (name ?? 'Error');
}
