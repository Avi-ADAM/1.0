// "This money is with me" — the holder's own word on the held book, format:
// SPEC_CONSENT_FORMAT §6.11.
//
// ledger.post may be signed by whichever member's device synced first, so it says what
// the server shows and not what the holder says. A sale from the site's form carries the
// holder's word already (sale.record); one from the shop, the API, a deal or a donation
// does not. Here the holder's own device adds it at its next sync, one event for
// everything it holds, and says that it was the device that signed.
//
// Silence is not turned into a word: money a claim gave someone because they never
// answered stays "waiting for the holder" until they say something.
//
// No reducer, on purpose: it is evidence that ../ledgerAudit reads from the log.
//
// Pure: no browser, no fetch.

import type { ConsentSpec } from '$lib/server/actions/types';
import type { ConsentEvent } from '../event';
import { HELD_BOOK } from '../ledger';
import type { ProjectState } from '../projection';
import { ENTRIES_PER_EVENT, type ValueSourceRow } from './ledgerLazy';

export type Hold = { /** `sale:12`, `tosplit:30` */ source: string; /** agorot */ amount: string };

export const heldConfirmConsentSpec: ConsentSpec = {
  action: 'held.confirm',
  subjectType: 'project',
  subjectIdParam: 'projectId',
  requireConsensus: false,
  // As in ledger.post, `order` is the signing moment and tells events apart.
  predicateFromParams: (params) => ({ order: params.at, holds: params.holds, why: params.why })
};

/** The mark of a signature a device gave after checking the server, not on a press ($lib/client/founding). */
const DEVICE_MATCH = 'device-match';
const SOURCE_RE = /^[a-z][a-z-]{0,39}:[A-Za-z0-9_-]{1,64}$/;
const AMOUNT_RE = /^(?:0|-?[1-9]\d{0,17})$/;

export type HeldWord = (account: string, source: string, amount: bigint) => boolean;

/**
 * Has the holder said, on this chain, that exactly this amount is with them? Their latest
 * word on the source counts; for a sale, so does the report they signed or agreed to.
 */
export function heldWord(state: Pick<ProjectState, 'sales'>, events: Iterable<ConsentEvent>): HeldWord {
  const said = new Map<string, { ts: number; amount: string }>();
  for (const ev of events) {
    const holds = ev.action === 'held.confirm' ? (ev.predicate as { holds?: unknown } | undefined)?.holds : null;
    if (!Array.isArray(holds)) continue;
    for (const h of holds as Array<Partial<Hold> | null>) {
      if (typeof h?.source !== 'string' || !SOURCE_RE.test(h.source)) continue;
      if (typeof h.amount !== 'string' || !AMOUNT_RE.test(h.amount)) continue;
      const key = `${HELD_BOOK}user:${ev.actor}|${h.source}`;
      if ((said.get(key)?.ts ?? -Infinity) <= ev.ts) said.set(key, { ts: ev.ts, amount: h.amount });
    }
  }
  return (account, source, amount) => {
    if (said.get(`${account}|${source}`)?.amount === String(amount)) return true;
    const sale = source.startsWith('sale:') ? state.sales.get(source.slice('sale:'.length)) : undefined;
    // Agreed by silence is agreed, and still not the holder's word.
    if (!sale || sale.status === 'open' || sale.confirmedBy === 'timeout') return false;
    return account === `${HELD_BOOK}user:${sale.holderId}` && BigInt(Math.round((sale.version.total ?? 0) * 100)) === amount;
  };
}

/** What this member's device signs for the money that `rows` say is with them. */
export function planHeldConfirms(
  rows: readonly ValueSourceRow[],
  word: HeldWord,
  userId: string
): Array<{ holds: Hold[]; why: string }> {
  const mine = `${HELD_BOOK}user:${userId}`;
  const holds = rows
    .filter((r) => r.account === mine && !r.silent && !word(mine, r.source, BigInt(r.amount)))
    .map((r) => ({ source: r.source, amount: r.amount }))
    .sort((a, b) => (a.source < b.source ? -1 : 1));
  const out: Array<{ holds: Hold[]; why: string }> = [];
  for (let i = 0; i < holds.length; i += ENTRIES_PER_EVENT) {
    out.push({ holds: holds.slice(i, i + ENTRIES_PER_EVENT), why: DEVICE_MATCH });
  }
  return out;
}
