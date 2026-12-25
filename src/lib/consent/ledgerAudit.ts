// How much of the value ledger the chain can show an approval for — by itself, with
// no server. ledger.post says what a row is worth; the entry's `because` names the
// approvals behind it, and those carry the number they were given for: hours since V1
// (SPEC §6.8), resources and stipends since V2ב (§6.10). Here the two are put side
// by side.
//
// A measurement, not a gate: V4 of PLAN_VALUE_LEDGER turns it into one. What is not
// "signed" is not wrong. It is value from before the approvals carried numbers, or an
// approval someone gave without one.

import type { ConsentEvent } from './event';
import { voteWhat } from './event';
import { canonicalize } from '$lib/crypto/canonical';
import { HELD_BOOK, VALUE_BOOK, type LedgerEntry } from './ledger';
import type { ProjectState } from './projection';
import { heldWord } from './specs/heldConfirm';
import { parseValueTerms, type ValueTerms } from './specs/valueTerms';

export type LedgerAudit = { /** agorot */ total: bigint; /** agorot, never above total */ signed: bigint };

type Events = Iterable<ConsentEvent>;
/** What an approval was given for. Hours name no account: it is the row's own. */
type Moves = Array<{ account: string | null; amount: bigint }>;
type Vote = { yes: boolean; /** the terms' canonical bytes */ says: string | null; terms: ValueTerms | null; ts: number };

const HOURS = 'finiapruval';
const STIPEND = 'stipend-payment';
/** Which vote speaks about which subject; the timeout beside it is its silence. */
const VOTE_ON: Record<string, string> = { [HOURS]: 'mission.approve.vote', maap: 'value.vote', [STIPEND]: 'value.vote' };

function readVote(ev: ConsentEvent): Vote {
  const raw = (ev.predicate as { terms?: unknown } | undefined)?.terms;
  if (ev.subject.type === HOURS) {
    const amount = (raw as { amount?: unknown } | undefined)?.amount;
    return { yes: voteWhat(ev), says: typeof amount === 'string' && /^\d{1,18}$/.test(amount) ? amount : null, terms: null, ts: ev.ts };
  }
  const terms = parseValueTerms(raw);
  return { yes: voteWhat(ev), says: terms && canonicalize(terms), terms, ts: ev.ts };
}

/**
 * `finiapruval:91` → what it approved. Only the standing round counts, all its numbers
 * must be one number, and it passed. In the rikma's own approvals that is every member
 * signing it, or the clock running out with no objection; someone who joined after the
 * last yes was not asked. A stipend is between two: the one who received says so, or
 * says nothing after the one who paid did.
 */
function approvedMoves(state: ProjectState, events: ConsentEvent[]): Map<string, Moves> {
  const rounds = new Map<string, Map<number, Map<string, Vote>>>();
  const silent = new Set<string>();
  const joinedAt = new Map<string, number>();
  for (const ev of events) {
    const p = (ev.predicate ?? {}) as { order?: unknown; closingRound?: unknown; decision?: unknown };
    if (ev.action === 'project.join') joinedAt.set(ev.actor, Math.min(ev.ts, joinedAt.get(ev.actor) ?? Infinity));
    const { type, id } = ev.subject;
    if (!Object.hasOwn(VOTE_ON, type)) continue;
    const ref = `${type}:${id}`;
    if (type === HOURS && ev.action === 'consensus.timeout' && p.decision !== 'reject') silent.add(`${ref}|${Number(p.closingRound ?? 0)}`);
    if (type !== HOURS && ev.action === 'value.timeout') silent.add(`${ref}|${Number(p.order ?? 0)}`);
    if (ev.action !== VOTE_ON[type]) continue;
    const round = typeof p.order === 'number' ? p.order : 0;
    const byRound = rounds.get(ref) ?? new Map<number, Map<string, Vote>>();
    const votes = byRound.get(round) ?? new Map<string, Vote>();
    if (!votes.has(ev.actor) || votes.get(ev.actor)!.ts < ev.ts) votes.set(ev.actor, readVote(ev));
    byRound.set(round, votes);
    rounds.set(ref, byRound);
  }

  const out = new Map<string, Moves>();
  for (const [ref, byRound] of rounds) {
    const standing = Math.max(...byRound.keys());
    const votes = byRound.get(standing)!;
    const numbered = [...votes.values()].filter((v) => v.yes && v.says !== null);
    if (new Set(numbered.map((v) => v.says)).size !== 1) continue;
    const { says, terms } = numbered[0];
    const signedIt = (m: string) => votes.get(m)?.yes === true && votes.get(m)?.says != null;
    const ranOut = silent.has(`${ref}|${standing}`);

    let passed: boolean;
    if (ref.startsWith(`${STIPEND}:`)) {
      const basis = terms?.basis;
      if (!basis || !('from' in basis)) continue;
      const [payer, receiver] = [basis.from, basis.to].map((who) => who.slice('user:'.length));
      passed = signedIt(receiver) || (ranOut && signedIt(payer));
    } else {
      const lastYes = Math.max(...[...votes.values()].filter((v) => v.yes).map((v) => v.ts));
      const everyone =
        state.members.size > 0 && [...state.members].every((m) => signedIt(m) || (joinedAt.get(m) ?? 0) > lastYes);
      const objected = [...votes.values()].some((v) => !v.yes);
      passed = everyone || (ranOut && !objected);
    }
    if (!passed) continue;
    out.set(
      ref,
      terms ? terms.moves.map((m) => ({ account: m.account, amount: BigInt(m.amount) })) : [{ account: null, amount: BigInt(says!) }]
    );
  }
  return out;
}

