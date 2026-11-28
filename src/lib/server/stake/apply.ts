/**
 * Maturing a `rikmaStake` Decision (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §2.2).
 *
 * Reached from two places that must not diverge: the last signature
 * (`signRikmaStake`) and the silence clock (`/api/timegrama` → decision). Both
 * call `applyStandingStake`, which writes exactly the standing round:
 *
 *   1. re-checks "no cycles" — a stake proposed in the other direction may have
 *      matured meanwhile;
 *   2. records the resource on the host as a `Rikmash` owned by the partner
 *      rikma (`owner_project`) and by no person, so `memberShares` credits the
 *      rikma's row and nobody's personal share;
 *   3. turns the stake `active` and closes the decision and its clock.
 */
import { dateField, enumField, fields, gqlStr, numField, run, strField, type Exec } from '$lib/server/archive/gql.js';
import { wouldCreateCycle } from '$lib/stake/stakeGraph';
import { STAKE_KINDS, stakeValue } from '$lib/stake/terms';
import type { StakeDecision } from './decision';
import { standingOf } from './decision';
import { loadStakeEdges } from './graph';

export type AppliedStake = { stakeId: string; rikmashId: string | null; total: number; ordern: number };

export class StakeCycleError extends Error {
  constructor() {
    super('This stake would make the two rikmas hold shares in each other');
    this.name = 'StakeCycleError';
  }
}

export async function applyStandingStake(exec: Exec, decision: StakeDecision): Promise<AppliedStake> {
  if (!decision.stakeId) throw new Error(`Decision ${decision.decisionId} has no stake row`);
  const { round } = standingOf(decision);

  const edges = (await loadStakeEdges(exec, [decision.hostId], 'hostsOf')).filter(
    (e) => !(String(e.host) === decision.hostId && String(e.partner) === decision.partnerId)
  );
  if (wouldCreateCycle(edges, decision.hostId, decision.partnerId)) throw new StakeCycleError();

  const nowISO = new Date().toISOString();
  const total = Math.round(stakeValue(round) * 100) / 100;

  const created = await run(
    exec,
    `mutation { createRikmash(data: { ${fields(
      strField('name', round.name),
      strField('spnot', round.descrip),
      enumField('kindOf', round.kindOf, STAKE_KINDS),
      numField('price', round.price),
      numField('agprice', round.price),
      numField('hm', round.hm),
      numField('total', total),
      dateField('sqadualed', round.start),
      dateField('sqadualef', round.end),
      strField('project', decision.hostId),
      strField('owner_project', decision.partnerId),
      dateField('publishedAt', nowISO)
    )} }) { data { id } } }`,
    'applyStandingStake:rikmash'
  );
  const rikmashId = created?.createRikmash?.data?.id ? String(created.createRikmash.data.id) : null;

  await run(
    exec,
    `mutation { updateRikmaStake(id: ${gqlStr(decision.stakeId)}, data: { status: active, ${dateField('startedAt', nowISO)} }) { data { id } } }`,
    'applyStandingStake:stake'
  );
  await run(
    exec,
    `mutation { updateDecision(id: ${gqlStr(decision.decisionId)}, data: { archived: true }) { data { id } } }`,
    'applyStandingStake:decision'
  );
  if (decision.timegramaId && !decision.timegramaDone) {
    await run(
      exec,
      `mutation { updateTimegrama(id: ${gqlStr(decision.timegramaId)}, data: { done: true }) { data { id } } }`,
      'applyStandingStake:timegrama'
    ).catch((e) => console.warn('[stake] marking timegrama done failed (non-fatal):', e));
  }

  return { stakeId: decision.stakeId, rikmashId, total, ordern: round.ordern };
}
