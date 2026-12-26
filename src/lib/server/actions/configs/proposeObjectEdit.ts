/**
 * Action: proposeObjectEdit (PLAN_OBJECT_ARCHIVAL — phase 1).
 *
 * The other half of the same machinery: changing an object's terms after it
 * exists — the mission owner adding hours or updating the hourly value, a
 * member correcting a resource's price. Same Decision, same votes, same clock;
 * only the round's `mode` differs (`keep` instead of `archive`), which is why
 * a negotiation can move a proposal between the two without changing anything
 * structural.
 *
 * This also closes the half-built `Decision.moreHours` / `newHours` pair that
 * has been sitting unused in the schema.
 */

import { quorumIds } from '$lib/server/stake/quorum';
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { restimeLabel } from './actionUtils.js';
import { applyObjectChange, type StandingRound } from '$lib/server/archive/apply.js';
import { openObjectChangeDecision } from '$lib/server/archive/decision.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { shiftsEnabled } from '$lib/server/shifts/mode.js';
import { fetchTarget, TARGET_KINDS, type TargetKind } from '$lib/server/archive/targets.js';
import { loadMissionDeal, loadProductDeals, notifyDealClientsOfEdit, notifyDealClientsOfRecipe, signersFromProductDeals, syncDealLine } from '$lib/server/sheirut/dealEdit.js';
import { raisesPart } from '$lib/sheirut/dealEdit.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';
import { objectScope } from '../../realtime/objectScope.js';
import { rateFlushScopes } from '../../timers/flushRateChange.js';
import { ActionError } from '../errors.js';
import { noticeSubject } from '$lib/notices/links';
import { parseVariantTerms, variantTermsLive, variantTermsSummary } from '$lib/server/archive/variantTerms.js';
import { bomTermsLive, bomTermsSummary, parseBomTerms } from '$lib/server/archive/bomTerms.js';
import { bomAssignees } from '$lib/shop/bomEditor.js';

const KIND_OFS = ['total', 'monthly', 'yearly', 'perUnit', 'rent', 'unlimited', 'daily'];

/** Only the fields a round can carry; anything else is silently ignored. */
/**
 * The shift terms a round may carry, and only on the object they belong to
 * (PLAN_SHIFTS §3.8, §13.6): the per-cycle commitment on a mission in
 * progress, the headcount on an open mission. Nothing while SHIFTS is off —
 * the fields do not exist in Strapi until the shift schema is deployed.
 */
function shiftTerms(values: Record<string, any>, targetKind: string): Partial<StandingRound> {
  if (!shiftsEnabled()) return {};
  const int = (v: unknown, min: number) =>
    v == null || v === '' || !Number.isFinite(Number(v)) ? null : Math.max(min, Math.floor(Number(v)));
  if (targetKind === 'missionInProgress') {
    const shiftsMin = int(values.shiftsMin, 0);
    let shiftsMax = int(values.shiftsMax, 0);
    if (shiftsMin != null && shiftsMax != null && shiftsMax < shiftsMin) shiftsMax = shiftsMin;
    return { shiftsMin, shiftsMax };
  }
  if (targetKind === 'openMission') return { howMany: int(values.howMany ?? values.howMeny, 1) };
  return {};
}

function buildRound(values: Record<string, any>, why: string): StandingRound {
  const num = (v: unknown) => (v == null || v === '' ? null : Number(v));
  const kindOf = values.kindOf && KIND_OFS.includes(String(values.kindOf)) ? String(values.kindOf) : null;
  return {
    ordern: 1,
    mode: 'keep',
    why: why || null,
    name: values.name != null ? String(values.name) : null,
    descrip: values.descrip != null ? String(values.descrip) : null,
    hm: num(values.hm ?? values.noofhours ?? values.hours),
    price: num(values.price ?? values.perhour),
    kindOf,
    sqadualed: values.sqadualed ? String(values.sqadualed) : null,
    sqadualedf: values.sqadualedf ? String(values.sqadualedf) : null,
  };
}

function hasAnyChange(round: StandingRound): boolean {
  if (round.variants?.length || round.bom?.length) return true;
  return [
    round.name, round.descrip, round.hm, round.price, round.kindOf, round.sqadualed, round.sqadualedf,
    round.shiftsMin, round.shiftsMax, round.howMany,
  ].some(
    (v) => v != null && v !== '',
  );
}

