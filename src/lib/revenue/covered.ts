/**
 * How much of what each one brought was already covered
 * (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md §4). Pure.
 *
 * Never a counter that is updated: it is the rikma's opening point plus the
 * `cover` every split recorded, so a split that is edited or cancelled needs no
 * correction anywhere else.
 */

import type { CoverSplitShare } from './coverSplit';

/** `Tosplit.cover`: what one split gave each one, by `user:<id>` / `rikma:<id>`. */
export type CoverRecord = Record<string, { cover: number; surplus: number }>;

/** A split of the rikma, as `splitCoverRead` reads it. */
export type CoveringSplit = {
  id: string;
  /** `waiting` and `ran` as in the split schedule; null is an ordinary proposal. */
  planState?: string | null;
  /** Null: written before the rule. */
  cover?: unknown;
};

const cents = (n: unknown) => Math.round((Number(n) || 0) * 100);
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** What a split writes down: everyone who got something, and how much of it was cover. */
export function coverRecord(rows: readonly CoverSplitShare[]): CoverRecord {
  return Object.fromEntries(
    rows.filter((r) => r.amount > 0).map((r) => [r.who, { cover: r.cover, surplus: r.surplus }])
  );
}

/** A run that divided nothing: its row stays in the rikma's list and covers nobody. */
const nothing = (s: CoveringSplit) => s.planState === 'empty' || s.planState === 'cancelled';

/**
 * By `user:<id>` / `rikma:<id>`: how much was covered so far.
 *
 * A split counts from the moment it is proposed, not when its money moved: two
 * splits open together would otherwise cover the same hours twice. `except` is
 * the split being computed again, which must not count itself.
 *
 * `null` when it cannot be known: the rikma divided money before the rule and
 * its opening point was not written yet (§6). Its splits go on as they were,
 * because reading "nothing recorded" as "nothing covered" would cover hours
 * that were paid long ago.
 */
export function coveredBefore(input: {
  /** `Project.coverOpening`. */
  opening?: unknown;
  splits: readonly CoveringSplit[];
  except?: string | null;
}): Record<string, number> | null {
  const counted = input.splits.filter((s) => s.id !== input.except && !nothing(s));
  const opening = isObject(input.opening) ? input.opening : null;
  // A waiting run has divided nothing yet, so an empty one is not an old split.
  if (!opening && counted.some((s) => !isObject(s.cover) && s.planState !== 'waiting')) return null;

  const sum: Record<string, number> = {};
  const add = (who: string, amount: unknown) => (sum[who] = (sum[who] ?? 0) + Math.max(0, cents(amount)));
  for (const [who, amount] of Object.entries(opening ?? {})) add(who, amount);
  for (const s of counted) {
    if (!isObject(s.cover)) continue;
    for (const [who, got] of Object.entries(s.cover)) if (isObject(got)) add(who, got.cover);
  }
  return Object.fromEntries(Object.entries(sum).map(([who, c]) => [who, c / 100]));
}
