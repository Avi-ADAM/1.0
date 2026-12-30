// Shared consent-event mappings for the S2b category-A expansion
// (HANDOFF_DISTRIBUTED_DB T4, step 6 — "sign in parallel, not instead").
//
// Same contract as specs/addVote.ts and specs/createSale.ts: one module is
// the single source of truth for each action's predicate shape, imported by
// both the server ActionConfig and the client shadow-sign path.
//
// Unlike addVote (whose call sites sign manually), these actions are signed
// centrally from executeAction via shadowSignRegistry — the subject ids are
// created server-side, so each entry also declares how to combine the action
// params with the action RESULT into sign-params. Returning [] means
// "shadow-skip this invocation" (missing id, malformed result…).

import type { ConsentSpec } from '$lib/server/actions/types';
import { addVoteConsentSpec } from './addVote';
import { encodeCounter } from '$lib/finiapruval/rounds';
import { agreedTerms, finishTerms, type RecordedWork, type ShownWork, type WorkTerms } from './workTerms';
import {
  agreedValue,
  resourceTerms,
  stipendTerms,
  valueVoteConsentSpec,
  type ResourceFigures,
  type StipendFigures,
  type ValueSubject
} from './valueTerms';
import {
  isAmendPath,
  projectAmendConsentSpec,
  settingsDecisionCreateConsentSpec,
  type Amend
} from './projectAmend';

export type ShadowSignJob = { spec: ConsentSpec; params: Record<string, unknown> };

/** What the member's screen showed when they pressed: hours, a resource or a stipend. */
export type Shown = ShownWork & ResourceFigures & StipendFigures;

export type ShadowJobDeriver = (
  params: Record<string, unknown>,
  resultData: Record<string, unknown>,
  /** signed only when the server recorded the same (./workTerms, ./valueTerms) */
  shown?: Shown
) => ShadowSignJob[];

// ---------------------------------------------------------------- mission

export const createMissionConsentSpec: ConsentSpec = {
  action: 'mission.create',
  subjectType: 'mission',
  subjectIdParam: 'missionId',
  requireConsensus: false, // the consensus rides pendm.vote / ask.vote
  restimeFrom: 'project',
  predicateFromParams: (params) => ({
    name: params.missionName != null ? String(params.missionName) : undefined,
    hours: typeof params.nhours === 'number' && params.nhours > 0 ? params.nhours : undefined,
    perhour: typeof params.valph === 'number' && params.valph > 0 ? params.valph : undefined,
    // What of `perhour` is not for the risk; absent = no premium in the proposal.
    baseRate: typeof params.baseRate === 'number' ? params.baseRate : undefined,
    // The currency `perhour` was typed in (PLAN_MULTI_CURRENCY); absent = the rikma's.
    currency: params.entryCurrency != null ? String(params.entryCurrency) : undefined,
    assignee: params.assignedUserId != null ? String(params.assignedUserId) : undefined,
    branch: params.branch,
    stageIds: params.stageIds
  })
};

export const completeMissionConsentSpec: ConsentSpec = {
  action: 'mission.complete',
  subjectType: 'mission',
  // The mesimabetahalich id — the reducer resolves stage ids to the mission
  // via MissionView.stageIds, or plants a legacy stub.
  subjectIdParam: 'missionId',
  requireConsensus: false, // sovereign self-report; approval is the consensus
  restimeFrom: 'project',
  predicateFromParams: (params) => ({
    hoursDone: params.hoursdon !== undefined ? Number(params.hoursdon) : undefined,
    // Deletable free text (HANDOFF T4 deletion policy) — payload.redact target.
    why: params.why != null ? String(params.why) : undefined
  })
};

// ---------------------------------------------------------------- haluka

export const createHalukaConsentSpec: ConsentSpec = {
  action: 'haluka.create',
  subjectType: 'haluka',
  subjectIdParam: 'halukaId',
  requireConsensus: false,
  restimeFrom: 'project',
  // createHaluka nests everything under `data` (raw GraphQL shape) — the
  // default params.projectId derivation would miss it.
  projectIdFromParams: (params) => {
    const data = (params.data ?? {}) as Record<string, unknown>;
    return data.project != null ? String(data.project) : null;
  },
  predicateFromParams: (params) => {
    const data = (params.data ?? {}) as Record<string, unknown>;
    return {
      from: data.usersend != null ? String(data.usersend) : undefined,
      to: data.userrecive != null ? String(data.userrecive) : undefined,
      tosplitId: data.tosplit != null ? String(data.tosplit) : undefined,
      amount: typeof data.amount === 'number' ? data.amount : undefined,
      code: data.matbea != null ? String(data.matbea) : undefined
    };
  }
};

