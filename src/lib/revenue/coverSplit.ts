/**
 * How an income is divided — the one place a split turns value into money
 * (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md §1). Pure.
 *
 * 1. Cover: the income first pays what each one brought and has not had covered
 *    yet, at the value the rikma agreed on, all in one rank. Too little money:
 *    everyone gets the same percent of what they are missing.
 * 2. Surplus: what is left goes by everything each one brought since day one.
 *    It is never counted as cover: that would turn a profit into a debt of
 *    future hours, owed only by whoever stays (§2.1).
 *
 * With nothing covered before, the two steps together are exactly
 * `share × income`. What was covered before is `coveredBefore` (`covered.ts`);
 * a caller that has none to pass gets the split as it always was.
 *
 * Amounts come out in whole cents that add up to the income.
 */

import { rikmaKey, type MemberSharesResult } from './memberShares';

export type CoverSplitRow = {
  /** Who this is: `user:5`, `rikma:12` — the value ledger's keys. */
  who: string;
  /** Everything they brought since day one, at the agreed value. */
  value: number;
  /** How much of it earlier splits already covered. */
  covered?: number;
};

export type CoverSplitShare = {
  who: string;
  cover: number;
  surplus: number;
  /** `cover + surplus` — what they get of this income. */
  amount: number;
};

export type CoverSplitResult = {
  /** What everyone together was missing before this income. */
  need: number;
  /** How much of the income went to cover, and how much was surplus. */
  cover: number;
  surplus: number;
  rows: CoverSplitShare[];
};

const cents = (n: number) => Math.round((Number(n) || 0) * 100);

/**
 * `total` cents by `weights`, in whole cents that add up to it. The odd cents go
 * to the largest remainders, and a tie goes by name, so the same people get the
 * same amounts in whatever order they are listed. (`distribute` in
 * `crypto/money` leaves every odd cent with the last one on the list.)
 */
function apportion(total: number, weights: readonly number[], names: readonly string[]): number[] {
  const sum = weights.reduce((s, w) => s + BigInt(w), 0n);
  if (total <= 0 || sum <= 0n) return weights.map(() => 0);
  const parts = weights.map((w) => BigInt(total) * BigInt(w));
  const out = parts.map((x) => Number(x / sum));
  const odd = total - out.reduce((s, x) => s + x, 0);
  parts
    .map((x, i) => ({ i, rest: x % sum }))
    .sort((a, b) => (a.rest === b.rest ? (names[a.i] < names[b.i] ? -1 : 1) : a.rest > b.rest ? -1 : 1))
    .slice(0, odd)
    .forEach(({ i }) => (out[i] += 1));
  return out;
}

export function coverSplit(input: { income: number; rows: readonly CoverSplitRow[] }): CoverSplitResult {
  const income = Math.max(0, cents(input.income));
  const names = input.rows.map((r) => r.who);
  const value = input.rows.map((r) => Math.max(0, cents(r.value)));
  const missing = input.rows.map((r, i) => Math.max(0, value[i] - Math.max(0, cents(r.covered ?? 0))));
  const need = missing.reduce((s, m) => s + m, 0);

  const cover = apportion(Math.min(income, need), missing, names);
  const surplus = apportion(income - Math.min(income, need), value, names);
  const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / 100;
  return {
    need: need / 100,
    cover: sum(cover),
    surplus: sum(surplus),
    rows: names.map((who, i) => ({
      who,
      cover: cover[i] / 100,
      surplus: surplus[i] / 100,
      amount: (cover[i] + surplus[i]) / 100
    }))
  };
}

/** A member, in the value ledger's keys; a rikma is `rikmaKey`. */
export const memberKey = (uid: string | number) => `user:${uid}`;
/**
 * Value of people no longer in the rikma: its part of the income belongs to
 * nobody here, as it always did. It is covered like anyone's, so that it does
 * not go on taking from what the others are missing for good.
 */
const OTHERS = 'others';
const NOTHING: CoverSplitShare = { who: '', cover: 0, surplus: 0, amount: 0 };

/** An income over a rikma's shares (`memberShares`): what each member and each partner rikma gets of it. */
export function shareIncome(
  income: number,
  shares: Pick<MemberSharesResult, 'rows' | 'partnerRows' | 'others'>,
  /** By `user:<id>` / `rikma:<id>`: how much of their value earlier splits covered. */
  covered: Readonly<Record<string, number>> = {}
) {
  const row = (who: string, value: number) => ({ who, value, covered: covered[who] });
  const here = [
    ...shares.rows.map((r) => row(memberKey(r.uid), r.total)),
    ...shares.partnerRows.map((r) => row(rikmaKey(r.pid), r.total))
  ];
  // Whoever left is one of the others now, with what was covered for them by name.
  const names = new Set(here.map((r) => r.who));
  const gone = Object.entries(covered).reduce((sum, [who, amount]) => (names.has(who) ? sum : sum + amount), 0);
  const split = coverSplit({ income, rows: [...here, { who: OTHERS, value: shares.others, covered: gone }] });
  const by = new Map(split.rows.map((r) => [r.who, r]));
  return {
    ...split,
    ofMember: (uid: string | number) => by.get(memberKey(uid)) ?? NOTHING,
    ofPartner: (pid: string | number) => by.get(rikmaKey(pid)) ?? NOTHING
  };
}
