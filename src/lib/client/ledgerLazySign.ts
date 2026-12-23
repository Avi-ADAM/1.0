// Keeps the rikma's value ledger on the chain where the server's rows stand
// ($lib/consent/specs/ledgerLazy). Whichever member's device syncs first signs what
// is missing; the others find nothing left. Never throws: a gap that was not closed
// now is closed at the next sync.

import type { SpaceReplica } from '$lib/space/spaceStore.svelte';
import { parseLedgerEntries } from '$lib/consent/ledger';
import {
  ENTRIES_PER_EVENT,
  ledgerPostConsentSpec,
  planLedgerEntries,
  stillStanding,
  type ValueSourceRow
} from '$lib/consent/specs/ledgerLazy';
import { shadowSignFromCookie } from './shadowSign';

export type LedgerRound = {
  rows: ValueSourceRow[];
  /** events signed now; 0 = the chain already stands where the server does, or signing it again would change nothing */
  signed: number;
};

const running = new Map<string, Promise<LedgerRound | null>>();
const queued = new Map<string, Promise<LedgerRound | null>>();
/** The last gap each rikma was signed for. The same gap again is a difference to report, not to sign in a loop. */
const lastGap = new Map<string, string>();

type Replica = Pick<SpaceReplica, 'state' | 'projectFor'>;

/**
 * One round at a time per rikma. Signing grows the log, and a grown log asks again
 * before this round has ended: that caller gets a round of its own right after it,
 * shared by whoever else asked meanwhile, because it is the one with nothing left to
 * sign and so the one that can be compared.
 *
 * null when there was nothing to go by: not a member on the chain, encrypted, or the
 * server did not answer.
 */
export function bringLedger(
  projectId: string,
  userId: string | null,
  replica: Replica,
  fetchFn: typeof fetch = fetch
): Promise<LedgerRound | null> {
  const start = () => {
    const p = round(projectId, userId, replica, fetchFn).finally(() => running.delete(projectId));
    running.set(projectId, p);
    return p;
  };
  const now = running.get(projectId);
  if (!now) return start();
  let after = queued.get(projectId);
  if (!after) {
    after = now.then(() => {
      queued.delete(projectId);
      // Someone may have started one in between; it began after ours ended, so it will do.
      return running.get(projectId) ?? start();
    });
    queued.set(projectId, after);
  }
  return after;
}

async function round(
  projectId: string,
  userId: string | null,
  replica: Replica,
  fetchFn: typeof fetch
): Promise<LedgerRound | null> {
  if (!userId || replica.state.epoch >= 0) return null;
  // As the chain stands before the question is asked (planLedgerEntries).
  const before = replica.projectFor(projectId);
  if (!before?.members.has(userId)) return null; // not founded yet, or a join still to be signed
  try {
    const res = await fetchFn(`/api/consent/value/${projectId}`, { credentials: 'include' });
    if (!res.ok) return null;
    const rows = ((await res.json()) as { sources?: ValueSourceRow[] }).sources;
    if (!Array.isArray(rows)) return null;

    const gap = planLedgerEntries(rows, before.ledger, replica.state.eventsById.values());
    const key = JSON.stringify(gap);
    if (gap.length === 0 || lastGap.get(projectId) === key) return { rows, signed: 0 };
    const entries = stillStanding(gap, replica.projectFor(projectId)?.ledger ?? before.ledger);
    // What the fold would throw away is not worth a signature.
    if (entries.length > 0 && !parseLedgerEntries(entries)) return null;

    let signed = 0;
    const at = Date.now();
    for (let i = 0; i < entries.length; i += ENTRIES_PER_EVENT) {
      const result = await shadowSignFromCookie(ledgerPostConsentSpec, {
        projectId,
        at: at + signed,
        entries: entries.slice(i, i + ENTRIES_PER_EVENT)
      });
      if (!result.ok) return null;
      signed++;
    }
    lastGap.set(projectId, key);
    // Someone else closed it while the server answered: nothing to compare against yet.
    return signed > 0 ? { rows, signed } : null;
  } catch {
    return null;
  }
}

/** Tests only. */
export function _resetLedgerSigner(): void {
  running.clear();
  queued.clear();
  lastGap.clear();
}
