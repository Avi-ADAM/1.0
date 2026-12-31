/**
 * Action Configuration: Vote on a resource of a rikma (Maap/weget)
 *
 * Two kinds of maap, one yes:
 *  - a one-off resource on its way: a yes to the version of what arrived that is on the
 *    table (`$lib/server/resources/delivery`). There is no "no": whoever saw something
 *    else says what did arrive (`proposeDelivery`), and before the giver said they brought
 *    it there is nothing to approve.
 *  - a month of a recurring resource (`handleCycleMaapVote`).
 *
 * Client only needs to send: { askId, projectId, what, why?, order? }
 */

import { quorumIds } from '$lib/server/stake/quorum';
import { noticeSubject } from '$lib/notices/links';
import type { ActionConfig, ActionContext, ActionExecutionHandler } from '../types.js';
import { voteIntent } from '../../notifications/intent.js';
import { ActionError } from '../errors.js';
import { settleCycleMaap } from '$lib/server/recurring/settleCycleMaap';
import { receiptValueOf } from '$lib/server/fulfillment/stock';
import { signVersion } from '$lib/server/resources/delivery';
import { deliveryDeps, settledNotice, tellDelivery } from '$lib/server/resources/deliveryNotices';
import { execFromContext } from '$lib/server/archive/exec.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';

function normalizeVote(v: any): Record<string, any> {
  const uid =
    v.users_permissions_user?.data?.id ??
    v.users_permissions_user?.id ??
    v.users_permissions_user;
  const row: Record<string, any> = {
    what: Boolean(v.what),
    users_permissions_user: String(uid),
  };
  if (v.why) row.why = v.why;
  return row;
}

async function runAction(key: string, params: Record<string, any>, context: ActionContext) {
  const { actionService } = await import('$lib/server/actions/index.js');
  return actionService.executeAction(key, params, context);
}

/**
 * Vote on a recurring monthly cycle Maap.
 *
 * Each month /api/monthi opens a cycle Maap (linked to a mashabetahalich engine)
 * pre-filled with the planned amount. The responsible user confirms / edits the
 * real amount (passed as `amount`), which counts as their YES vote. On full
 * project consensus the spend is appended as a delivery line on the engine's
 * Rikmash (created on the first cycle) and the cycle Maap is archived.
 */
