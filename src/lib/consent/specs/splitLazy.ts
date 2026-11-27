// F3 batch 1 (PLAN_S2_SUPPORTED_SERVER) — what a member's client signs for a
// profit split the server applied without a signature: the restime ran out
// (timegrama), or the closing voter's client did not sign approveHaluka.
//
// The pattern is A2b P3's (projectAmend.planLazySettingsSigns): the server
// says what matured (/api/consent/splits/[projectId]), this decides what the
// chain is missing, the client signs it in order. Status only, like A2 batch 1:
// haluka.approve carries the tosplit id and no hervachDeltas.
//
// No format change: consensus.timeout and haluka.approve both exist with
// their reducers. consensus.timeout closes the tosplit's round if the chain
// tracks one and is otherwise a recorded no-op; haluka.approve moves a
// pending transfer to approved.

import type { ConsentSpec } from '$lib/server/actions/types';
import { approveHalukaConsentSpec } from './s2b';

/** consensus.timeout on a tosplit — silence is consent (PLAN_restime §3.2). */
export const splitTimeoutConsentSpec: ConsentSpec = {
  action: 'consensus.timeout',
  subjectType: 'tosplit',
  subjectIdParam: 'tosplitId',
  requireConsensus: false,
  restimeFrom: 'project',
  predicateFromParams: (params) => {
    const roundStart = typeof params.roundStart === 'number' ? params.roundStart : undefined;
    const expectedEnd = typeof params.expectedEnd === 'number' ? params.expectedEnd : undefined;
    return {
      closingRound: typeof params.closingRound === 'number' ? params.closingRound : 0,
      roundStart,
      expectedEnd,
      roundDuration: roundStart !== undefined && expectedEnd !== undefined ? expectedEnd - roundStart : undefined,
      counted: Array.isArray(params.counted) ? (params.counted as unknown[]).map(String) : [],
      attestedNow: typeof params.attestedNow === 'number' ? params.attestedNow : undefined,
      decision: 'approve'
    };
  }
};

/** One row of /api/consent/splits/[projectId] ($lib/server/consent/splitsMatured). */
export type MaturedSplitRow = {
  tosplitId: string;
  halukaIds: string[];
  maturedBy: 'vote' | 'silence';
  closingRound: number;
  roundStart: number | null;
  maturedAt: number | null;
  expectedEnd: number | null;
  counted: string[];
};

type ChainEvent = { action: string; subject: { type: string; id: string } };

export type LazySignJob = { spec: ConsentSpec; params: Record<string, unknown> };

/**
 * In signing order: a split's timeout before its approvals. Only what the
 * chain knows and has not settled:
 *   - a split with no tosplit.create on the chain is skipped whole — closing
 *     or approving what the chain never saw would fabricate state;
 *   - the timeout only for silence, only with a deadline, only once per split;
 *   - haluka.approve only for a transfer the chain created (haluka.create) and
 *     nobody approved yet.
 */
export function planLazySplitSigns(
  rows: MaturedSplitRow[],
  events: Iterable<ChainEvent>,
  projectId: string,
  now: number
): LazySignJob[] {
  const splits = new Set<string>();
  const timedOut = new Set<string>();
  const created = new Set<string>();
  const approved = new Set<string>();
  for (const e of events) {
    if (e.action === 'tosplit.create') splits.add(e.subject.id);
    else if (e.action === 'consensus.timeout' && e.subject.type === 'tosplit') timedOut.add(e.subject.id);
    else if (e.action === 'haluka.create') created.add(e.subject.id);
    else if (e.action === 'haluka.approve') approved.add(e.subject.id);
  }

  const jobs: LazySignJob[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    if (!r || typeof r.tosplitId !== 'string' || seen.has(r.tosplitId)) continue;
    seen.add(r.tosplitId);
    if (!splits.has(r.tosplitId)) continue;

    const owed = (Array.isArray(r.halukaIds) ? r.halukaIds : []).filter(
      (h) => created.has(h) && !approved.has(h)
    );

    if (r.maturedBy === 'silence' && r.expectedEnd !== null && !timedOut.has(r.tosplitId)) {
      jobs.push({
        spec: splitTimeoutConsentSpec,
        params: {
          projectId,
          tosplitId: r.tosplitId,
          closingRound: r.closingRound,
          roundStart: r.roundStart ?? undefined,
          expectedEnd: r.expectedEnd,
          counted: r.counted,
          attestedNow: now
        }
      });
    }
    for (const halukaId of owed) {
      jobs.push({ spec: approveHalukaConsentSpec, params: { projectId, tosplitId: r.tosplitId, halukaId } });
    }
  }
  return jobs;
}
