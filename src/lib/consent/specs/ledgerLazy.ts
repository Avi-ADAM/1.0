// What a member's device signs so the chain's ledger stands where the server's rows do,
// who brought how much and whose hands the money is in: ledger.post (SPEC §6.9). The opening of a rikma that lived before the
// ledger is the same thing from zero, so it needs no event of its own.

import type { ConsentSpec } from '$lib/server/actions/types';
import type { ConsentEvent } from '../event';
import { VALUE_BOOK, standsAt, type Ledger, type LedgerEntry } from '../ledger';

export const ledgerPostConsentSpec: ConsentSpec = {
  action: 'ledger.post',
  subjectType: 'project',
  subjectIdParam: 'projectId',
  requireConsensus: false,
  // `order` is the signing moment: events are told apart by (signer, subject, action,
  // order), and the same step can honestly happen twice (0→100, 100→0, 0→100).
  predicateFromParams: (params) => ({ order: params.at, entries: params.entries })
};

/** One row of /api/consent/value/[projectId]. */
export type ValueSourceRow = {
  account: string;
  source: string;
  amount: string;
  basis?: { minutes: number; perhour: number };
  because?: string[];
  /** held money whose holder never answered: their silence agreed, not they (./heldConfirm) */
  silent?: true;
};

/** Entries per event: an old rikma opens in a few events, not in one huge one. */
export const ENTRIES_PER_EVENT = 400;

/** source → the approvals the log already cites for it. */
export function citedApprovals(events: Iterable<Pick<ConsentEvent, 'action' | 'predicate'>>): Map<string, Set<string>> {
  const cited = new Map<string, Set<string>>();
  for (const ev of events) {
    if (ev.action !== 'ledger.post' || !Array.isArray(ev.predicate?.entries)) continue;
    for (const e of ev.predicate.entries as Array<Partial<LedgerEntry> | null>) {
      if (typeof e?.source !== 'string' || !Array.isArray(e.because)) continue;
      const seen = cited.get(e.source) ?? new Set<string>();
      for (const ref of e.because) seen.add(String(ref));
      cited.set(e.source, seen);
    }
  }
  return cited;
}

/**
 * The entries that take `ledger` to `rows`: a row that grew, shrank or is new, and
 * a source the server no longer has, which goes to zero. Sorted, so two devices
 * that saw the same thing sign the same thing.
 *
 * `ledger` must be the chain as it stood BEFORE `rows` were asked for: then every
 * step in it is something the server had already, and the difference can only be
 * what the chain is missing.
 *
 * `books` are the ones `rows` list in full. A source of any other book is not theirs to
 * take to zero.
 */
export function planLedgerEntries(
  rows: readonly ValueSourceRow[],
  ledger: Ledger,
  events: Iterable<Pick<ConsentEvent, 'action' | 'predicate'>> = [],
  books: readonly string[] = [VALUE_BOOK]
): LedgerEntry[] {
  const cited = citedApprovals(events);
  const out: LedgerEntry[] = [];
  const listed = new Set<string>();
  for (const r of rows) {
    listed.add(`${r.account}|${r.source}`);
    const from = standsAt(ledger, r.account, r.source);
    if (from === BigInt(r.amount)) continue;
    const because = (r.because ?? []).filter((ref) => !cited.get(r.source)?.has(ref));
    out.push({
      account: r.account,
      source: r.source,
      from: String(from),
      to: r.amount,
      ...(r.basis ? { basis: r.basis } : {}),
      ...(because.length ? { because } : {})
    });
  }
  for (const [account, sources] of ledger) {
    if (!books.some((book) => account.startsWith(book))) continue;
    for (const [source, amount] of sources) {
      if (!listed.has(`${account}|${source}`)) out.push({ account, source, from: String(amount), to: '0' });
    }
  }
  const key = (e: LedgerEntry) => `${e.account}|${e.source}`;
  return out.sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
}

/** What still continues the chain, after it may have moved while the server answered. */
export const stillStanding = (entries: readonly LedgerEntry[], ledger: Ledger): LedgerEntry[] =>
  entries.filter((e) => standsAt(ledger, e.account, e.source) === BigInt(e.from));
