/**
 * Applying a matured archive/edit decision (PLAN_OBJECT_ARCHIVAL).
 *
 * One module, three callers: the vote branch that reaches full consensus, the
 * timegrama handler that matures on silence, and the single-member fast path
 * that never opens a Decision at all. They differ only in transport (see
 * `Exec` in ./gql.ts) — the effects must not differ at all.
 *
 * The standing round decides what "matured" means:
 *   mode 'keep'    → the object survives with the negotiated values (this is
 *                    what a negotiation on an archive proposal turns into, and
 *                    what an `editObject` proposal is from the start).
 *   mode 'archive' → the object leaves, after its accrued value is settled.
 */

import {
  dateField,
  enumField,
  fields,
  gqlStr,
  numField,
  run,
  strField,
  type Exec,
} from './gql.js';
import { TARGET_META, type ArchiveTarget, type Lifecycle, type TargetKind } from './targets.js';
import { computeHeadcount } from '$lib/missions/headcount.js';
import { assessMembership, endMembership } from './membership.js';
import { flushHoursBeforeRateChange, type FlushResult } from '../timers/flushRateChange.js';
import { pickRateRow, rowRate } from '$lib/timers/rate.js';
import { roundHours, workValue } from '$lib/timers/precision.js';
import { carryRisk } from '$lib/missions/riskRate';
import {
  notifyRenegotiatedCandidates,
  readOfferSnapshot,
  renegotiatePendingOffers,
  type RenegotiatedOffer,
} from './pendingOffers.js';
import { applyVariantTerms, type VariantTermsResult } from './variantTerms.js';
import type { VariantTerm } from '$lib/shop/variantEditor.js';
import { applyBomTerms, type BomTermsResult } from './bomTerms.js';
import type { BomTerm } from '$lib/shop/bomEditor.js';
import { bestEffort, releaseEngineBookings } from '$lib/server/resources/bookingStore.js';

export type RoundMode = 'archive' | 'keep';
export type HoursOutcome = 'credit' | 'waive' | 'transfer' | 'endOfCycle';
export type ArchiveScope = 'archive' | 'release';

const LIFECYCLES: readonly Lifecycle[] = ['active', 'archiveProposed', 'archived', 'released'];

export interface StandingRound {
  ordern?: number;
  mode: RoundMode;
  why?: string | null;
  name?: string | null;
  descrip?: string | null;
  hm?: number | null;
  price?: number | null;
  kindOf?: string | null;
  sqadualed?: string | null;
  sqadualedf?: string | null;
  hoursOutcome?: HoursOutcome | null;
  hoursToCredit?: number | null;
  transferToId?: string | null;
  effectiveFrom?: string | null;
  /**
   * Shift terms (docs/inprogress/PLAN_SHIFTS.md §3.8, §13.6). The commitment is a term
   * of a mission in progress, the headcount a term of an open mission — and
   * both change the way hours and rate do: by this vote. Only ever set while
   * SHIFTS is on, i.e. after the schema that holds them is deployed.
   */
  shiftsMin?: number | null;
  shiftsMax?: number | null;
  howMany?: number | null;
  /**
   * A product's variant terms (PLAN_SHOP_CUSTOMER_EXPERIENCE §4 principle 6):
   * new variants and moved variant prices, as `$lib/shop/variantEditor`
   * `VariantTerm`s. Only on a `matanot` target, only once `negoarch.variants`
   * is deployed (`./variantTerms.ts`).
   */
  variants?: VariantTerm[] | null;
  /**
   * What a product is made of (PLAN_PRODUCT_FORM_UNIFIED, phase 3): lines
   * added, changed or removed. Only on a `matanot` target, only once
   * `negoarch.bom` is deployed (`./bomTerms.ts`).
   */
  bom?: BomTerm[] | null;
}