async function handleCycleMaapVote(
  strapi: any,
  context: any,
  args: {
    askId: string;
    projectId: string;
    what: boolean;
    why?: string;
    amount?: number;
    attrs: any;
    mashab: any;
    now: Date;
  },
) {
  const { askId, projectId, what, why, amount, attrs, mashab, now } = args;
  const mashId = String(mashab.id);
  const mashAttrs = mashab.attributes ?? {};
  const responsibleId = String(mashAttrs.users_permissions_user?.data?.id ?? '');

  // Two-card model: the responsible user reports the actual monthly spend, and
  // only then can the rest of the project approve that specific month.
  // `quantityDelivered == null` ⇒ not reported yet (the engine's pricePerUnit is
  // a planned preview only). Reject any non-responsible vote until it's reported.
  const meId = String(context.userId);
  const isResponsible = meId === responsibleId;
  // Only the responsible member reports. Anyone else changes the figure with a counter.
  const hasAmount = isResponsible && amount != null && !Number.isNaN(amount);
  const alreadyReported = attrs.quantityDelivered != null;
  if (!isResponsible && !alreadyReported) {
    return {
      data: { askId, consensus: false, awaitingReport: true },
      updateStrategy: { type: 'none' },
    };
  }

  // Resolve the spend amount: explicit > already-stored > planned price.
  const spend: number = hasAmount
    ? (amount as number)
    : attrs.quantityDelivered ?? mashAttrs.pricePerUnit ?? 0;

  // Members & quorum
  const projectRes = await strapi.execute('3projectJSONQue', { pid: projectId }, context.jwt, context.fetch);
  const members = projectRes?.data?.project?.data?.attributes?.user_1s?.data ?? [];
  // Partner rikmas' members sign this too (PLAN_RIKMA_AS_PARTNER §2.1).
  const memberIds: string[] = await quorumIds(
    execFromContext(context),
    projectId,
    members.map((m: any) => String(m.id)),
    'maap',
  );
  if (!memberIds.includes(String(context.userId))) {
    throw new Error('Only a signer of this rikma may vote on this resource application');
  }
  const totalMembers = memberIds.length;

  // Vote rounds: a counter-offer (submitNegoMaap) casts the negotiator's vote at
  // order+1, so the highest order is the current round. Consensus is judged only
  // on votes at that round — a counter-offer forces everyone to re-approve.
  const existingVots: any[] = attrs.vots ?? [];
  const orderon: number = existingVots.reduce(
    (mx: number, v: any) => Math.max(mx, v.order ?? 0),
    0,
  );
  const strUserId = String(context.userId);

  // A round is one number. Correcting a figure someone already said yes to is a new
  // version, or their yes would settle an amount they never saw.
  const signedByOthers = existingVots.some(
    (v: any) =>
      v.what === true &&
      (v.order ?? 0) === orderon &&
      normalizeVote(v).users_permissions_user !== strUserId,
  );
  if (what === true && hasAmount && alreadyReported && spend !== Number(attrs.quantityDelivered) && signedByOthers) {
    const countered = await runAction('submitNegoMaap', { askId, projectId, newAmount: spend }, context);
    if (!countered.success) throw new Error(countered.error?.message ?? 'The corrected amount was not recorded');
    return { data: { ...countered.data, askId, consensus: false }, updateStrategy: { type: 'fullRefresh' } };
  }

  // Keep votes from prior rounds + this round's votes by other users.
  const previousVotes = existingVots
    .filter((v: any) => {
      const uid =
        v.users_permissions_user?.data?.id ??
        v.users_permissions_user?.id ??
        v.users_permissions_user;
      return !(String(uid) === strUserId && (v.order ?? 0) === orderon);
    })
    .map((v: any) => {
      const row = normalizeVote(v);
      row.order = v.order ?? 0;
      return row;
    });
  const newVote: Record<string, any> = {
    what: Boolean(what),
    users_permissions_user: strUserId,
    order: orderon,
    ide: parseInt(strUserId, 10),
    zman: now.toISOString(),
  };
  if (why) newVote.why = why;
  const allVots = [...previousVotes, newVote];

  const yesCount = allVots.filter(
    (v) =>
      v.what === true &&
      (v.order ?? 0) === orderon &&
      memberIds.includes(String(v.users_permissions_user)),
  ).length;
  const consensus = what === true && totalMembers > 0 && yesCount >= totalMembers;
  const timegramaId: string | null = attrs.timegrama?.data?.id ?? null;

  // A supply portion (receiveStock, PLAN_SHOP_OPERATIONS A3): the shelf grows
  // by the units, the giver's Rikmash by their value.
  const receipt = await receiptValueOf(
    (qid, vars) => strapi.execute(qid, vars, context.jwt, context.fetch),
    String(askId),
    Number(spend),
    mashAttrs.pricePerUnit
  );
  // What this vote stands behind, for the voter's device to sign
  // ($lib/consent/specs/valueTerms).
  const terms = {
    holder: responsibleId,
    value: receipt ? receipt.value : spend,
    ...(receipt ? { units: spend, price: receipt.unitPrice } : {})
  };

  if (!consensus) {
    const data: Record<string, any> = { vots: allVots };
    // Mark the cycle as reported once the responsible user weighs in (with an
    // explicit amount, or the planned default), which opens approval to members.
    if (hasAmount || isResponsible) data.quantityDelivered = spend;
    await strapi.execute('mrUpdateCycleMaap', { id: askId, data }, context.jwt, context.fetch);
    return {
      // The responsible member's first report is what the rest of the rikma
      // now has to approve — the month's round opens here.
      data: { askId, consensus: false, opensRound: !alreadyReported, order: orderon, terms },
      updateStrategy: { type: 'partialUpdate', config: { dataKeys: ['wegets'] } },
    };
  }

  // ── Consensus: archive the month's spend as a delivery on the Rikmash ──────
  // Shared with the restime maturation in the timegrama finalizer so a month
  // settled by signature and one settled by silence cannot differ.
  const { rikmashId } = await settleCycleMaap(
    strapi,
    { jwt: context.jwt, fetch: context.fetch },
    {
      maapId: askId,
      projectId,
      mashId,
      mashAttrs,
      maapName: attrs.name,
      cycleIndex: attrs.cycleIndex ?? 1,
      spend,
      ...(receipt ? { value: receipt.value, note: receipt.note } : {}),
      vots: allVots,
      confirmedBy: strUserId,
      timegramaId,
      now
    }
  );

  return { data: { askId, rikmashId, consensus: true, order: orderon, terms }, updateStrategy: { type: 'fullRefresh' } };
}