// ---------------------------------------------------------------- tosplit
// A2 (PLAN_DISTRIBUTED_EXECUTION): the split lifecycle around the votes
// addVote already signs — the proposal those votes land on, its approval,
// and each transfer's receipt. STATUS ONLY: no event here carries a balance
// delta. Strapi's `hervachti` is one number per user across every rikma,
// while the projection's balances are per rikma, so signing deltas now would
// turn every multi-rikma member into a standing mismatch (A2 card).

export const createTosplitConsentSpec: ConsentSpec = {
  action: 'tosplit.create',
  subjectType: 'tosplit',
  subjectIdParam: 'tosplitId',
  requireConsensus: false, // the consensus rides tosplit.vote
  restimeFrom: 'project',
  // createTosplit nests everything under `data` (raw GraphQL shape).
  projectIdFromParams: (params) => {
    const data = (params.data ?? {}) as Record<string, unknown>;
    return data.project != null ? String(data.project) : null;
  },
  predicateFromParams: (params) => {
    const data = (params.data ?? {}) as Record<string, unknown>;
    return {
      halukaIds: idList(data.halukas),
      saleIds: idList(data.sales)
    };
  }
};

export const approveHalukaConsentSpec: ConsentSpec = {
  action: 'haluka.approve',
  subjectType: 'haluka',
  subjectIdParam: 'halukaId',
  requireConsensus: false, // quorum-free until the verifier owns it (policy.ts)
  restimeFrom: 'project',
  predicateFromParams: (params) => ({
    tosplitId: params.tosplitId != null ? String(params.tosplitId) : undefined
  })
};

export const confirmHalukaConsentSpec: ConsentSpec = {
  action: 'haluka.confirm',
  subjectType: 'haluka',
  subjectIdParam: 'halukaId',
  requireConsensus: false, // the receiver's sovereign "it arrived"
  predicateFromParams: () => ({})
};

// ---------------------------------------------------------------- timer
// A2 batch 2: the work timer. The subject is the Strapi TIMER, not the
// mission — every start and stop carries the timer id while a stop does not
// know its mission, and the timer's interval list is the Strapi record the
// shadow panel compares against. The reducer keys by subject id, so the
// type changes nothing in it.
//
// `order` is the interval's own time (start or stop, epoch ms): dedupeKey
// folds (actor, subject, action, order), so a constant order would let the
// stop swallow its start — and a repeated stop of the same interval (a
// second tab, a redelivered bot update) folds into the first instead of
// crediting it twice.

export const timeTickConsentSpec: ConsentSpec = {
  action: 'time.tick',
  subjectType: 'timer',
  subjectIdParam: 'timerId',
  requireConsensus: false, // the member's own clock; approval rides finiapruval
  predicateFromParams: (params) => ({
    op: params.op === 'stop' ? 'stop' : 'start',
    order: typeof params.order === 'number' ? params.order : undefined,
    sessionMs: typeof params.sessionMs === 'number' ? params.sessionMs : undefined,
    // A start that opened a NEW timer: its whole history is on the chain, so
    // the shadow panel may compare its total with Strapi (a resumed legacy
    // timer has hours the chain never saw).
    fresh: params.fresh === true ? true : undefined,
    mission: params.missionId != null ? String(params.missionId) : undefined,
    // Set only when the member's DEVICE co-signed a tick made through another
    // channel ($lib/consent/cosign). Absent = signed where it happened.
    via: typeof params.via === 'string' ? params.via : undefined
  })
};

type Interval = { start?: unknown; stop?: unknown };

function intervalsOf(x: unknown): Interval[] {
  return Array.isArray(x) ? (x.filter((i) => i && typeof i === 'object') as Interval[]) : [];
}

const msOf = (x: unknown): number => (typeof x === 'string' ? Date.parse(x) : NaN);

/**
 * What a stop closed: every interval ending at the latest stop time. stopTimer
 * closes all open intervals with one `now`, so they share it; an older closed
 * interval cannot end later than the stop that is happening.
 */
export function closedByStop(timers: unknown): { at: number; sessionMs: number } | null {
  let at = -Infinity;
  for (const i of intervalsOf(timers)) {
    const s = msOf(i.stop);
    if (Number.isFinite(s) && s > at) at = s;
  }
  if (!Number.isFinite(at)) return null;
  let sessionMs = 0;
  for (const i of intervalsOf(timers)) {
    if (msOf(i.stop) !== at) continue;
    const st = msOf(i.start);
    if (Number.isFinite(st) && at >= st) sessionMs += at - st;
  }
  return { at, sessionMs };
}

