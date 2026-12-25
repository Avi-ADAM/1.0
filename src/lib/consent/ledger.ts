// The vocabulary of ledger.post (SPEC §6.9, PLAN_VALUE_LEDGER V2): a chain of
// numbers inside the signed chain, that every device can sum by itself.
//
// Each number belongs to one SOURCE — the row it came from (`finnished-mission:55`,
// `rikmash:12`, `stipend-payment:7`) — inside one ACCOUNT (`value/user:5`). An
// entry says "this source stood at `from` and now stands at `to`", and it counts
// only when `from` is where the chain already has it. So:
//   - every number continues the one before it, like a bank statement;
//   - the same growth signed by two devices counts once, without a list of what
//     was counted: the second one no longer continues anything;
//   - a correction is just the next entry, with a lower `to`. Nothing is erased.
// An account is the sum of its sources; the rikma's whole value is the sum of its
// `value/…` accounts, and the money it has not divided yet is the sum of its
// `held/…` accounts.

export type LedgerEntry = {
  account: string;
  source: string;
  /** agorot, a canonical decimal integer string */
  from: string;
  to: string;
  /** what `to` is made of, when it is hours: minutes × perhour = to */
  basis?: { minutes: number; perhour: number };
  /** the approvals this growth rests on: `finiapruval:91`, `maap:12` */
  because?: string[];
};

/** account → source → agorot. A source at 0 is absent, so equal ledgers are equal maps. */
export type Ledger = Map<string, Map<string, bigint>>;

/** The book of who brought how much. */
export const VALUE_BOOK = 'value/';
/** The book of whose hands the rikma's money is in (V3, ./heldSources). */
export const HELD_BOOK = 'held/';
/** Value whose owner Strapi no longer knows. It still counts in the rikma's total. */
export const NOBODY = 'none';

const ACCOUNT_RE = /^[a-z]{1,16}\/(?:none|(?:user|rikma):[A-Za-z0-9_-]{1,64})$/;
const SOURCE_RE = /^[a-z][a-z-]{0,39}:[A-Za-z0-9_-]{1,64}$/;
/** One spelling per number: no "+5", "007" or "-0". */
const AMOUNT_RE = /^(?:0|-?[1-9]\d{0,17})$/;

/** The entries of an event, or null when anything in the list is malformed. */
export function parseLedgerEntries(x: unknown): LedgerEntry[] | null {
  if (!Array.isArray(x) || x.length === 0) return null;
  const seen = new Set<string>();
  for (const e of x as Array<Partial<LedgerEntry> | null>) {
    if (!e || typeof e.account !== 'string' || !ACCOUNT_RE.test(e.account)) return null;
    if (typeof e.source !== 'string' || !SOURCE_RE.test(e.source)) return null;
    if (typeof e.from !== 'string' || typeof e.to !== 'string') return null;
    if (!AMOUNT_RE.test(e.from) || !AMOUNT_RE.test(e.to) || e.from === e.to) return null;
    const key = `${e.account}|${e.source}`;
    if (seen.has(key)) return null;
    seen.add(key);
  }
  return x as LedgerEntry[];
}

export const standsAt = (ledger: Ledger, account: string, source: string): bigint =>
  ledger.get(account)?.get(source) ?? 0n;

/**
 * Apply the entries that continue the chain; `accepted` tells which. An entry that
 * does not is skipped alone: a device that signed from a stale read must not take
 * its other, good entries down with it. The input is never mutated.
 */
export function applyLedgerEntries(
  ledger: Ledger,
  entries: readonly LedgerEntry[]
): { ledger: Ledger; accepted: LedgerEntry[] } {
  const next: Ledger = new Map(ledger);
  const copied = new Set<string>();
  const accepted: LedgerEntry[] = [];
  for (const e of entries) {
    if (standsAt(next, e.account, e.source) !== BigInt(e.from)) continue;
    if (!copied.has(e.account)) {
      next.set(e.account, new Map(next.get(e.account)));
      copied.add(e.account);
    }
    const sources = next.get(e.account)!;
    const to = BigInt(e.to);
    if (to === 0n) sources.delete(e.source);
    else sources.set(e.source, to);
    accepted.push(e);
  }
  for (const a of copied) if (next.get(a)!.size === 0) next.delete(a);
  return { ledger: accepted.length ? next : ledger, accepted };
}

/** Each account of a book, summed: `value/user:5` → agorot. */
export function ledgerTotals(ledger: Ledger, book: string = VALUE_BOOK): Map<string, bigint> {
  const out = new Map<string, bigint>();
  for (const [account, sources] of ledger) {
    if (!account.startsWith(book)) continue;
    let sum = 0n;
    for (const v of sources.values()) sum += v;
    out.set(account, sum);
  }
  return out;
}
