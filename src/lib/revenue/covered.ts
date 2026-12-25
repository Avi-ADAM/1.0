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
 * `Project.coverOpening`: what the splits from before the rule covered. Written
 * once, with the rikma's first split by the rule (§6).
 */
export type CoverOpening = {
  /** The splits it speaks for. */
  splits: string[];
  /** By `user:<id>` / `rikma:<id>`. */
  covered: Record<string, number>;
};

const openingOf = (v: unknown): CoverOpening | null =>
  isObject(v) && Array.isArray(v.splits) && isObject(v.covered) ? (v as CoverOpening) : null;

/**
 * By `user:<id>` / `rikma:<id>`: how much was covered so far.
 *
 * A split counts from the moment it is proposed, not when its money moved: two
 * splits open together would otherwise cover the same hours twice. `except` is
 * the split being computed again, which must not count itself.
 *
 * `null` when the rikma has a split from before the rule that its opening point
 * does not speak for: the caller works the point out first (`openingPoint`).
 * Reading "nothing recorded" as "nothing covered" would cover hours that were
 * paid long ago.
 */
export function coveredBefore(input: {
  /** `Project.coverOpening`. */
  opening?: unknown;
  splits: readonly CoveringSplit[];
  except?: string | null;
}): Record<string, number> | null {
  const counted = input.splits.filter((s) => s.id !== input.except && !nothing(s));
  const opening = openingOf(input.opening);
  // A waiting run has divided nothing yet, so an empty one is not an old split.
  const old = counted.filter((s) => !isObject(s.cover) && s.planState !== 'waiting');
  if (old.some((s) => !opening?.splits.includes(s.id))) return null;

  const sum: Record<string, number> = {};
  const add = (who: string, amount: unknown) => (sum[who] = (sum[who] ?? 0) + Math.max(0, cents(amount)));
  for (const [who, amount] of Object.entries(opening?.covered ?? {})) add(who, amount);
  for (const s of counted) {
    if (!isObject(s.cover)) continue;
    for (const [who, got] of Object.entries(s.cover)) if (isObject(got)) add(who, got.cover);
  }
  return Object.fromEntries(Object.entries(sum).map(([who, c]) => [who, c / 100]));
}

/** An old split with what it gave, as `splitCoverRead` reads it. */
export type OldSplit = CoveringSplit & {
  finished?: boolean | null;
  closesAt?: string | null;
  /** Each one's share of the income. */
  due: readonly { who: string; amount: number }[];
  /** The transfers that reach someone who holds a share. */
  received: readonly { who: string; amount: number }[];
};

/**
 * Where the count opens for a rikma that divided money before the rule (§6):
 * everything those splits gave someone is cover, up to the value of what they
 * brought. More than that was profit, and nobody starts in debt for it.
 *
 * What a split gave is each one's share of it, also where a transfer is still
 * on its way. But a sale that went into two splits brought its money once: what
 * the splits gave beyond the sales behind them is taken off those who were
 * holding that money, since the others were really paid.
 */
export function openingPoint(input: {
  splits: readonly OldSplit[];
  /** Every sale of the rikma. */
  sales: readonly { amount: number; divided: boolean; splits: readonly string[] }[];
  /** Everything someone brought, at the agreed value. */
  valueOf: (who: string) => number;
}): CoverOpening {
  const old = input.splits.filter((s) => !isObject(s.cover) && !nothing(s) && s.planState !== 'waiting');
  // Agreed on for a later date: it divides on that day, by the rule of that day.
  const divided = old.filter((s) => s.finished || !s.closesAt);
  const ids = new Set(divided.map((s) => s.id));

  const due = new Map<string, number>();
  const kept = new Map<string, number>();
  const add = (m: Map<string, number>, who: string, c: number) => m.set(who, (m.get(who) ?? 0) + c);
  for (const s of divided) {
    for (const d of s.due) add(due, d.who, cents(d.amount)), add(kept, d.who, cents(d.amount));
    for (const r of s.received) add(kept, r.who, -cents(r.amount));
  }

  const given = [...due.values()].reduce((t, c) => t + c, 0);
  const brought = input.sales
    .filter((s) => (s.divided || s.splits.length > 0) && s.splits.every((id) => ids.has(id)))
    .reduce((t, s) => t + cents(s.amount), 0);
  // Every share was rounded on its own.
  const rounding = divided.reduce((t, s) => t + s.due.length, 0);
  const twice = given - brought > rounding ? given - brought : 0;
  const holding = [...kept.values()].reduce((t, c) => t + Math.max(0, c), 0);

  const covered: Record<string, number> = {};
  for (const [who, c] of due) {
    const off = holding > 0 ? (Math.min(twice, holding) * Math.max(0, kept.get(who) ?? 0)) / holding : 0;
    const amount = Math.min(Math.round(c - off), Math.max(0, cents(input.valueOf(who))));
    if (amount > 0) covered[who] = amount / 100;
  }
  return { splits: old.map((s) => s.id), covered };
}