// ---------------------------------------------------------- finiapruval
// A2 batch 3: the rikma's approval of delivered work. closeFiniapruval is
// both the vote and, on the last yes, the close — so one call signs the vote
// (`mission.approve.vote`, a tally on the finiapruval) and, only when it
// closed a FINISH approval, `mission.approve` on the mission's stage.
//
// NO `amount` (the balances decision, 2026-10-30): the projection's balance
// is money received from splits in this rikma, and approving a mission moves
// none. An hours approval (timer save / month) banks hours and leaves the
// mission running, so it signs the vote only — a mission.approve there would
// close a running mission in the projection.

export const finiapruvalVoteConsentSpec: ConsentSpec = {
  action: 'mission.approve.vote',
  subjectType: 'finiapruval',
  subjectIdParam: 'finiapruvalId',
  requireConsensus: false, // a vote is evidence, not a ratification
  restimeFrom: 'project',
  predicateFromParams: (params) => ({
    what: params.vote === true,
    // Deletable free text (HANDOFF T4 deletion policy) — payload.redact target.
    why: params.why != null && params.why !== '' ? String(params.why) : undefined,
    // The negotiation round the vote was cast on ($lib/finiapruval/rounds.ts):
    // a counter re-opens signing at round+1, and dedupe folds by order.
    order: typeof params.round === 'number' ? params.round : 0,
    // The hours, value and amount this yes stands behind (./workTerms, SPEC §6.8).
    // Absent on a vote whose screen and record disagreed, and on every vote before V1.
    terms: params.vote === true ? (params.terms as WorkTerms | undefined) : undefined
  })
};

export const approveMissionConsentSpec: ConsentSpec = {
  action: 'mission.approve',
  subjectType: 'mission',
  // The mesimabetahalich id, as mission.complete — the reducer resolves it to
  // the mission through MissionView.stageIds, or plants a legacy stub.
  subjectIdParam: 'missionId',
  // policy.ts requires a QuorumProof; in 'available' mode its absence is a
  // warning. The evidence (the mission.approve.vote events above) is on the
  // chain for the verifier that will own it.
  requireConsensus: false,
  restimeFrom: 'project',
  predicateFromParams: (params) => ({
    payee: params.payee != null ? String(params.payee) : undefined,
    finiapruvalId: params.finiapruvalId != null ? String(params.finiapruvalId) : undefined
  })
};

// ---------------------------------------------------------------- chat

export const createChatMessageConsentSpec: ConsentSpec = {
  action: 'message.post',
  subjectType: 'message',
  subjectIdParam: 'messageId',
  requireConsensus: false,
  predicateFromParams: (params) => ({
    forumId: params.forumId != null ? String(params.forumId) : undefined,
    // Deletable free text (HANDOFF T4 deletion policy) — payload.redact target.
    body: params.message != null ? String(params.message) : undefined
  })
};

// ------------------------------------------------------------ registry map

function str(x: unknown): string | undefined {
  return x === undefined || x === null ? undefined : String(x);
}

/** Relation lists arrive as ids or as `{ id }` rows; signed as id strings. */
function idList(x: unknown): string[] {
  if (!Array.isArray(x)) return [];
  const out: string[] = [];
  for (const item of x) {
    const id = str(item !== null && typeof item === 'object' ? (item as { id?: unknown }).id : item);
    if (id) out.push(id);
  }
  return out;
}

/**
 * Whoever reports hours says yes to their own report: the server stores that yes
 * on round 0 when it opens the approval, and this signs it. Without it a unanimous
 * approval is always one signature short on the chain.
 */
function reporterYes(projectId: unknown, finiapruvalId: unknown, terms: WorkTerms | undefined): ShadowSignJob[] {
  const id = str(finiapruvalId);
  if (!id) return []; // a rikma of one files straight away: there is no approval to sign
  return [{ spec: finiapruvalVoteConsentSpec, params: { projectId, finiapruvalId: id, vote: true, round: 0, terms } }];
}

const recordedOf = (result: Record<string, unknown>) => result.terms as RecordedWork | undefined;

type ValueVote = { id: unknown; projectId: unknown; what?: boolean; why?: unknown; order?: unknown };