export interface ApplyResult {
  targetKind: TargetKind;
  targetId: string;
  lifecycle: Lifecycle;
  /** Set when the settlement produced or grew a FinnishedMission. */
  finnishedMissionId?: string;
  hoursCredited?: number;
  /** Set for `endOfCycle`: the archive takes effect later, not now. */
  effectiveFrom?: string;
  /** Offers/asks closed because the need disappeared. */
  closedOfferIds: string[];
  /**
   * Pending candidacies handed a counter round because the terms they applied
   * to moved under them. Until each of these candidates answers, nothing
   * matures on their side — see ./pendingOffers.ts.
   */
  renegotiatedOffers?: RenegotiatedOffer[];
  /** The open mission a released assignment went back to. */
  reopenedOpenMissionId?: string;
  /**
   * Set when an approved change to the hourly value closed the books first:
   * the hours logged until now went to approval at the old value, and a
   * running timer came back stamped with the new one. See
   * ../timers/flushRateChange.ts.
   */
  rateFlush?: FlushResult;
  /**
   * Set when this was the member's last tie to the rikma and their membership
   * ended with the object. Never a silent side effect — the proposal says so
   * before the vote, and this reports what actually happened.
   */
  membershipEnded?: { userId: string; projectId: string; remainingMembers: number };
  /** The product variants an approved edit created or re-priced (./variantTerms.ts). */
  variantTerms?: VariantTermsResult;
  /** The recipe lines an approved edit added, changed or removed (./bomTerms.ts). */
  bomTerms?: BomTermsResult;
}

/** Set `lifecycle` (and optionally `archiveEffectiveFrom`) on any target. */
export async function setLifecycle(
  exec: Exec,
  kind: TargetKind,
  id: string,
  lifecycle: Lifecycle,
  effectiveFrom?: string | null,
): Promise<void> {
  const data = fields(
    enumField('lifecycle', lifecycle, LIFECYCLES),
    dateField('archiveEffectiveFrom', effectiveFrom),
  );
  await run(
    exec,
    `mutation { ${TARGET_META[kind].mutation}(id: ${gqlStr(id)}, data: { ${data} }) { data { id } } }`,
    `lifecycle:${kind}`,
  );
}

const MATANOT_KINDS = ['total', 'monthly', 'yearly', 'daily', 'unlimited'] as const;

/**
 * An edit names the whole hourly value and says nothing of the risk in it, so the
 * agreed premium stays the same sum (riskRate.ts). A mission without one writes nothing.
 */
function baseRateField(target: ArchiveTarget, price: number | null | undefined): string | null {
  if (price == null || target.baseRate == null) return null;
  return `baseRate: ${carryRisk(target, price)}`;
}

/** Field mapping for a surviving object, per collection. */
function editFragment(target: ArchiveTarget, round: StandingRound): string {
  switch (target.kind) {
    case 'openMission':
      return fields(
        strField('name', round.name),
        strField('descrip', round.descrip),
        numField('noofhours', round.hm),
        numField('perhour', round.price),
        baseRateField(target, round.price),
        dateField('sqadualed', round.sqadualed),
        dateField('dates', round.sqadualedf),
        numField('howMeny', round.howMany),
      );
    case 'missionInProgress':
      return fields(
        strField('name', round.name),
        strField('descrip', round.descrip),
        numField('hoursassinged', round.hm),
        numField('perhour', round.price),
        baseRateField(target, round.price),
        dateField('start', round.sqadualed),
        dateField('dates', round.sqadualedf),
        numField('shiftsMin', round.shiftsMin),
        numField('shiftsMax', round.shiftsMax),
      );
    case 'openResource':
      return fields(
        strField('name', round.name),
        strField('descrip', round.descrip),
        numField('hm', round.hm),
        numField('price', round.price),
        dateField('sqadualed', round.sqadualed),
        dateField('sqadualedf', round.sqadualedf),
      );
    case 'resourceInProgress':
      return fields(
        strField('name', round.name),
        strField('descrip', round.descrip),
        numField('quantityAssigned', round.hm),
        numField('pricePerUnit', round.price),
        dateField('start', round.sqadualed),
        dateField('end', round.sqadualedf),
      );
    case 'matanot':
      return fields(
        strField('name', round.name),
        strField('desc', round.descrip),
        numField('quant', round.hm),
        numField('price', round.price),
        // Enum_Matanot_Kindof — a value the product cannot hold is dropped, not written.
        enumField('kindOf', round.kindOf, MATANOT_KINDS),
        dateField('startDate', round.sqadualed),
        dateField('finnishDate', round.sqadualedf),
      );
  }
}

