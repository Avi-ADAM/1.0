// F3 batch 2 (PLAN_S2_SUPPORTED_SERVER) — what a member's client signs for a
// finish/hours approval (Finiapruval) the server closed without a signature:
// the restime ran out (timegrama), or the closing voter's client did not sign.
//
// Same pattern as splitLazy / projectAmend.planLazySettingsSigns: the server
// lists what closed (/api/consent/approvals/[projectId]), this decides what
// the chain is missing, the client signs it in order.
//
// No format change: consensus.timeout and mission.approve exist with their
// reducers. mission.approve carries payee + finiapruvalId and NO amount (the
// A2 balances decision); an hours approval gets the timeout only, since a
// mission.approve there would close a running mission in the projection.

import type { ConsentSpec } from '$lib/server/actions/types';
import { approveMissionConsentSpec } from './s2b';
import type { LazySignJob } from './splitLazy';

/** consensus.timeout on a finiapruval — silence is consent (PLAN_restime §3.2). */
export const approvalTimeoutConsentSpec: ConsentSpec = {
  action: 'consensus.timeout',
  subjectType: 'finiapruval',
  subjectIdParam: 'finiapruvalId',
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

/** One row of /api/consent/approvals/[projectId] ($lib/server/consent/approvalsMatured). */
export type MaturedApprovalRow = {
  finiapruvalId: string;
  kind: 'finish' | 'hours';
  stageId: string | null;
  payee: string | null;
  maturedBy: 'vote' | 'silence';
  closingRound: number;
  roundStart: number | null;
  maturedAt: number | null;
  expectedEnd: number | null;
  counted: string[];
};

type ChainEvent = { action: string; subject: { type: string; id: string }; predicate?: unknown };

/**
 * In signing order: an approval's timeout before its mission.approve. Only
 * approvals the chain took part in — at least one mission.approve.vote on
 * finiapruval:<id> — are signed: one that closed before the rikma was on the
 * chain has nothing there to close, and a mission.approve for it would plant
 * a stub mission.
 */
export function planLazyApprovalSigns(
  rows: MaturedApprovalRow[],
  events: Iterable<ChainEvent>,
  projectId: string,
  now: number
): LazySignJob[] {
  const voted = new Set<string>();
  const timedOut = new Set<string>();
  const approved = new Set<string>();
  for (const e of events) {
    if (e.action === 'mission.approve.vote' && e.subject.type === 'finiapruval') voted.add(e.subject.id);
    else if (e.action === 'consensus.timeout' && e.subject.type === 'finiapruval') timedOut.add(e.subject.id);
    else if (e.action === 'mission.approve') {
      const f = (e.predicate as { finiapruvalId?: unknown } | undefined)?.finiapruvalId;
      if (f != null) approved.add(String(f));
    }
  }

  const jobs: LazySignJob[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    if (!r || typeof r.finiapruvalId !== 'string' || seen.has(r.finiapruvalId)) continue;
    seen.add(r.finiapruvalId);
    if (!voted.has(r.finiapruvalId)) continue;

    if (r.maturedBy === 'silence' && r.expectedEnd !== null && !timedOut.has(r.finiapruvalId)) {
      jobs.push({
        spec: approvalTimeoutConsentSpec,
        params: {
          projectId,
          finiapruvalId: r.finiapruvalId,
          closingRound: r.closingRound,
          roundStart: r.roundStart ?? undefined,
          expectedEnd: r.expectedEnd,
          counted: r.counted,
          attestedNow: now
        }
      });
    }
    if (r.kind === 'finish' && r.stageId && !approved.has(r.finiapruvalId)) {
      jobs.push({
        spec: approveMissionConsentSpec,
        params: { projectId, missionId: r.stageId, payee: r.payee ?? undefined, finiapruvalId: r.finiapruvalId }
      });
    }
  }
  return jobs;
}
