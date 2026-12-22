// T6 — client flow for the genesis migration: export → propose → verify →
// vote (HANDOFF_DISTRIBUTED_DB T6). Browser-side glue over the pure layer in
// $lib/consent/genesis.ts; the replica does the signing and shipping.

import type { SpaceReplica } from './spaceStore.svelte';
import type { ProjectState } from '$lib/consent/projection';
import {
  GENESIS_UP_TO,
  buildGenesisState,
  buildGenesisPredicate,
  verifyGenesisPredicate,
  diffGenesisAgainstExport,
  type GenesisMemberRow
} from '$lib/consent/genesis';
import { isMarkMatured, markApprovals, markObjected, type SnapshotPredicate } from './compaction';

export type GenesisExport =
  | {
      ok: true;
      members: GenesisMemberRow[];
      projectName?: string | null;
      /** the rikma's restime, in ms */
      restimeMs?: number | null;
      reason?: undefined;
    }
  | { ok: false; reason: string; members?: undefined; restimeMs?: undefined };

export async function fetchGenesisExport(projectId: string): Promise<GenesisExport> {
  try {
    const res = await fetch(`/api/consent/genesis/${projectId}`, { credentials: 'include' });
    if (!res.ok) return { ok: false, reason: `http_${res.status}` };
    const body = await res.json();
    return { ok: true, members: body.members ?? [], projectName: body.projectName, restimeMs: body.restimeMs ?? null };
  } catch (e) {
    return { ok: false, reason: 'network_' + (e as Error).message };
  }
}

/**
 * Propose the genesis: fetch the export, sign a parentless snapshot.commit
 * carrying it, and cast the proposer's own snapshot.vote (proposing IS
 * agreeing — the commit alone doesn't enter the stage tally). `why` marks a
 * vote the device cast by itself ($lib/client/founding).
 */
export async function proposeGenesis(
  replica: SpaceReplica,
  userId: string,
  projectId: string,
  why?: string
): Promise<{ ok: boolean; eventId?: string; reason?: string }> {
  const exp = await fetchGenesisExport(projectId);
  if (!exp.ok) return { ok: false, reason: 'export:' + exp.reason };
  if (exp.members.length === 0) return { ok: false, reason: 'export_has_no_members' };

  const state = buildGenesisState(projectId, exp.members);
  const predicate = await buildGenesisPredicate(state);

  const res = await replica.publish(userId, {
    action: 'snapshot.commit',
    subject: { type: 'project', id: projectId },
    predicate: predicate as unknown as Record<string, unknown>,
    parents: [] // a genesis is a DAG root by definition
  });
  if (!res.ok) return { ok: false, eventId: res.event.id, reason: res.reason };

  const vote = await voteGenesis(replica, userId, res.event.id, true, why);
  return { ok: vote.ok, eventId: res.event.id, reason: vote.reason };
}

/**
 * Verify-then-vote. The integrity check (inline state ↔ signed root) is a
 * hard gate; the fresh-export diff is returned to the caller as advisory —
 * balances may have legitimately moved since the proposal was signed, and
 * whether that's acceptable is the member's call, not the machine's.
 */
export async function voteGenesis(
  replica: SpaceReplica,
  userId: string,
  genesisEventId: string,
  what: boolean,
  why?: string
): Promise<{ ok: boolean; reason?: string; diffs?: string[] }> {
  const ev = replica.state.eventsById.get(genesisEventId);
  if (!ev) return { ok: false, reason: 'genesis_event_not_found' };

  const check = await verifyGenesisPredicate(ev.predicate as unknown as SnapshotPredicate);
  if (!check.ok) return { ok: false, reason: 'verify:' + check.reason };

  let diffs: string[] = [];
  const fresh = await fetchGenesisExport(check.state.projectId ?? '');
  if (fresh.ok) diffs = diffGenesisAgainstExport(check.state, fresh.members);

  const res = await replica.publish(userId, {
    action: 'snapshot.vote',
    subject: { type: 'snapshot', id: genesisEventId },
    predicate: { what, order: 0, ...(why ? { why } : {}) }
  });
  return { ok: res.ok, reason: res.reason, diffs };
}

export type GenesisStatus = {
  eventId: string;
  proposedBy: string;
  matured: boolean;
  /** members whose snapshot.vote is a standing YES */
  approvals: string[];
  membersTotal: number;
};

/**
 * The genesis visible in a projection, if any (null = not proposed yet).
 *
 * Two genesis proposals can exist when members proposed before seeing each
 * other's (seen in the A4 pilot: one on production, one on a dev server).
 * `snapshots` is in topo order (ts, then id), and the reducer imports only the
 * first one's state — that stays as it is, it is part of the state root. What
 * this picks is which one the panel asks people to sign: a matured genesis
 * wins over an earlier unsigned one, so a late-arriving rival never sends a
 * rikma that already agreed back to "1/2". With none matured, the first.
 *
 * Two proposals with the SAME content (same export ⇒ same root) are one mark
 * in the projection; the reducer keeps the other's id in `sameAs`, and the
 * approvals and maturity here count votes on every copy (`markApprovals`).
 *
 * Silence is consent: with `restimeMs`, an opening state that stood that long
 * with nobody objecting is agreed too. Nobody signs a consensus.timeout for it,
 * and without this rule one member who never comes back would leave the rikma
 * unfounded forever. It is each device's own reading of the clock and never
 * enters the state root (marks do not).
 */
export function genesisStatus(
  projection: ProjectState,
  clock: { restimeMs?: number | null; now?: number } = {}
): GenesisStatus | null {
  const marks = projection.snapshots.filter((s) => s.upTo === GENESIS_UP_TO);
  if (marks.length === 0) return null;
  const now = clock.now ?? Date.now();
  const agreed = (m: (typeof marks)[number]) =>
    isMarkMatured(projection, m) ||
    (!!clock.restimeMs && now - m.ts >= clock.restimeMs && !markObjected(projection, m));
  const mark = marks.find(agreed) ?? marks[0];
  return {
    eventId: mark.eventId,
    proposedBy: mark.by,
    matured: agreed(mark),
    approvals: markApprovals(projection, mark),
    membersTotal: projection.members.size
  };
}
