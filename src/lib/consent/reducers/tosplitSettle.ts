import type { ConsentEvent } from '../event';
import type { ProjectState } from '../projection';
import { isSplitPhase, parseSettleEntries, settleKey } from '../splitSettle';

/**
 * tosplit.settle — the money one phase of a split moved (SPEC §6.7).
 *
 * predicate: { order: 'approved' | 'received', entries: [{ member, amount }] }
 * `amount` is agorot as a base-10 integer string, signed (a giver can go down).
 *
 * Counted once per (split, phase), whoever signs: any member's device may sign
 * what the server settled, and two may do it at once. The mark is a closed
 * round under `settleKey`, so the state shape — and the state root of every log
 * without such an event — stays as it was, and a compacted replica keeps it.
 * The first in topological order counts; later ones change nothing.
 *
 * All or nothing: one malformed entry and the event moves no money.
 */
export function tosplitSettle(state: ProjectState, ev: ConsentEvent): ProjectState {
  const phase = ev.predicate?.order;
  if (ev.subject.type !== 'tosplit' || !isSplitPhase(phase)) return state;
  if (state.members.size > 0 && !state.members.has(ev.actor)) return state;
  const key = settleKey(ev.subject.id, phase);
  if (state.rounds.has(key)) return state;
  const entries = parseSettleEntries(ev.predicate?.entries);
  if (!entries) return state;

  const balances = new Map(state.balances);
  for (const [member, amount] of entries) balances.set(member, (balances.get(member) ?? 0n) + amount);
  const rounds = new Map(state.rounds);
  rounds.set(key, { current: 0, start: ev.ts, closed: { round: 0, reachedAt: ev.ts, decision: 'approve' } });
  return { ...state, balances, rounds };
}