/**
 * Close the old rate era before a new hourly value is written.
 *
 * Only an in-progress mission can have hours running against it, and only a
 * price that actually moves needs the cut — everything else (a name, more
 * hours, a resource's unit price, whose cycles carry their own amounts) is
 * safe to write straight through.
 */
async function flushRateEra(
  exec: Exec,
  target: ArchiveTarget,
  round: StandingRound,
  why?: string | null,
): Promise<FlushResult | null> {
  if (target.kind !== 'missionInProgress') return null;
  if (round.price == null) return null;
  const newRate = Number(round.price);
  if (!Number.isFinite(newRate)) return null;
  if (Number(target.perhour ?? 0) === newRate) return null;

  return flushHoursBeforeRateChange(exec, {
    missionId: target.id,
    newRate,
    why: why ?? round.why ?? null,
  });
}

/**
 * Credit accrued hours as a FinnishedMission, so the work keeps its value in
 * the rikma's splits after the mission itself is gone. Mirrors the timer-save
 * branch of closeFiniapruval — one active FinnishedMission per rate era, grown
 * rather than duplicated.
 */
async function creditHours(
  exec: Exec,
  target: ArchiveTarget,
  rawHours: number,
  why: string,
  onMissionId?: string | null,
): Promise<{ finnishedMissionId?: string; hoursCredited: number }> {
  // Whole minutes, priced to the agora ($lib/timers/precision.ts).
  const hours = roundHours(rawHours);
  if (!(hours > 0)) return { hoursCredited: 0 };

  const perhour = target.perhour ?? 0;
  const total = workValue(hours, perhour);
  const nowISO = new Date().toISOString();

  // Transfer: the hours land on another in-progress mission, always as a new
  // row — merging into that mission's own active row would silently rewrite a
  // number its owner never agreed to.
  const holderId = onMissionId ?? target.id;
  // One row per rate era, so hours settled at today's value never re-price a
  // row that was filled at an older one (src/lib/timers/rate.ts).
  const existingRow = onMissionId ? null : pickRateRow(target.finnishedMissionRows, perhour);

  if (existingRow) {
    const cur = await run(
      exec,
      `{ finnishedMission(id: ${gqlStr(existingRow.id)}) { data { id attributes { noofhours } } } }`,
      'credit:read',
    );
    const prev = Number(cur?.finnishedMission?.data?.attributes?.noofhours ?? 0);
    const grown = roundHours(prev + hours);
    await run(
      exec,
      `mutation { updateFinnishedMission(id: ${gqlStr(existingRow.id)}, data: { ${fields(
        numField('noofhours', grown),
        numField('total', workValue(grown, rowRate(existingRow, perhour))),
      )} }) { data { id } } }`,
      'credit:grow',
    );
    return { finnishedMissionId: existingRow.id, hoursCredited: hours };
  }

  const data = fields(
    strField('missionName', target.name),
    numField('noofhours', hours),
    strField('mesimabetahalich', holderId),
    target.missionId ? strField('mission', target.missionId) : null,
    target.projectId ? strField('project', target.projectId) : null,
    target.ownerId ? strField('users_permissions_user', target.ownerId) : null,
    numField('perhour', perhour),
    numField('total', total),
    strField('why', why),
    dateField('publishedAt', nowISO),
    'isNotFinished: true',
    'isFinished: false',
  );
  const res = await run(
    exec,
    `mutation { createFinnishedMission(data: { ${data} }) { data { id } } }`,
    'credit:create',
  );
  const id = res?.createFinnishedMission?.data?.id;

  await run(
    exec,
    `mutation { updateMesimabetahalich(id: ${gqlStr(holderId)}, data: { ${numField(
      'totalHoursSaved',
      hours,
    )} }) { data { id } } }`,
    'credit:totalHoursSaved',
  ).catch((e) => console.warn('[archive] totalHoursSaved update failed (non-fatal):', e));

  return { finnishedMissionId: id ? String(id) : undefined, hoursCredited: hours };
}

