// How much of the value ledger the chain can show an approval for — by itself, with
// no server. ledger.post says what a row is worth; the entry's `because` names the
// approvals behind it, and since V1 those carry the number they were given for
// (SPEC §6.8). Here the two are put side by side.
//
// A measurement, not a gate: V4 of PLAN_VALUE_LEDGER turns it into one. What is not
// "signed" is not wrong. It is value from before V1, from a resource or a stipend
// (whose approvals carry no number yet), or an approval someone gave without one.

import type { ConsentEvent } from './event';
import { voteWhat } from './event';
import { VALUE_BOOK, type LedgerEntry } from './ledger';
import type { ProjectState } from './projection';

export type LedgerAudit = { /** agorot */ total: bigint; /** agorot, never above total */ signed: bigint };

type Events = Iterable<ConsentEvent>;
type Vote = { yes: boolean; amount: string | null; ts: number };

const APPROVAL = 'finiapruval';

/**
 * `finiapruval:91` → the agorot it approved. Only the standing round counts, all its
 * numbers must be one number, and it passed: every member signed that number, or the
 * rikma's clock ran out on it. Someone who joined after the last yes was not asked.
 */
function approvedAmounts(state: ProjectState, events: ConsentEvent[]): Map<string, bigint> {
  const rounds = new Map<string, Map<number, Map<string, Vote>>>();
  const silent = new Set<string>();
  const joinedAt = new Map<string, number>();
  for (const ev of events) {
    const p = (ev.predicate ?? {}) as { order?: unknown; closingRound?: unknown; decision?: unknown; terms?: { amount?: unknown } };
    if (ev.action === 'project.join') joinedAt.set(ev.actor, Math.min(ev.ts, joinedAt.get(ev.actor) ?? Infinity));
    if (ev.subject.type !== APPROVAL) continue;
    if (ev.action === 'consensus.timeout' && p.decision !== 'reject') silent.add(`${ev.subject.id}|${Number(p.closingRound ?? 0)}`);
    if (ev.action !== 'mission.approve.vote') continue;
    const round = typeof p.order === 'number' ? p.order : 0;
    const byRound = rounds.get(ev.subject.id) ?? new Map<number, Map<string, Vote>>();
    const votes = byRound.get(round) ?? new Map<string, Vote>();
    const amount = typeof p.terms?.amount === 'string' && /^\d{1,18}$/.test(p.terms.amount) ? p.terms.amount : null;
    if (!votes.has(ev.actor) || votes.get(ev.actor)!.ts < ev.ts) votes.set(ev.actor, { yes: voteWhat(ev), amount, ts: ev.ts });
    byRound.set(round, votes);
    rounds.set(ev.subject.id, byRound);
  }

  const out = new Map<string, bigint>();
  for (const [id, byRound] of rounds) {
    const standing = Math.max(...byRound.keys());
    const votes = byRound.get(standing)!;
    const amounts = new Set([...votes.values()].flatMap((v) => (v.yes && v.amount !== null ? [v.amount] : [])));
    if (amounts.size !== 1) continue;
    const lastYes = Math.max(...[...votes.values()].filter((v) => v.yes).map((v) => v.ts));
    const signedIt = (m: string) => votes.get(m)?.yes === true && votes.get(m)?.amount !== null;
    const everyone =
      state.members.size > 0 && [...state.members].every((m) => signedIt(m) || (joinedAt.get(m) ?? 0) > lastYes);
    if (everyone || silent.has(`${id}|${standing}`)) out.set(`${APPROVAL}:${id}`, BigInt([...amounts][0]));
  }
  return out;
}

/** The rikma's whole value on this device's chain, and the part of it that rests on signed approvals. */
export function auditLedger(state: ProjectState, events: Events): LedgerAudit {
  const list = [...events];
  const approved = approvedAmounts(state, list);
  const evidence = new Map<string, bigint>(); // `account|source` → agorot
  const used = new Set<string>(); // an approval backs one row, once
  for (const ev of list) {
    if (ev.action !== 'ledger.post' || !Array.isArray(ev.predicate?.entries)) continue;
    for (const e of ev.predicate.entries as Array<Partial<LedgerEntry> | null>) {
      if (!Array.isArray(e?.because)) continue;
      for (const ref of e.because) {
        const amount = approved.get(ref);
        if (amount === undefined || used.has(ref)) continue;
        used.add(ref);
        const key = `${e.account}|${e.source}`;
        evidence.set(key, (evidence.get(key) ?? 0n) + amount);
      }
    }
  }

  let total = 0n;
  let signed = 0n;
  for (const [account, sources] of state.ledger) {
    if (!account.startsWith(VALUE_BOOK)) continue;
    for (const [source, amount] of sources) {
      total += amount;
      const backed = evidence.get(`${account}|${source}`) ?? 0n;
      if (amount > 0n) signed += backed < amount ? backed : amount;
    }
  }
  return { total, signed: signed < total ? signed : total };
}
