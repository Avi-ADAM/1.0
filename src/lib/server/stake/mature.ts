/**
 * The silence clock of a `rikmaStake` decision ran out (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §2.2).
 *
 * Silence completes what at least one member of each rikma said yes to, and
 * nothing else. The proposer is a member of the entering rikma, so their yes
 * alone never makes it a partner: the host has to have said yes too. Without
 * that the proposal stays open and those it waits for are told; a yes that comes
 * later starts a fresh clock for the rest (`signRikmaStake`).
 *
 * Throws when something could not be read or written: the clock stays open and
 * the next run retries.
 */
import type { Exec } from '$lib/server/archive/gql.js';
import { sidesWithoutYes } from '$lib/stake/signers';
import { applyStandingStake, type AppliedStake } from './apply';
import { fetchStakeDecision, stakeParties, standingOf, type StakeParties } from './decision';

export type StakeMaturation =
  | { outcome: 'gone' }
  | { outcome: 'awaits'; hostId: string; decisionName: string; sides: Array<{ name: string; memberIds: string[] }> }
  | { outcome: 'applied'; hostId: string; decisionName: string; signerIds: string[]; applied: AppliedStake };

/** The rikmas a version still waits for, by name and members. Empty: silence may complete it. */
export function sidesAwaited(parties: Pick<StakeParties, 'host' | 'partner'>, signed: readonly string[]) {
  const waiting = sidesWithoutYes({ signed, host: parties.host, partner: parties.partner });
  return [parties.host, parties.partner]
    .filter((r) => waiting.includes(String(r.id)))
    .map((r) => ({ name: r.projectName, memberIds: r.memberIds.map(String) }));
}

export async function matureStake(exec: Exec, decisionId: string): Promise<StakeMaturation> {
  const decision = await fetchStakeDecision(exec, decisionId);
  if (!decision || decision.archived) return { outcome: 'gone' };
  const parties = await stakeParties(exec, decision.hostId, decision.partnerId);
  const about = { hostId: decision.hostId, decisionName: decision.decisionName };
  const sides = sidesAwaited(parties, standingOf(decision).signed);
  if (sides.length) return { outcome: 'awaits', ...about, sides };
  const applied = await applyStandingStake(exec, decision);
  return { outcome: 'applied', ...about, signerIds: parties.signers.map((s) => s.userId), applied };
}