const handler: ActionExecutionHandler = async (params, context, { notifier, strapi }) => {
  const targetKind = String(params.targetKind ?? '') as TargetKind;
  const targetId = String(params.targetId ?? '');
  const why = params.why ? String(params.why).trim() : '';
  const values = (params.newValues ?? {}) as Record<string, any>;

  if (!TARGET_KINDS.includes(targetKind)) throw new Error(`Unknown targetKind "${targetKind}"`);
  if (!targetId) throw new Error('targetId is required');

  const exec = execFromContext(context);
  const userId = String(context.userId);

  const target = await fetchTarget(exec, targetKind, targetId);
  if (!target) throw new Error(`${targetKind} ${targetId} not found`);

  if (target.lifecycle === 'archived') throw new Error('This object is archived');
  if (target.openDecisionIds.length > 0) {
    throw new Error('There is already an open proposal on this object - respond to it instead');
  }
  if (target.projectId && !target.memberIds.includes(userId)) {
    throw new Error('Only a member of the rikma may propose changes to its objects');
  }

  const round: StandingRound = { ...buildRound(values, why), ...shiftTerms(values, targetKind) };

  // A product's variant terms — new variants, moved variant prices
  // (PLAN_SHOP_CUSTOMER_EXPERIENCE §4 principle 6, $lib/server/archive/variantTerms).
  // Refused, not dropped, while `negoarch.variants` is not deployed: a vote
  // on a price that silently vanished from the round would be worse than none.
  const variantTerms = targetKind === 'matanot' ? parseVariantTerms(values.variants) : [];
  if (variantTerms.length) {
    if (!(await variantTermsLive(exec))) {
      throw new ActionError('VARIANT_TERMS_NOT_READY', 'Variant prices cannot be proposed until the schema is deployed');
    }
    round.variants = variantTerms;
    // The lev card shows the reason — a partner asked to approve a price has to see it.
    const summary = variantTermsSummary(variantTerms, 'he');
    round.why = [why, summary].filter(Boolean).join('\n');
  }

  // What the product is made of (PLAN_PRODUCT_FORM_UNIFIED, phase 3), refused
  // the same way until `negoarch.bom` is deployed.
  const bomTerms = targetKind === 'matanot' ? parseBomTerms(values.bom) : [];
  if (bomTerms.length) {
    if (!(await bomTermsLive(exec))) {
      throw new ActionError('BOM_TERMS_NOT_READY', 'A product recipe cannot be proposed until the schema is deployed');
    }
    round.bom = bomTerms;
    round.why = [round.why, bomTermsSummary(bomTerms, 'he')].filter(Boolean).join('\n');
  }
  if (!hasAnyChange(round)) throw new Error('Nothing to change - send at least one new value');

  // "Nobody to ask" counts partner rikmas' members too (PLAN_RIKMA_AS_PARTNER §2.1).
  const quorum = await quorumIds(exec, target.projectId, target.memberIds, 'editObject');
  const otherMembers = quorum.filter((id) => id !== userId);

  // A part of a customer's deal: a version that costs her more than she agreed waits for
  // her signature too, and whatever is applied, the deal follows (C-14,
  // $lib/server/sheirut/dealEdit). Her silence is not her yes.
  const run = (qid: string, vars: Record<string, unknown>) => strapi.execute(qid, vars, context.jwt, context.fetch);
  const deal = target.kind === 'missionInProgress' ? await loadMissionDeal(run, target.id) : null;
  // On a fixed price nobody besides the rikma signs (clientIds is empty there, P3).
  const needsCustomer = !!deal && deal.clientIds.length > 0 && raisesPart(round, deal);

  // More work on a wish product is more on its customer's bill: she signs that too.
  const recipeSigners = bomTerms.length && target.projectId ? signersFromProductDeals(run, await loadProductDeals(run, targetId), target.name) : null;
  const recipeNeedsCustomer = !!recipeSigners && recipeSigners.needed(round as any);

  // A rikma of one is unanimous by definition — unless the customer has to sign.
  if (otherMembers.length === 0 && !needsCustomer && !recipeNeedsCustomer) {
    const result = await applyObjectChange(exec, {
      target,
      round,
      scope: 'archive',
      why: why || null,
      actorId: userId,
      fetchFn: context.fetch,
    });
    if (recipeSigners?.onApplied) {
      await recipeSigners.onApplied(round as any).catch((e: unknown) =>
        console.error('[proposeObjectEdit] applied, but the deals did not follow:', e),
      );
    }
    if (deal) {
      await syncDealLine(run, deal, round).catch((e: unknown) =>
        console.error('[proposeObjectEdit] applied, but the deal did not follow:', e),
      );
    }
    return {
      data: { ...result, projectId: target.projectId, immediate: true, decisionId: null },
      updateStrategy: { type: 'fullRefresh' as const },
    };
  }

  const opened = await openObjectChangeDecision(exec, {
    kind: 'editObject',
    target,
    round,
    scope: 'archive',
    source: 'user',
    why: round.why || null,
    initiatorId: userId,
    decisionName: `עדכון: ${target.name}`,
  });

  // An edit leaves the object's lifecycle alone: `archiveProposed` means
  // "someone proposed removing this", and a new name or price is not that.
  // The open `editObject` Decision is what marks the proposal (and blocks a
  // second one, via `target.openDecisionIds`); applying it writes `active`.
  // An object an older version of this action left on `archiveProposed` heals
  // the same way, when its edit is applied.

  if (deal && needsCustomer) await notifyDealClientsOfEdit(notifier, context, deal, round);
  if (recipeSigners && recipeNeedsCustomer) await notifyDealClientsOfRecipe(notifier, context, recipeSigners, round.bom ?? []);

  // Whoever this version puts work on is asked differently: their silence does not count.
  const owners = bomAssignees(round.bom).filter((id) => id !== userId);

  // Only the customer may be left to sign — an empty list would fall back to
  // the whole rikma (N4).
  const silentMembers = otherMembers.filter((id) => !owners.includes(id));
  if (notifier && target.projectId && owners.length) {
    notifier
      .notify(
        {
          recipients: { type: 'specificUsers', config: { userIdsParam: 'recipients' } },
          templates: {
            title: { he: `הצעה אליך: לקחת חלק ב"${target.name}"`, en: `You were proposed for part of "${target.name}"` },
            body: {
              he: `${round.why || ''} - זה לא יוחל בלי אישור מפורש שלך, ושתיקה לא נחשבת הסכמה. אפשר לאשר הכול, או לאשר את העבודה בלי שתהיה עליך.`,
              en: `${round.why || ''} - This does not apply without your explicit approval; silence is not consent. Approve it all, or keep the work without it being yours.`,
            },
          },
          intent: 'consent',
          subject: () => noticeSubject('decision', opened.decisionId, target.projectId, 'archObject'),
          subjectText: 'before',
          metadata: { type: 'voteUpdate', url: `/moach/${target.projectId}/sales/manage/products/${target.id}`, priority: 'high' },
        },
        { recipients: owners, projectId: target.projectId },
        { projectId: target.projectId, decisionId: opened.decisionId },
        context,
      )
      .catch((e: unknown) => console.warn('[proposeObjectEdit] owner notification failed:', e));
  }

  if (notifier && target.projectId && silentMembers.length) {
    notifier
      .notify(
        {
          recipients: { type: 'specificUsers', config: { userIdsParam: 'recipients' } },
          templates: {
            title: {
              he: `הצעה לעדכון: ${target.name}`,
              en: `Proposed change: ${target.name}`,
            },
            body: {
              he: `${round.why || 'ללא נימוק'} -האובייקט נשאר, רק הפרטים משתנים. אפשר לאשר, להציע נוסחה אחרת או לפתוח שיחה.`,
              en: `${[why, round.variants?.length ? variantTermsSummary(round.variants, 'en') : '', round.bom?.length ? bomTermsSummary(round.bom, 'en') : ''].filter(Boolean).join('\n') || 'No reason given'} -the object stays, only its terms change. Approve, propose different terms, or open a discussion. No response within ${restimeLabel(target.projectRestime, 'en')} approves it.`,
            },
          },
          // Silence approves it — every member has to hear that the clock is running.
          intent: 'consent',
          subject: () => noticeSubject('decision', opened.decisionId, target.projectId, 'archObject'),
          // The reason is this proposal's own.
          subjectText: 'before',
          metadata: {
            type: 'voteUpdate',
            url: `/moach/${target.projectId}/votes/decision/${opened.decisionId}`,
            priority: 'high',
          },
        },
        { recipients: silentMembers, projectId: target.projectId },
        { projectId: target.projectId, decisionId: opened.decisionId },
        context,
      )
      .catch((e: unknown) => console.warn('[proposeObjectEdit] notification failed:', e));
  }

  return {
    data: {
      projectId: target.projectId,
      decisionId: opened.decisionId,
      timegramaId: opened.timegramaId,
      deadline: opened.deadline,
      targetKind,
      targetId,
      immediate: false,
    },
    updateStrategy: { type: 'fullRefresh' as const },
  };
};