/** The rikma's whole value on this device's chain, and the part of it that rests on signed approvals. */
export function auditLedger(state: ProjectState, events: Events): LedgerAudit {
  const list = [...events];
  const approved = approvedMoves(state, list);
  const evidence = new Map<string, bigint>(); // `account|source` → agorot
  const used = new Set<string>(); // each move an approval made backs one row, once
  for (const ev of list) {
    if (ev.action !== 'ledger.post' || !Array.isArray(ev.predicate?.entries)) continue;
    for (const e of ev.predicate.entries as Array<Partial<LedgerEntry> | null>) {
      if (!Array.isArray(e?.because)) continue;
      for (const ref of e.because) {
        for (const move of approved.get(ref) ?? []) {
          const mark = `${ref}|${move.account ?? ''}`;
          if ((move.account !== null && move.account !== e.account) || used.has(mark)) continue;
          used.add(mark);
          const key = `${e.account}|${e.source}`;
          evidence.set(key, (evidence.get(key) ?? 0n) + move.amount);
        }
      }
    }
  }

  let total = 0n;
  let signed = 0n;
  for (const [account, sources] of state.ledger) {
    if (!account.startsWith(VALUE_BOOK)) continue;
    let holds = 0n;
    let backs = 0n;
    for (const [source, amount] of sources) {
      holds += amount;
      const backed = evidence.get(`${account}|${source}`) ?? 0n;
      // As far as the evidence goes in the row's own direction, never past the row.
      if (amount > 0n && backed > 0n) backs += backed < amount ? backed : amount;
      if (amount < 0n && backed < 0n) backs += backed > amount ? backed : amount;
    }
    total += holds;
    // A person's signed part is never more than what they are left with: value given
    // up without a signature takes from it.
    if (backs > 0n && holds > 0n) signed += backs < holds ? backs : holds;
  }
  return { total, signed: signed < total ? signed : total };
}

export type HeldAudit = {
  /** agorot: the rikma's money that no split has passed to its owner yet */
  total: bigint;
  /** the part its holders said is with them */
  confirmed: bigint;
  /** account → the same two, `held/user:5` */
  holders: Map<string, { total: bigint; confirmed: bigint }>;
};

/** Whose hands the undivided money is in by this device's chain, and what of it they confirmed. */
export function auditHeld(state: ProjectState, events: Events): HeldAudit {
  const word = heldWord(state, events);
  const out: HeldAudit = { total: 0n, confirmed: 0n, holders: new Map() };
  for (const [account, sources] of state.ledger) {
    if (!account.startsWith(HELD_BOOK)) continue;
    const holder = { total: 0n, confirmed: 0n };
    for (const [source, amount] of sources) {
      holder.total += amount;
      if (word(account, source, amount)) holder.confirmed += amount;
    }
    out.total += holder.total;
    out.confirmed += holder.confirmed;
    out.holders.set(account, holder);
  }
  return out;
}
