import type { ConsentEvent } from '../event';
import type { ProjectState } from '../projection';
import { applyLedgerEntries, parseLedgerEntries } from '../ledger';

/**
 * ledger.post — entries of the value ledger (SPEC §6.9).
 *
 * predicate: { order, entries: [{ account, source, from, to, basis?, because? }] }
 *
 * A malformed list moves nothing; in a well-formed one, each entry that continues
 * its source's number counts and the others are skipped (../ledger). `basis` and
 * `because` are for whoever checks the entry and are not read here: pricing hours
 * is not part of the frozen fold.
 *
 * Like tosplit.settle, any member may sign what the server settled. Proof that the
 * rikma approved it is V4 of PLAN_VALUE_LEDGER; ../ledgerAudit measures it today.
 */
export function ledgerPost(state: ProjectState, ev: ConsentEvent): ProjectState {
  if (ev.subject.type !== 'project') return state;
  if (state.members.size > 0 && !state.members.has(ev.actor)) return state;
  const entries = parseLedgerEntries(ev.predicate?.entries);
  if (!entries) return state;
  const { ledger, accepted } = applyLedgerEntries(state.ledger, entries);
  return accepted.length ? { ...state, ledger } : state;
}
