/**
 * When a rikma may still say a plain "no" to someone from outside it
 * (docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md N5).
 *
 * A product request from a customer, a candidate for a mission, a resource
 * offered for a need: the proposal comes from outside. While no member of the
 * rikma has backed it, refusing it vetoes nobody inside — it is the rikma
 * declining an offer it never took up, and that "no" stays.
 *
 * The moment one member backs it — a yes on any round, or a version of the
 * rikma's own put on the table (a counter) — it is no longer only the
 * outsider's. From then on it is answered like everything else: approve, talk,
 * or another version. Never a "no".
 */

import { normId, type RoundLike, type VoteLike } from './negoGate';

export interface OutsiderNoInput {
  /** Every vote on the proposal, any round. */
  vots?: VoteLike[];
  /** The rikma's members. Absent = every voter but the outsider is one. */
  memberIds?: Array<string | number> | null;
  /** Negotiation rounds: one with `proposedBy: 'project'` is the rikma's own version. */
  rounds?: RoundLike[];
  /** Whoever the proposal came from — their own yes is not a member's backing. */
  outsiderId?: string | number | null;
}

/** A member of the rikma has backed the proposal: said yes, or countered it. */
export function memberBacked({ vots = [], memberIds = null, rounds = [], outsiderId = null }: OutsiderNoInput): boolean {
  const outsider = normId(outsiderId);
  const members = memberIds ? new Set(memberIds.map((m) => normId(m)).filter(Boolean)) : null;
  const isMember = (u: unknown) => {
    const id = normId(u);
    if (!id || id === outsider) return false;
    return members ? members.has(id) : true;
  };
  if ((vots || []).some((v) => v?.what === true && isMember(v?.users_permissions_user))) return true;
  return (rounds || []).some((r) => (r?.proposedBy ?? r?.attributes?.proposedBy) === 'project');
}

/** The plain "no" is still there: nobody inside the rikma has backed the proposal. */
export function outsiderNoAllowed(input: OutsiderNoInput): boolean {
  return !memberBacked(input);
}

/** The refusal a server returns once the "no" is gone. */
export const MEMBER_BACKED_MESSAGE =
  'A member of the rikma already backed this — answer it with another version or talk it over';