/** A yes on the value a resource or a stipend moves (./valueTerms). */
function valueVote(subjectType: ValueSubject, v: ValueVote, shown: Shown | undefined, recorded: unknown): ShadowSignJob[] {
  const subjectId = str(v.id);
  if (!subjectId) return [];
  const terms =
    subjectType === 'maap'
      ? agreedValue(resourceTerms(shown), resourceTerms(recorded as ResourceFigures))
      : agreedValue(stipendTerms(shown), stipendTerms(recorded as StipendFigures));
  return [{
    spec: valueVoteConsentSpec,
    params: {
      projectId: v.projectId,
      subjectType,
      subjectId,
      what: v.what !== false,
      why: v.why,
      order: typeof v.order === 'number' ? v.order : 0,
      terms
    }
  }];
}

/**
 * actionKey → jobs. Only S2b actions live here — addVote / createSale /
 * counterSaleClaim keep their existing per-call-site signing (adding them
 * here would double-sign).
 */
export const s2bShadowJobs: Record<string, ShadowJobDeriver> = {
  createMission: (params, result) => {
    const missionId = str(result.missionId);
    if (!missionId) return [];
    const entityType = str(result.createdEntityType);
    const branch =
      entityType === 'pendm' ? 'pend'
      : entityType === 'mesimabetahalich' ? 'self'
      : params.assignedUserId != null ? 'ask'
      : 'open';
    const stageId = str(result.createdEntityId);
    return [{
      spec: createMissionConsentSpec,
      params: { ...params, missionId, branch, stageIds: stageId ? [stageId] : [] }
    }];
  },

  completeMission: (params, result, shown) => {
    if (params.missionId == null) return [];
    // The client call site doesn't know the project; the action result does
    // — inject it so the shadow event routes into the project's Space.
    const projectId = str(result.projectId);
    return [
      { spec: completeMissionConsentSpec, params: projectId ? { ...params, projectId } : params },
      ...(result.createdType === 'finiapruval'
        ? reporterYes(projectId, result.createdId, finishTerms(shown, recordedOf(result)))
        : [])
    ];
  },

  createHaluka: (params, result) => {
    // graphqlOperation is the raw '69createHaluka' mutation — the created id
    // comes back in GraphQL shape.
    const halukaId =
      str((result as any)?.createHaluka?.data?.id) ??
      str((result as any)?.data?.createHaluka?.data?.id);
    if (!halukaId) return [];
    return [{ spec: createHalukaConsentSpec, params: { ...params, halukaId } }];
  },

  createChatMessage: (params, result) => {
    const messageId = str(result.messageId) ?? str((result as any)?.data?.messageId);
    if (!messageId) return [];
    return [{ spec: createChatMessageConsentSpec, params: { ...params, messageId } }];
  },

  createTosplit: (params, result) => {
    // Returns the raw '70.5createTosplit' result, as the qid did.
    const tosplitId =
      str((result as any)?.data?.createTosplit?.data?.id) ??
      str((result as any)?.createTosplit?.data?.id);
    if (!tosplitId) return [];
    return [{ spec: createTosplitConsentSpec, params: { ...params, tosplitId } }];
  },

  approveHaluka: (params) => {
    // One approval per transfer in the split. A split with nothing to
    // transfer (always so in a rikma of one) has no haluka to sign.
    const tosplitId = str(params.tosplitId);
    if (!tosplitId) return [];
    return idList(params.halukot).map((halukaId) => ({
      spec: approveHalukaConsentSpec,
      params: { projectId: params.projectId, tosplitId, halukaId }
    }));
  },

  confirmHaluka: (params) => {
    // Only the receiver's confirmation is the chain's haluka.confirm (the
    // reducer ignores anyone else). The sender's "I sent it" has no event yet.
    if (params.kind !== 'receive') return [];
    const halukaId = str(params.halukaId);
    if (!halukaId) return [];
    return [{
      spec: confirmHalukaConsentSpec,
      params: { projectId: params.projectId || undefined, halukaId }
    }];
  },

  timerStart: (params, result) => {
    // A manual timer opens stopped and empty — its hours arrive typed in,
    // through timerSave, and are not a clock tick.
    if (params.manual === true) return [];
    const fresh = params.timerId == null || String(params.timerId) === '0';
    const timerId = fresh
      ? str((result as any)?.createTimer?.data?.id) ?? str((result as any)?.data?.createTimer?.data?.id)
      : str(params.timerId);
    if (!timerId) return [];
    // The interval this start opened (startTimer stamps both with one `now`).
    const order = msOf(fresh ? params.start : params.newStart);
    if (!Number.isFinite(order)) return [];
    return [{
      spec: timeTickConsentSpec,
      params: {
        projectId: params.projectId,
        timerId,
        missionId: params.missionId,
        op: 'start',
        order,
        fresh
      }
    }];
  },

  // ── votes (A2 batch 4) ──────────────────────────────────────────────────
  // These actions vote without going through addVote, so their votes were
  // never signed. They reuse addVoteConsentSpec on purpose: the event is then
  // byte-for-byte the shape an addVote vote on the same subject has (subject
  // type 'pend' / 'decision'), so the tally and the dedupe key are shared,
  // and a vote signed twice folds into one. Not here: voteOnAskm / voteOnPmash
  // (resource asks and proposals: terms to agree on, no value yet),
  // approveSheirutpend (a direct update, not a vote, and has no caller).

  voteOnPendm: (params, result) => {
    const id = str(params.pendId);
    if (!id || typeof params.what !== 'boolean') return [];
    return [{
      spec: addVoteConsentSpec,
      params: {
        projectId: params.projectId,
        type: 'pend',
        id,
        what: params.what,
        why: params.why || undefined,
        // The round is the server's (voteOnPendm never trusts the client's).
        order: typeof result.order === 'number' ? result.order : 0
      }
    }];
  },

  voteOnDecision: (params, result) => {
    const id = str(params.decisionId);
    // saleClaim is signed at its call site (decisionMaking.svelte) with the
    // standing order it knows — skipping it here keeps one signer per vote.
    if (!id || params.kind === 'saleClaim') return [];
    const jobs: ShadowSignJob[] = [{
      spec: addVoteConsentSpec,
      params: {
        projectId: params.projectId,
        type: 'decision',
        id,
        what: true, // voteOnDecision only says yes; disagreement is a counter
        // Round-based kinds (archive/edit, stipend, promotion) return the
        // round they signed; the generic path votes on round 0.
        order: typeof result.order === 'number' ? result.order : 0
      }
    }];
    // A2b: this yes closed a settings Decision — sign what took effect.
    const amend = result.amend as Amend | undefined;
    if (result.consensus === true && amend && isAmendPath(amend.path)) {
      jobs.push({
        spec: projectAmendConsentSpec,
        params: { projectId: params.projectId, path: amend.path, value: amend.value, decisionId: id }
      });
    }
    return jobs;
  },

  // A2b: a rikma's settings. What took effect now (a rikma of one, the minor
  // links) is project.amend; what goes to a Decision is decision.create plus
  // the proposer's own yes, which the server records with it. The amend of a
  // proposal is signed when it matures (voteOnDecision above, or silence).
  updateProjectDetails: (params, result) => {
    const projectId = str(params.projectId);
    if (!projectId) return [];
    const jobs: ShadowSignJob[] = [];
    for (const a of (Array.isArray(result.amends) ? result.amends : []) as Amend[]) {
      if (!a || !isAmendPath(a.path)) continue;
      jobs.push({ spec: projectAmendConsentSpec, params: { projectId, path: a.path, value: a.value } });
    }
    const decisions = (Array.isArray(result.decisions) ? result.decisions : []) as Array<Record<string, unknown>>;
    for (const d of decisions) {
      const decisionId = str(d?.id);
      if (!decisionId) continue;
      jobs.push({
        spec: settingsDecisionCreateConsentSpec,
        params: { projectId, decisionId, kind: d.kind, path: d.path, value: d.value }
      });
      jobs.push({
        spec: addVoteConsentSpec,
        params: { projectId, type: 'decision', id: decisionId, what: true, order: 0 }
      });
    }
    return jobs;
  },

  closeFiniapruval: (params, result, shown) => {
    const finiapruvalId = str(params.finiapruvalId);
    // alreadyArchived: nothing was recorded, so nothing is signed.
    if (!finiapruvalId || result.success !== true || result.alreadyArchived) return [];
    const projectId = params.projectId;
    const jobs: ShadowSignJob[] = [{
      spec: finiapruvalVoteConsentSpec,
      params: {
        projectId,
        finiapruvalId,
        vote: params.vote === true,
        why: params.why,
        round: typeof result.round === 'number' ? result.round : 0,
        terms: agreedTerms(shown, recordedOf(result))
      }
    }];
    const stageId = str(result.missionStageId);
    if (result.closed === true && result.isTimerSave !== true && stageId) {
      jobs.push({
        spec: approveMissionConsentSpec,
        params: { projectId, missionId: stageId, payee: result.payee, finiapruvalId }
      });
    }
    return jobs;
  },

  counterFiniapruval: (params, result, shown) => {
    // F3 batch 2: a counter is the proposer's YES on the next round — proposing
    // a version is agreeing to it ($lib/finiapruval/rounds). Same event, same
    // dedupe, as a vote cast through closeFiniapruval; its `why` is the very
    // string Strapi stored (encodeCounter of from → to + the note).
    const data = ((result as any)?.data ?? result) as Record<string, unknown>;
    const finiapruvalId = str(data.finiapruvalId) ?? str(params.finiapruvalId);
    const round = typeof data.order === 'number' ? data.order : null;
    if (!finiapruvalId || (result as any)?.success === false || round === null) return [];
    if (typeof data.from !== 'number' || typeof data.hours !== 'number' || typeof params.note !== 'string') return [];
    return [{
      spec: finiapruvalVoteConsentSpec,
      params: {
        projectId: params.projectId,
        finiapruvalId,
        vote: true,
        why: encodeCounter({ from: data.from, to: data.hours, note: params.note }),
        round,
        // The hours are the ones the member typed; the value is the one on the card.
        terms: agreedTerms({ hours: params.hours, perhour: shown?.perhour }, recordedOf(data))
      }
    }];
  },

  // ── hours reports (V1) ──────────────────────────────────────────────────
  // Three doors open the same approval: a saved timer, a finished shift, a claim
  // for GitHub work.

  timerSave: (params, result, shown) =>
    reporterYes(params.projectId, result.finiapruvalId, agreedTerms(shown, recordedOf(result))),

  logShiftHours: (_params, result, shown) =>
    reporterYes(result.projectId, result.finiapruvalId, agreedTerms(shown, recordedOf(result))),

  claimGithubWork: (params, result, shown) =>
    reporterYes(params.projectId, result.finiapruvalId, agreedTerms(shown, recordedOf(result))),

  // ── resources and stipends (V2ב) ────────────────────────────────────────
  // Their yes moves value too, so it signs whose account and by how much.

  voteOnMaap: (params, result, shown) =>
    // awaitingReport: the month has no amount yet, and no vote was recorded.
    result.awaitingReport === true || typeof params.what !== 'boolean'
      ? []
      : valueVote(
          'maap',
          { id: params.askId, projectId: params.projectId, what: params.what, why: params.why, order: result.order },
          shown,
          result.terms
        ),

  // Proposing an amount is agreeing to it, on the next round.
  submitNegoMaap: (params, result, shown) =>
    typeof result.order !== 'number'
      ? []
      : valueVote(
          'maap',
          { id: params.askId, projectId: params.projectId, why: params.reason, order: result.order },
          shown,
          result.terms
        ),

  // Saying what arrived is signing it, on the next round.
  proposeDelivery: (params, result, shown) =>
    typeof result.order !== 'number'
      ? []
      : valueVote(
          'maap',
          { id: params.askId, projectId: params.projectId, why: params.note, order: result.order },
          shown,
          result.terms
        ),

  receiveStock: (params, result, shown) =>
    valueVote('maap', { id: result.maapId, projectId: params.projectId }, shown, result.terms),

  // The funder's yes when they pay, the recipient's when they close it themselves.
  settleStipendCycle: (_params, result, shown) =>
    valueVote('stipend-payment', { id: result.paymentId, projectId: result.projectId }, shown, result.terms),

  resolveStipendOverCap: (_params, result, shown) =>
    valueVote('stipend-payment', { id: result.paymentId, projectId: result.projectId }, shown, result.terms),

  // Less than what was sent is another number, so another round: the recipient's word
  // on what arrived closes it.
  confirmStipendPayment: (params, result, shown) =>
    valueVote(
      'stipend-payment',
      { id: params.paymentId, projectId: result.projectId, order: Number(result.shortfall) > 0 ? 1 : 0 },
      shown,
      result.terms
    ),

  timerStop: (params) => {
    const timerId = str(params.timerId);
    // isActive:false is a stop; the same action key also carries edits that
    // leave the timer running.
    if (!timerId || params.isActive !== false) return [];
    const closed = closedByStop(params.timers);
    if (!closed) return [];
    return [{
      spec: timeTickConsentSpec,
      params: {
        projectId: params.projectId,
        timerId,
        op: 'stop',
        order: closed.at,
        sessionMs: closed.sessionMs
      }
    }];
  }
};