/** Close the open offers that only existed because the need existed. */
async function closeOpenOffers(exec: Exec, target: ArchiveTarget): Promise<string[]> {
  if (!target.openOfferIds.length) return [];
  const mutation = target.kind === 'openMission' ? 'updateAsk' : 'updateAskm';
  const closed: string[] = [];
  for (const id of target.openOfferIds) {
    try {
      await run(
        exec,
        `mutation { ${mutation}(id: ${gqlStr(id)}, data: { archived: true }) { data { id } } }`,
        'closeOffer',
      );
      closed.push(id);
    } catch (e) {
      console.warn(`[archive] closing offer ${id} failed (non-fatal):`, e);
    }
  }
  return closed;
}

/** Re-open an archived open mission whose (new) headcount has seats left. */
async function reopenIfSeatsFree(exec: Exec, openMissionId: string): Promise<void> {
  const data = await run(
    exec,
    `{ openMission(id: ${gqlStr(openMissionId)}) { data { id attributes { howMeny archived
      mesimabetahaliches { data { id attributes { lifecycle finnished } } } } } } }`,
    'keep:headcount',
  );
  const a = data?.openMission?.data?.attributes;
  if (!a?.archived) return;
  if (computeHeadcount(a).remaining > 0) await reopenOpenMission(exec, openMissionId);
}

/**
 * Put the need back on the table: the assignment ends, the open mission it
 * came from returns to the pool. Only the *commitment* is withdrawn here —
 * archiving the need itself is a separate, rikma-wide decision.
 */
async function reopenOpenMission(exec: Exec, openMissionId: string): Promise<void> {
  await run(
    exec,
    `mutation { updateOpenMission(id: ${gqlStr(openMissionId)}, data: {
      archived: false, isRishon: false, rishon: null, lifecycle: active
    }) { data { id } } }`,
    'release:reopen',
  );
}

/**
 * A scheduled end-of-cycle archive needs something to actually flip it on the
 * day. Without this the date is written and nothing ever acts on it, which
 * reads as "archived" in the UI while the object keeps running.
 *
 * Only `mashabetahalich` and `matanot` can be scheduled — they are the two
 * that carry recurring commitments — and both now have a timegrama relation.
 */
async function scheduleEndOfCycle(
  exec: Exec,
  kind: TargetKind,
  id: string,
  effectiveFrom: string,
): Promise<void> {
  const whatami =
    kind === 'resourceInProgress' ? 'mashabetahalich' : kind === 'matanot' ? 'matanot' : null;
  if (!whatami) {
    console.warn(`[archive] ${kind} cannot carry a scheduled archive - applying now instead`);
    return;
  }
  await run(
    exec,
    `mutation { createTimegrama(data: { ${fields(
      dateField('date', effectiveFrom),
      strField('whatami', whatami),
      strField(whatami, id),
      'done: false',
    )} }) { data { id } } }`,
    'scheduleEndOfCycle',
  ).catch((e) =>
    console.error('[archive] scheduling the end-of-cycle archive failed:', e),
  );
}

/**
 * Settle an in-progress resource. Deliveries are already recorded as maaps
 * (and accumulated on the rikmash), so "credit" simply leaves that record
 * standing; "waive" archives the cycles that were opened but never delivered,
 * so nothing further is claimed against the rikma.
 */
async function settleResource(
  exec: Exec,
  target: ArchiveTarget,
  outcome: HoursOutcome,
): Promise<void> {
  if (outcome === 'transfer') {
    throw new Error('A resource commitment cannot be transferred - use credit or waive');
  }
  if (outcome === 'waive') {
    for (const maapId of target.openCycleIds) {
      await run(
        exec,
        `mutation { updateMaap(id: ${gqlStr(maapId)}, data: { archived: true }) { data { id } } }`,
        'settleResource:waive',
      ).catch((e) => console.warn(`[archive] archiving maap ${maapId} failed (non-fatal):`, e));
    }
  }
  // Stop the engine either way, so /api/monthi opens no further cycles.
  await run(
    exec,
    `mutation { updateMashabetahalich(id: ${gqlStr(target.id)}, data: {
      status_mashab: closed, finnished: true
    }) { data { id } } }`,
    'settleResource:close',
  ).catch((e) => console.warn('[archive] closing the resource engine failed (non-fatal):', e));
  // …and hand the resource back, or it stays taken by a loan that is over.
  await bestEffort('archiveResource', () => releaseEngineBookings(exec, target.id));
}

