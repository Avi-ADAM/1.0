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
import { approveMissionConsentSpec, finiapruvalVoteConsentSpec } from './s2b';
import { workTerms, type RecordedWork } from './workTerms';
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

type ChainEvent = { action: string; subject: { type: string; id: string }; predicate?: unknown; ts?: number };

/**
 * In signing order: an approval's timeout before its mission.approve. Only
 * approvals that belong to the chain are signed: someone voted on it there, or
 * it was opened after the rikma's opening state (genesis). The second half is
 * the pure silence case: a report from the browser signs its own yes (s2b,
 * reporterYes), but one from Telegram or MCP does not, so when nobody else
 * answers there may be no vote to find. One that closed before the
 * rikma was on the chain has nothing there to close.
 *
 * mission.approve also needs the mission's completion (or a vote) on the
 * chain: without either it would plant a stub mission.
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
  const completed = new Set<string>();
  let genesisAt = Infinity;
  for (const e of events) {
    if (e.action === 'mission.approve.vote' && e.subject.type === 'finiapruval') voted.add(e.subject.id);
    else if (e.action === 'consensus.timeout' && e.subject.type === 'finiapruval') timedOut.add(e.subject.id);
    else if (e.action === 'mission.complete') completed.add(e.subject.id);
    else if (e.action === 'snapshot.commit') {
      // The first genesis is the one the projection imports.
      const upTo = (e.predicate as { upTo?: unknown } | undefined)?.upTo;
      if (upTo === 'genesis' && typeof e.ts === 'number') genesisAt = Math.min(genesisAt, e.ts);
    } else if (e.action === 'mission.approve') {
      const f = (e.predicate as { finiapruvalId?: unknown } | undefined)?.finiapruvalId;
      if (f != null) approved.add(String(f));
    }
  }

  const jobs: LazySignJob[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    if (!r || typeof r.finiapruvalId !== 'string' || seen.has(r.finiapruvalId)) continue;
    seen.add(r.finiapruvalId);
    const hasVote = voted.has(r.finiapruvalId);
    if (!hasVote && !(r.roundStart !== null && r.roundStart > genesisAt)) continue;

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
    if (r.kind === 'finish' && r.stageId && (hasVote || completed.has(r.stageId)) && !approved.has(r.finiapruvalId)) {
      jobs.push({
        spec: approveMissionConsentSpec,
        params: { projectId, missionId: r.stageId, payee: r.payee ?? undefined, finiapruvalId: r.finiapruvalId }
      });
    }
  }
  return jobs;
}

/** One row of /api/consent/approvals/[projectId]?reported=1. */
export type ReportedHoursRow = { finiapruvalId: string; reporter: string; recorded: RecordedWork };

/** The mark of a signature a device gave after checking the server, not on a press ($lib/client/founding). */
const DEVICE_MATCH = 'device-match';

/**
 * A member who reports hours from Telegram or through an agent said yes to them
 * there, and nothing signed it. Their own device signs it at its next sync, with
 * the numbers of their own report, and says that it was the device that signed.
 *
 * Only reports the chain has no yes for from this member, on any round.
 */
export function planReportedHoursSigns(
  rows: ReportedHoursRow[],
  events: Iterable<ChainEvent & { actor?: string }>,
  projectId: string
): LazySignJob[] {
  const signed = new Set<string>();
  for (const e of events) {
    if (e.action === 'mission.approve.vote' && e.subject.type === 'finiapruval') signed.add(`${e.actor}|${e.subject.id}`);
  }
  return rows
    .filter((r) => typeof r?.finiapruvalId === 'string' && !signed.has(`${r.reporter}|${r.finiapruvalId}`))
    .map((r) => ({
      spec: finiapruvalVoteConsentSpec,
      params: {
        projectId,
        finiapruvalId: r.finiapruvalId,
        vote: true,
        round: 0,
        why: DEVICE_MATCH,
        terms: workTerms(r.recorded?.hours, r.recorded?.perhour) ?? undefined
      }
    }));
}
