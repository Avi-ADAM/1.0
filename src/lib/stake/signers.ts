/**
 * Who signs a host rikma's value decisions (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §2.1):
 *
 *   signersOf(host) = members(host) ∪ members(every rikma in stakeClosure(host))
 *
 * A union of PEOPLE, not a sum of votes: someone who is a member of both the host
 * and a partner signs once, attributed to the nearest place they are a member of
 * (the host first, then the nearest partner). There is no "vote of a rikma".
 *
 * Membership is read live, exactly like `addVote` and `computeNegoGate` read
 * `user_1s` today: someone who joins a partner rikma mid-round is a signer at
 * once, and their silence matures with the existing clock.
 */
import { sid, stakeClosure, type StakeEdge, type StakeId } from './stakeGraph';

export type Signer = {
  userId: string;
  /** null = a member of the host itself; otherwise the partner rikma they sign through. */
  via: string | null;
  /** The chain of partner rikmas from the host to `via` (empty for host members). */
  chain: string[];
};

export type SignersInput = {
  host: StakeId;
  /** Members (`user_1s`) of the host. */
  hostMembers: readonly StakeId[];
  edges: readonly StakeEdge[];
  /** Members of each rikma that may appear in the closure, by project id. */
  membersOf: Readonly<Record<string, readonly StakeId[]>>;
};

export function signersOf({ host, hostMembers, edges, membersOf }: SignersInput): Signer[] {
  const out: Signer[] = [];
  const seen = new Set<string>();
  const push = (u: StakeId, via: string | null, chain: string[]) => {
    const id = sid(u);
    if (!id || seen.has(id)) return;
    seen.add(id);
    out.push({ userId: id, via, chain });
  };

  for (const u of hostMembers) push(u, null, []);
  for (const entry of stakeClosure(edges, host)) {
    for (const u of membersOf[entry.project] ?? []) push(u, entry.project, entry.chain);
  }
  return out;
}

/** Just the ids, for the places that only count a quorum. */
export function signerIdsOf(input: SignersInput): string[] {
  return signersOf(input).map((s) => s.userId);
}

/**
 * Signers of the `rikmaStake` entry decision (§2.2): one decision, two publics.
 *
 * The new stake dilutes everyone who already signs the host's value decisions,
 * and commits a resource of the partner, so everyone who signs the partner's
 * value decisions is affected too. Host-side signers come first (they read as
 * the host's own list); partner-side people already counted are not repeated.
 */
export function stakeEntrySigners(input: {
  host: StakeId;
  partner: StakeId;
  hostMembers: readonly StakeId[];
  partnerMembers: readonly StakeId[];
  edges: readonly StakeEdge[];
  membersOf: Readonly<Record<string, readonly StakeId[]>>;
}): Signer[] {
  const { host, partner, hostMembers, partnerMembers, edges, membersOf } = input;
  const hostSide = signersOf({ host, hostMembers, edges, membersOf });
  const partnerSide = signersOf({ host: partner, hostMembers: partnerMembers, edges, membersOf });

  const p = sid(partner);
  const seen = new Set(hostSide.map((s) => s.userId));
  const out = [...hostSide];
  for (const s of partnerSide) {
    if (seen.has(s.userId)) continue;
    seen.add(s.userId);
    // Seen from the host, the partner's members sign through the partner, and
    // whoever holds a share in the partner signs through it as well.
    out.push({ userId: s.userId, via: s.via ?? p, chain: [p, ...s.chain] });
  }
  return out;
}

/**
 * The entry decision runs on the longer of the two rikmas' clocks (§2.2): it is
 * the partner members' first contact with the host, and a foreign pace should
 * not be imposed on them at the door. From then on, the host's pace.
 */
export function stakeEntryRestimeMs(hostMs: number | null | undefined, partnerMs: number | null | undefined): number {
  return Math.max(Number(hostMs) || 0, Number(partnerMs) || 0);
}

/**
 * The rikmas whose own members have not said yes to the standing version. While
 * there is one, silence approves nothing (§2.2): a new partner needs the explicit
 * yes of at least one member of the rikma it enters, and the terms it enters on
 * need one of its own. The same two sides `computeNegoGate` asks of a candidacy.
 * One person who is a member of both rikmas speaks for both.
 */
export function sidesWithoutYes(input: {
  signed: readonly StakeId[];
  host: { id: StakeId; memberIds: readonly StakeId[] };
  partner: { id: StakeId; memberIds: readonly StakeId[] };
}): string[] {
  const signed = new Set(input.signed.map(sid));
  return [input.host, input.partner].filter((r) => !r.memberIds.some((u) => signed.has(sid(u)))).map((r) => sid(r.id));
}