/** Stop a running timer so no hours land on an object that just left. */
async function stopActiveTimer(exec: Exec, target: ArchiveTarget): Promise<void> {
  if (!target.hasActiveTimer) return;
  await run(
    exec,
    `mutation { updateMesimabetahalich(id: ${gqlStr(target.id)}, data: { activeTimer: null }) { data { id } } }`,
    'stopTimer',
  ).catch((e) => console.warn('[archive] detaching active timer failed (non-fatal):', e));
}

export interface ApplyInput {
  target: ArchiveTarget;
  round: StandingRound;
  scope?: ArchiveScope;
  /** Free text stored on the credited FinnishedMission. */
  why?: string | null;
  /**
   * Who stands behind the applied version — the standing round's author. Only
   * used to sign the counter rounds a `keep` sends to pending candidates.
   */
  actorId?: string | null;
  /** Who signed this version; the question to a new resource's owner carries them. */
  signerIds?: string[];
  /** The rikma's members; a resource's acceptance writes them back. */
  memberIds?: string[];
  /** Request-scoped fetch for the candidate mail; falls back to the global. */
  fetchFn?: typeof globalThis.fetch;
}

/**
 * Apply the standing version. Idempotent on an already-archived target: the
 * vote path and the timegrama path can both fire for the same Decision when a
 * cron run overlaps a last-second vote.
 */
