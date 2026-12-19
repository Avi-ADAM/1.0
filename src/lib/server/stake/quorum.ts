/**
 * The quorum of a host rikma's consent flows (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §2.1, K5).
 *
 *   value flow    → signersOf(host) = members(host) ∪ members(every partner in the closure)
 *   internal flow → members(host)
 *   bilateral     → never reaches here (its two parties are its own signers)
 *
 * Every place that counts a quorum from `user_1s` passes its member list through
 * `quorumIds` — the one door, so a flow cannot count partner members in one place
 * and forget them in another. Which flows are `value` is `decisionScope.ts`, never
 * a call site.
 *
 * Read live, like the member list itself (§3): someone who joins a partner rikma
 * mid-round is a signer at once, and their silence matures with the existing clock.
 *
 * The common case — a rikma no other rikma holds a share in — costs one query.
 */
import type { Exec } from '$lib/server/archive/gql.js';
import { needsPartnerSigners } from '$lib/stake/decisionScope';
import { signersOf, type Signer } from '$lib/stake/signers';
import { loadProjects, loadStakeEdges, membersOfMap } from './graph';

/**
 * A permission error means this deployment's role cannot read `rikma-stake` at
 * all — and the proposal path writes the same collection with the same role, so
 * no stake can exist that this reader would miss. Anything else (a timeout, a
 * bad query) could hide a real stake: one signer too few breaks consent, so it
 * fails the vote instead of maturing it without them.
 */
function isPermissionError(e: unknown): boolean {
  const msg = String((e as any)?.message ?? e ?? '');
  return /\b(401|403)\b|forbidden|unauthori[sz]ed/i.test(msg);
}

/** Every signer of a host's value flows, with the partner rikma each one signs through. */
export async function stakeSigners(
  exec: Exec,
  projectId: string | number,
  hostMemberIds: readonly (string | number)[]
): Promise<Signer[]> {
  const host = String(projectId);
  const hostMembers = hostMemberIds.map(String);
  let edges;
  try {
    edges = await loadStakeEdges(exec, [host], 'partnersOf', { activeOnly: true });
  } catch (e) {
    if (isPermissionError(e)) {
      console.warn('[stake/quorum] rikma-stake is not readable here — counting the host members only:', String((e as any)?.message ?? e).slice(0, 200));
      return hostMembers.map((userId) => ({ userId, via: null, chain: [] }));
    }
    throw new Error(`Could not read which rikmas hold a share in rikma ${host}; nothing was approved. ${String((e as any)?.message ?? e)}`);
  }
  if (!edges.length) return hostMembers.map((userId) => ({ userId, via: null, chain: [] }));

  const partnerIds = Array.from(new Set<string>(edges.map((e) => String(e.partner))));
  const projects = await loadProjects(exec, partnerIds);
  return signersOf({ host, hostMembers, edges, membersOf: membersOfMap(projects) });
}

/**
 * The ids a flow's unanimity is counted over. `kindOrFlow` is a Decision `kind`
 * or a flow name from `FLOW_SCOPE` (`pendm`, `pmash`, `finiapruval`, …).
 */
export async function quorumIds(
  exec: Exec,
  projectId: string | number | null | undefined,
  hostMemberIds: readonly (string | number)[],
  kindOrFlow: string | null | undefined
): Promise<string[]> {
  const members = hostMemberIds.map(String);
  if (projectId == null || projectId === '' || !needsPartnerSigners(kindOrFlow)) return members;
  return (await stakeSigners(exec, projectId, members)).map((s) => s.userId);
}

/**
 * Is this person a signer of the host's value flows without being one of its
 * members? The authorization door for partner members (`projectMember` with
 * `orStakeSigner`): they vote and counter on what moves their share, and see
 * nothing else of the host.
 */
export async function isStakeSigner(
  exec: Exec,
  projectId: string | number,
  userId: string | number
): Promise<boolean> {
  const uid = String(userId);
  const signers = await stakeSigners(exec, projectId, []);
  return signers.some((s) => s.userId === uid);
}
