/**
 * Every rikma's chain gets its first link by itself.
 *
 * The opening state (T6: members and balances, imported once from the server)
 * used to wait for someone to press a button on the splits page, so only the
 * rikmas someone thought of ever had one. Now the first member's device that
 * syncs an unfounded rikma signs it, and each other member's device checks it
 * against the server and signs too.
 *
 * What the device signs here is a check it really made, not an opinion of its
 * owner: "the chain says what the server says". So it signs only on an exact
 * match, and the vote says who cast it (`why: 'device-match'`) — a person's own
 * press on the panel carries no such mark. When the two differ it signs
 * nothing: the panel shows the member the difference and lets them decide, and
 * the rikma's restime closes it by silence (genesisStatus).
 */

import type { SpaceReplica } from '$lib/space/spaceStore.svelte';
import { fetchGenesisExport, genesisStatus, proposeGenesis, voteGenesis } from '$lib/space/genesis';
import { diffGenesisAgainstExport } from '$lib/consent/genesis';
import { ensureIdentity } from '$lib/crypto/identity';
import { ensurePubkeyRegistered } from '$lib/consent/publish';

/** Marks a founding vote the device cast after checking, not the member's own press. */
export const DEVICE_MATCH = 'device-match';

export type FoundingOutcome =
  | 'proposed'
  | 'agreed'
  | 'done' // founded already, or this member already signed
  | 'differs' // the chain and the server disagree — for a person to look at
  | 'not-now'; // not synced, encrypted, not counted in the chain yet, or a request failed

const inFlight = new Map<string, Promise<FoundingOutcome>>();

/** Propose or co-sign the rikma's opening state, if either is still missing. Never throws. */
export function foundRikma(replica: SpaceReplica, projectId: string, userId: string): Promise<FoundingOutcome> {
  const running = inFlight.get(projectId);
  if (running) return running;
  // Two tabs of one member would each propose; the content folds into one mark,
  // but one proposal is cleaner. No Web Locks ⇒ just go.
  const go = () => found(replica, projectId, userId).catch((): FoundingOutcome => 'not-now');
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  const p = (async (): Promise<FoundingOutcome> => {
    if (!locks) return go();
    return await locks.request(`rikma-founding:${projectId}`, { ifAvailable: true }, async (lock) =>
      lock ? await go() : 'not-now'
    );
  })();
  inFlight.set(projectId, p);
  void p.finally(() => inFlight.delete(projectId));
  return p;
}

async function found(replica: SpaceReplica, projectId: string, userId: string): Promise<FoundingOutcome> {
  // A half-pulled log would look unfounded; an encrypted space takes no plain events.
  if (replica.state.status !== 'synced' || replica.state.epoch >= 0) return 'not-now';

  const projection = replica.projectFor(projectId);
  const genesis = genesisStatus(projection);
  if (genesis && (genesis.matured || genesis.approvals.includes(userId))) return 'done';

  // The relay checks signatures against the key registry, so the key goes first.
  await ensurePubkeyRegistered(await ensureIdentity(userId));

  if (!genesis) {
    const res = await proposeGenesis(replica, userId, projectId, DEVICE_MATCH);
    return res.ok ? 'proposed' : 'not-now';
  }

  if (!projection.members.has(userId)) return 'not-now'; // joined later: signs project.join instead
  const fresh = await fetchGenesisExport(projectId);
  if (!fresh.ok) return 'not-now';
  // The chain as it stands, not the opening state alone: a split since then
  // moved both sides. Whoever joined since is not in the chain yet, and that is
  // no reason to doubt it.
  const known = fresh.members.filter((m) => projection.members.has(String(m.id)));
  if (diffGenesisAgainstExport(projection, known).length > 0) return 'differs';
  const vote = await voteGenesis(replica, userId, genesis.eventId, true, DEVICE_MATCH);
  return vote.ok ? 'agreed' : 'not-now';
}