export async function applyObjectChange(
  exec: Exec,
  { target, round, scope = 'archive', why, actorId = null, signerIds, memberIds, fetchFn }: ApplyInput,
): Promise<ApplyResult> {
  const base: ApplyResult = {
    targetKind: target.kind,
    targetId: target.id,
    lifecycle: target.lifecycle ?? 'active',
    closedOfferIds: [],
  };

  if (target.lifecycle === 'archived') return base;

  // ── the object survives, with the negotiated values ────────────────────
  if (round.mode === 'keep') {
    // Read the candidacies (and the terms they applied to) BEFORE the write —
    // afterwards there is nothing left to diff the new terms against.
    const snapshot = await readOfferSnapshot(exec, target.kind, target.id);

    // A new hourly value cuts the mission into two rate eras. Everything
    // logged until this instant belongs to the old one, so it is sent to
    // approval at the old value *before* the new one is written — otherwise
    // nothing downstream could tell the two apart. A running timer is handed
    // straight back, stamped with the new rate.
    const rateFlush = await flushRateEra(exec, target, round, why);

    const frag = editFragment(target, round);
    const data = fields(frag || null, enumField('lifecycle', 'active', LIFECYCLES));
    await run(
      exec,
      `mutation { ${TARGET_META[target.kind].mutation}(id: ${gqlStr(target.id)}, data: { ${data} }) { data { id } } }`,
      `keep:${target.kind}`,
    );

    // More seats than people now: the mission goes back on the open board
    // (PLAN_SHIFTS §2). Fewer seats than people removes nobody — over-filling
    // is a state the card reports, never a reason to drop someone.
    if (target.kind === 'openMission' && round.howMany != null) {
      await reopenIfSeatsFree(exec, target.id);
    }

    // A product's agreed variant terms — after the product's own write, so a
    // variant without a price of its own reads the agreed base price.
    let variantTerms: VariantTermsResult | undefined;
    if (target.kind === 'matanot' && round.variants?.length) {
      variantTerms = await applyVariantTerms(exec, target, round.variants);
    }

    let bomTerms: BomTermsResult | undefined;
    if (target.kind === 'matanot' && round.bom?.length) {
      bomTerms = await applyBomTerms(exec, target, round.bom, {
        fetchFn,
        signerIds: signerIds ?? (actorId ? [actorId] : []),
        memberIds: memberIds ?? target.memberIds,
      });
    }

    // The rikma agreed among itself; the people who applied did not. Hand each
    // of them the new terms as a counter round so their earlier yes — and their
    // silence — cannot be read as consent to something they never saw.
    let renegotiatedOffers: RenegotiatedOffer[] = [];
    if (snapshot) {
      renegotiatedOffers = await renegotiatePendingOffers(exec, { snapshot, round, actorId });
      await notifyRenegotiatedCandidates(snapshot, round, renegotiatedOffers, { fetch: fetchFn });
    }

    return {
      ...base,
      lifecycle: 'active',
      renegotiatedOffers,
      ...(rateFlush?.flushed ? { rateFlush } : {}),
      ...(variantTerms ? { variantTerms } : {}),
      ...(bomTerms ? { bomTerms } : {}),
    };
  }

  // ── the object leaves ──────────────────────────────────────────────────
  const outcome: HoursOutcome = round.hoursOutcome ?? 'waive';
  const meta = TARGET_META[target.kind];

  // A recurring commitment is not cut mid-cycle: it is marked to end at the
  // agreed date and stays live until then.
  if (outcome === 'endOfCycle') {
    const effectiveFrom = round.effectiveFrom ?? target.cycleEnd;
    if (!effectiveFrom) {
      throw new Error('endOfCycle needs an effectiveFrom date or a known cycle end');
    }
    await setLifecycle(exec, target.kind, target.id, 'archiveProposed', effectiveFrom);
    await scheduleEndOfCycle(exec, target.kind, target.id, effectiveFrom);
    return { ...base, lifecycle: 'archiveProposed', effectiveFrom };
  }

  let finnishedMissionId: string | undefined;
  let hoursCredited = 0;

  if (meta.inProgress) {
    await stopActiveTimer(exec, target);

    const hours = round.hoursToCredit != null ? Number(round.hoursToCredit) : target.hoursAlready;
    const reason = why ?? round.why ?? 'archived by rikma decision';

    if (target.kind === 'resourceInProgress') {
      // A resource's value lives in its maaps/rikmash, not in hours.
      await settleResource(exec, target, outcome);
    } else if (outcome === 'credit' || outcome === 'transfer') {
      const credited = await creditHours(
        exec,
        target,
        hours,
        reason,
        outcome === 'transfer' ? round.transferToId ?? null : null,
      );
      finnishedMissionId = credited.finnishedMissionId;
      hoursCredited = credited.hoursCredited;
    }
  }

  const closedOfferIds = await closeOpenOffers(exec, target);

  // release = the commitment ends and the need returns to the pool;
  // archive  = the need itself is gone.
  let reopenedOpenMissionId: string | undefined;
  const lifecycle: Lifecycle = scope === 'release' ? 'released' : 'archived';

  if (scope === 'release' && target.kind === 'missionInProgress' && target.openMissionId) {
    await reopenOpenMission(exec, target.openMissionId);
    reopenedOpenMissionId = target.openMissionId;
  }

  await setLifecycle(exec, target.kind, target.id, lifecycle);

  // Someone who joined for this one thing has nothing left holding them here.
  // Re-checked now rather than trusting the proposal: during the restime
  // window they may well have taken on something else, and then they stay.
  const membershipEnded = await endMembershipIfLastTie(exec, target);

  return {
    ...base,
    lifecycle,
    finnishedMissionId,
    hoursCredited,
    closedOfferIds,
    reopenedOpenMissionId,
    membershipEnded,
  };
}

async function endMembershipIfLastTie(
  exec: Exec,
  target: ArchiveTarget,
): Promise<ApplyResult['membershipEnded']> {
  try {
    const assessment = await assessMembership(exec, target, target.ownerId ?? '');
    if (!assessment.isLastTie) return undefined;

    const { removed, remainingMemberIds } = await endMembership(
      exec,
      assessment.projectId,
      assessment.userId,
    );
    if (!removed) return undefined;

    return {
      userId: assessment.userId,
      projectId: assessment.projectId,
      remainingMembers: remainingMemberIds.length,
    };
  } catch (e) {
    // The object is already archived; a failure here leaves a member on the
    // list, which is recoverable — losing the archive would not be.
    console.warn('[archive] membership check failed (non-fatal):', e);
    return undefined;
  }
}