const voteOnMaapHandler: ActionExecutionHandler = async (params, context, { strapi, notifier }) => {
  const { askId, projectId, what, why, amount } = params;

  const now = new Date();

  // 1. Fetch Maap from DB — get vots + all fields needed for Rikmash creation
  const maapRes = await strapi.execute('151getMaapForVote', { id: askId }, context.jwt, context.fetch);
  const maapData = maapRes?.data?.maap?.data;
  if (!maapData) throw new Error(`Maap ${askId} not found`);
  const attrs = maapData.attributes;

  // ── Recurring cycle Maap: a monthly spend awaiting confirmation. Archive the
  //    confirmed amount as a delivery line on the engine's Rikmash. ──────────
  const mashab = attrs.mashabetahalich?.data;
  if (mashab) {
    return handleCycleMaapVote(strapi, context, {
      askId: String(askId),
      projectId: String(projectId),
      what: Boolean(what),
      why,
      amount: amount != null ? Number(amount) : undefined,
      attrs,
      mashab,
      now,
    });
  }

  if (what !== true) {
    throw new ActionError('VALIDATION_FAILED', 'What did not arrive as reported is answered with another version (proposeDelivery)');
  }
  const deps = deliveryDeps({ strapi, exec: execFromContext(context), notifier, context });
  const r = await signVersion(deps, {
    maapId: String(askId),
    projectId: String(projectId),
    me: String(context.userId),
    order: params.order,
    why
  });
  if (r.outcome) {
    // The books, the need and the card all moved — refresh everywhere.
    void tellDelivery(notifier, context, r.loaded, settledNotice(r.loaded, r.outcome, false));
    return {
      data: {
        askId,
        rikmashId: r.outcome.rikmashId,
        openMashaabimId: r.outcome.openMashaabimId,
        consensus: true,
        settledNotice: true,
        order: r.order,
        terms: r.terms
      },
      updateStrategy: { type: 'fullRefresh' }
    };
  }
  // Vote in Strapi-nested shape for the wegets store (processWeget recomputes counts).
  const newVote = { ...r.vote, users_permissions_user: { data: { id: String(context.userId) } } };
  return {
    data: { id: askId, newVote, consensus: false, order: r.order, terms: r.terms },
    updateStrategy: { type: 'partialUpdate', config: { dataKeys: ['wegets'] } }
  };
};

export const voteOnMaapConfig: ActionConfig = {
  key: 'voteOnMaap',
  description:
    'Sign what is on the table of a resource: the version of what arrived of a one-off one, or a month of a recurring one. Everyone\'s yes files it. To say otherwise use proposeDelivery (one-off) or submitNegoMaap (recurring).',
  graphqlOperation: voteOnMaapHandler,

  paramSchema: {
    askId: { type: 'string', required: true, description: 'ID of the Maap record' },
    projectId: { type: 'string', required: true, description: 'Project ID' },
    what: { type: 'boolean', required: true, description: 'true = agree. A one-off resource takes only true' },
    why: { type: 'string', required: false, description: 'A word with the vote' },
    order: { type: 'number', required: false, description: 'One-off: the round that was shown; refused when another one stands' },
    amount: { type: 'number', required: false, description: 'For recurring cycle Maaps: the confirmed amount spent this month' },
  },

  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId', orStakeSigner: true },
      errorMessage: 'Must be a project member to vote on a resource application',
    },
  ],

  notification: {
    recipients: {
      type: 'projectMembers',
      config: { projectIdParam: 'projectId', excludeSender: false },
    },
    templates: {
      title: { he: 'הצבעה על בקשת משאב', en: 'Resource application vote' },
      body: { he: 'חבר צוות הצביע על בקשת קבלת משאב', en: 'A team member voted on a resource application' },
    },
    // A plain vote stays on the site; a month's first report asks the rikma to
    // approve it; consensus is an outcome.
    // The one-off resource tells its own outcome, in its own words.
    intent: (p, r) => (r?.data?.settledNotice ? 'ambient' : voteIntent(p, r)),
    subject: (p) => noticeSubject('maap', p.askId, p.projectId),
    metadata: { type: 'maapVote', url: '/moach/{{projectId}}/votes' },
  },

  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p) =>
      scopeList([scope('project', p.projectId), decisionScope('maap', p.askId)]),
  },
};
