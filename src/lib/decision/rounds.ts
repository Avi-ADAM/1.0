/**
 * Rounds on a rikma Decision — pure (docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md N1).
 *
 * A Decision is a sequence of versions. Every vote belongs to a round
 * (`vots.order`), and only the *standing* round — the latest — can mature:
 * every member signed it, or the rikma's restime ran out with a yes on it and
 * no objection. A counter-proposal opens the next round with its author's yes,
 * so everyone's earlier yes was to the old version and does not carry over.
 *
 * The voting card, voteOnDecision and the TIMEGRAMA all read the round through
 * this module, so the count you see is the count that matures.
 *
 * Order numbers. Plain decisions were always voted at order 0. An order of 1
 * is a legacy marker ("the voter changed this vote", see processDecisions'
 * `changed`), never a round — so a counter-proposal starts at round 2, and a
 * decision with no round ≥ 2 is still on its first version (orders 0 and
 * null; the legacy 1s are left out exactly as they always were).
 */

export type RoundVote = {
  what?: boolean | null;
  order?: number | null;
  ide?: number | string | null;
  users_permissions_user?: unknown;
  why?: string | null;
  zman?: string | null;
};

/** The first round a counter-proposal opens. */
export const FIRST_COUNTER_ROUND = 2;
const LEGACY_CHANGED = 1;

const orderOf = (v: RoundVote): number => {
  const n = Number(v?.order ?? 0);
  return Number.isFinite(n) ? n : 0;
};

/** The voter's id, from the relation in any of its shapes, else `ide`. */
export function voterOf(v: RoundVote): string {
  const u: any = v?.users_permissions_user;
  const id = u?.data?.id ?? u?.id ?? (typeof u === 'string' || typeof u === 'number' ? u : null) ?? v?.ide;
  return id == null ? '' : String(id);
}

/** The round on the table: the highest counter round, or 0 for the first version. */
export function standingOrder(vots: RoundVote[] | null | undefined): number {
  let max = 0;
  for (const v of vots ?? []) max = Math.max(max, orderOf(v));
  return max >= FIRST_COUNTER_ROUND ? max : 0;
}

/** The round a counter-proposal opens now. */
export function nextOrder(vots: RoundVote[] | null | undefined): number {
  const s = standingOrder(vots);
  return s >= FIRST_COUNTER_ROUND ? s + 1 : FIRST_COUNTER_ROUND;
}

/** Does this vote belong to the given round? */
export function inRound(v: RoundVote, order: number): boolean {
  const o = orderOf(v);
  return order === 0 ? o !== LEGACY_CHANGED && o < FIRST_COUNTER_ROUND : o === order;
}

/** The votes of the standing round, one per voter (the latest wins). */
export function standingVotes<T extends RoundVote>(vots: T[] | null | undefined): T[] {
  const order = standingOrder(vots);
  const byVoter = new Map<string, T>();
  for (const v of vots ?? []) {
    if (!inRound(v, order)) continue;
    const who = voterOf(v);
    if (who) byVoter.set(who, v);
  }
  return [...byVoter.values()];
}

/** Every member has a yes on the standing round. */
export function standingConsensus(vots: RoundVote[] | null | undefined, memberIds: string[]): boolean {
  if (memberIds.length === 0) return false;
  const yes = new Set(standingVotes(vots).filter((v) => v.what === true).map(voterOf));
  return memberIds.every((id) => yes.has(String(id)));
}

export type Verdict =
  /** a yes and no objection on the standing round — silence completes it */
  | 'apply'
  /** an objection on the standing round — it waits for a counter-proposal */
  | 'objected'
  /** nobody backed the standing round — there is nothing to mature */
  | 'unbacked';

/** What the rikma's silence does to the standing round when restime runs out. */
export function standingVerdict(vots: RoundVote[] | null | undefined): Verdict {
  const standing = standingVotes(vots);
  if (standing.some((v) => v.what === false)) return 'objected';
  if (standing.some((v) => v.what === true)) return 'apply';
  return 'unbacked';
}

/** Has this user answered the standing round? Their answer, or null. */
export function myStandingVote(vots: RoundVote[] | null | undefined, userId: string): boolean | null {
  const mine = standingVotes(vots).find((v) => voterOf(v) === String(userId));
  return mine ? mine.what !== false : null;
}

/**
 * `vots` with this user's answer on the standing round replaced. Votes of
 * earlier rounds stay — they are the record of who stood behind which version.
 */
export function withStandingVote<T extends RoundVote>(
  vots: T[] | null | undefined,
  userId: string,
  vote: T
): T[] {
  const order = standingOrder(vots);
  const kept = (vots ?? []).filter((v) => !(inRound(v, order) && voterOf(v) === String(userId)));
  return [...kept, { ...vote, order }];
}