export const proposeObjectEditConfig: ActionConfig = {
  key: 'proposeObjectEdit',
  description:
    'Propose changing the terms of an existing rikma object (hours, hourly value, name, description, dates). Opens an editObject Decision unless the rikma has a single member, in which case it applies immediately.',
  graphqlOperation: handler,

  paramSchema: {
    targetKind: { type: 'string', required: true, description: 'openMission | missionInProgress | openResource | resourceInProgress | matanot' },
    targetId: { type: 'string', required: true, description: 'Id of the object' },
    newValues: { type: 'object', required: true, description: 'Proposed values: { name, descrip, hm, price, kindOf, sqadualed, sqadualedf }; on a product also `variants` (new variants / variant prices, $lib/shop/variantEditor VariantTerm[]) and `bom` (recipe lines, $lib/shop/bomEditor BomTerm[])' },
    why: { type: 'string', required: false, description: 'Why the change is proposed' },
  },

  authRules: [{ type: 'jwt', errorMessage: 'Must be logged in to propose a change' }],

  updateStrategy: { type: 'fullRefresh' },

  realtime: {
    scopes: (p, r) =>
      scopeList([
        scope('project', r?.data?.projectId),
        decisionScope('decision', r?.data?.decisionId),
        objectScope(p.targetKind, p.targetId),
        // A new hourly value applied on the spot closed the owner's timer.
        ...rateFlushScopes(r?.data?.rateFlush),
      ]),
  },
};
