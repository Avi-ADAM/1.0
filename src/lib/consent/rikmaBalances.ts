/**
 * A member's balance IN ONE RIKMA, as Strapi has paid it out — the value the
 * Space projection's `balances` is compared against (T2/A3) and imported
 * from (T6 genesis).
 *
 * Decided 2026-10-30 (PLAN_DISTRIBUTED_EXECUTION, A2 "balances finding"): a
 * balance is money that came from this rikma's splits, nothing else. Not
 * `User.hervachti` — that is one number per user summed over every rikma
 * they are in, so comparing a rikma's balance with it made every member of
 * two rikmas a standing mismatch, and checking it would make one rikma's
 * numbers depend on another's.
 *
 * The rules mirror exactly where Strapi moves `hervachti` for a split:
 *   - when the split is approved (applyTosplitApproval / hervachDeltasFrom):
 *     every entry that is neither the giver (`noten`) nor the receiver
 *     (`mekabel`) of a transfer;
 *   - when its last transfer is confirmed by the receiver (confirmHaluka):
 *     the giver and receiver entries.
 * Amounts are summed per entry in agorot, so float error never accumulates.
 * Like Strapi, the entry's currency is not converted.
 */

import type { SplitPhase } from './splitSettle';

export interface SplitEntryRow {
  member: string;
  /** shekels as Strapi stores the component (float, nullable) */
  amount: number | null | undefined;
  noten?: boolean | null;
  mekabel?: boolean | null;
}

export interface SplitRow {
  finished: boolean | null | undefined;
  entries: SplitEntryRow[];
  /** `confirmed` of each transfer (Haluka) in the split */
  halukasConfirmed: boolean[];
}

const toAgorot = (amount: number | null | undefined): bigint =>
  typeof amount === 'number' && Number.isFinite(amount) ? BigInt(Math.round(amount * 100)) : 0n;

/**
 * What each phase of one split paid, member → agorot. Null = that phase did not
 * happen yet. The one place the two rules above are written: the export sums it
 * and the lazy signer signs it, so the two cannot drift apart.
 */
export function splitPhaseAmounts(split: SplitRow): Record<SplitPhase, Map<string, bigint> | null> {
  const transfersDone =
    split.halukasConfirmed.length > 0 && split.halukasConfirmed.every((c) => c === true);
  const approved = new Map<string, bigint>();
  const received = new Map<string, bigint>();
  for (const e of split.entries) {
    const agorot = toAgorot(e.amount);
    if (!e.member || agorot === 0n) continue;
    const into = e.noten === true || e.mekabel === true ? received : approved;
    into.set(e.member, (into.get(e.member) ?? 0n) + agorot);
  }
  return { approved: split.finished === true ? approved : null, received: transfersDone ? received : null };
}

/** member id → agorot, for every member any split credited. */
export function rikmaSplitBalances(splits: Iterable<SplitRow>): Map<string, bigint> {
  const out = new Map<string, bigint>();
  for (const split of splits) {
    for (const amounts of Object.values(splitPhaseAmounts(split))) {
      for (const [member, agorot] of amounts ?? []) out.set(member, (out.get(member) ?? 0n) + agorot);
    }
  }
  return out;
}
