/**
 * Action Configuration: Vote on Resource Application (Maap)
 *
 * Handles agree (YES) and decline (NO) votes on a resource application (Maap/weget).
 *
 * Server-authoritative logic:
 *  1. Fetches the Maap from DB — gets current vots array + all data needed for Rikmash creation
 *     (sp, open_mashaabim relations)
 *  2. Fetches project members to determine quorum
 *  3. Strips any existing vote by this user (handles vote changes cleanly)
 *  4. Appends the new vote
 *  5. On full YES (all members voted YES):
 *       → creates Rikmash + archives Maap + marks Sp.panui = false  (inline combined mutation)
 *     On NO vote:
 *       → saves updated vots (no archive — a single NO just logs disagreement)
 *
 * Client only needs to send: { askId, projectId, what, why? }
 */

import { quorumIds } from '$lib/server/stake/quorum';
import { noticeSubject } from '$lib/notices/links';
import type { ActionConfig, ActionContext, ActionExecutionHandler } from '../types.js';
import { voteIntent } from '../../notifications/intent.js';
import { STRAPI_URL } from '$lib/server/strapiUrl.js';
import { gqlString } from './actionUtils.js';
import { settleCycleMaap } from '$lib/server/recurring/settleCycleMaap';
import { receiptValueOf } from '$lib/server/fulfillment/stock';
import { applicationTerms, resourceValue } from '$lib/resources/value';
import { bestEffort } from '$lib/server/resources/bookingStore.js';
import { openGrantBooking } from '$lib/server/resources/grantBooking.js';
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

const voteOnMaapHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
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

  const sp = attrs.sp?.data;
  const om = attrs.open_mashaabim?.data;

  if (!sp) throw new Error(`Maap ${askId} has no associated Sp - cannot proceed`);
  // om (open_mashaabim) is optional: some Maaps come from Pmash/Sherut flows and have no om.
  // If present → full Rikmash with om data.
  // If absent but sp present → Rikmash with Sp+Maap data only (no open_mashaabim link).

  const spId: string = sp.id;

  // Fields from Sp
  const applicantId: string = String(sp.attributes?.users_permissions_user?.data?.id ?? '');

  // What the resource is worth, on every vote and not only the last one: each yes is
  // a yes on this number. om (open_mashaabim) is absent on a member's own proposal;
  // its terms are then on the pmash the rikma voted on.
  const pmashAttrs = attrs.pmash?.data?.attributes;
  const omAttrs = om?.attributes ?? pmashAttrs ?? {};
  const agreed = applicationTerms({ sp: sp.attributes, open: om?.attributes, pmash: pmashAttrs });
  const kindOf: string = agreed.kindOf ?? 'total';
  const hm: number = agreed.units;
  const sqadualed: string | undefined = agreed.start ?? undefined;
  const sqadualedf: string | undefined = agreed.end ?? undefined;
  const agprice = agreed.price;
  const total = resourceValue(agreed);
  const terms = {
    holder: applicantId,
    value: total,
    ...(kindOf === 'perUnit' ? { units: hm, price: agprice } : {})
  };

  // 2. Fetch project members for quorum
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

  // 3. Build updated vots array (deduplicated — strip any prior vote by this user)
  const existingVots: any[] = attrs.vots ?? [];
  const strUserId = String(context.userId);

  const previousVotes = existingVots
    .filter((v: any) => {
      const uid =
        v.users_permissions_user?.data?.id ??
        v.users_permissions_user?.id ??
        v.users_permissions_user;
      return String(uid) !== strUserId;
    })
    .map(normalizeVote);

  const newVote: Record<string, any> = {
    what: Boolean(what),
    users_permissions_user: strUserId,
  };
  if (why) newVote.why = why;

  const allVots = [...previousVotes, newVote];

  // Vote in Strapi-nested shape for the wegets store (processWeget recomputes counts).
  const strapiVote: Record<string, any> = {
    what: Boolean(what),
    users_permissions_user: { data: { id: strUserId } },
    ide: parseInt(strUserId, 10),
    zman: now.toISOString(),
  };
  if (why) strapiVote.why = why;

  // 4. Check YES consensus: all project members voted YES
  if (what === true) {
    const yesCount = allVots.filter(
      (v) => v.what === true && memberIds.includes(String(v.users_permissions_user)),
    ).length;

    if (yesCount >= totalMembers && totalMembers > 0) {
      // ── Full YES consensus: create Rikmash + archive Maap + mark Sp.panui=false ──────
      // om (open_mashaabim) may be absent on Maaps created from Pmash/Sherut flows;
      // in that case we fall back to Sp data + Maap name. No om = no open_mashaabim link.

      const price: number = omAttrs.price ?? 0;
      const spnot: string = omAttrs.spnot ?? '';
      // Prefer om.name; fall back to the Maap's own name field
      const missionBName: string = (omAttrs.name ?? attrs.name ?? '') as string;

      const strapiUrl = STRAPI_URL;
      const graphqlUrl = `${strapiUrl}/graphql`;
      const headers = {
        Authorization: `bearer ${context.jwt}`,
        'Content-Type': 'application/json',
      };

      // Serialise vots for inline GraphQL
      const votsStr = allVots
        .map((v) => {
          const parts = [`what:${v.what}`, `users_permissions_user:${parseInt(String(v.users_permissions_user), 10)}`];
          if (v.why) parts.push(`why:${gqlString(v.why)}`);
          return `{${parts.join(' ')}}`;
        })
        .join(',');

      // Optional fragments — omit fields that have no data
      const openMidFrag = om ? `open_mashaabim: "${om.id}",` : '';
      const sqadualedFrag = sqadualed
        ? `sqadualed: "${new Date(sqadualed).toISOString()}",`
        : '';
      // Rikmash uses "sqadualef" (end date field name, without trailing 'd')
      const sqadualefFrag = sqadualedf
        ? `sqadualef: "${new Date(sqadualedf).toISOString()}",`
        : '';

      const combinedMutation = `mutation {
        createRikmash(data: {
          publishedAt: "${now.toISOString()}",
          total: ${total},
          name: ${gqlString(missionBName)},
          kindOf: ${kindOf},
          price: ${price},
          agprice: ${agprice},
          project: "${projectId}",
          hm: ${hm},
          ${openMidFrag}
          spnot: ${gqlString(spnot)},
          maaps: ["${askId}"],
          users_permissions_user: "${applicantId}",
          sp: "${spId}",
          ${sqadualedFrag}
          ${sqadualefFrag}
        }) { data { id } }

        updateMaap(id: "${askId}", data: {
          archived: true,
          vots: [${votsStr}]
        }) { data { id } }

        updateSp(id: "${spId}", data: { panui: false }) { data { id } }
      }`;

      const res = await context.fetch(graphqlUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ query: combinedMutation }),
      });
      const responseData = await res.json();

      if (responseData.errors) {
        throw new Error(`voteOnMaap consensus mutation failed: ${JSON.stringify(responseData.errors)}`);
      }

      const rikmashId = responseData.data?.createRikmash?.data?.id;

      // Record the grant on the booking ledger, and let `syncPanui` rewrite the
      // flag the mutation above just forced to false. The blunt `panui: false`
      // is what makes a lent resource vanish forever today: nothing sets it
      // back, and it is wrong from the start for a pool that still has units
      // and for anything `unlimited`. Best-effort — a consensus that people
      // reached must never fail over a calendar row.
      await bestEffort('voteOnMaapConsensus', () =>
        openGrantBooking(execFromContext(context), {
          spId,
          projectId,
          openMashaabimId: om?.id ?? null,
          maapId: askId,
          rikmashId: rikmashId ?? null,
          ownerId: applicantId || null,
          note: missionBName,
          terms: { kindOf, sqadualed, sqadualedf, hm },
        })
      );

      // Consensus archives the Maap and creates a Rikmash — refresh everywhere.
      return {
        data: {
          askId,
          rikmashId,
          consensus: true,
          terms,
        },
        updateStrategy: { type: 'fullRefresh' },
      };
    }
  }

  // ── No full YES consensus (or this is a NO vote) — save updated vots ──────
  await strapi.execute('153addVoteToMaap', { id: askId, vots: allVots }, context.jwt, context.fetch);

  // Regular vote: broadcast the single new vote for live count updates everywhere.
  return {
    data: { id: askId, newVote: strapiVote, consensus: false, terms },
    updateStrategy: { type: 'partialUpdate', config: { dataKeys: ['wegets'] } },
  };
};

export const voteOnMaapConfig: ActionConfig = {
  key: 'voteOnMaap',
  description:
    'Vote on a resource application (Maap/weget). YES with full project-member quorum creates Rikmash + archives Maap + marks Sp.panui=false. NO votes are recorded. Server fetches all data from DB - client only sends askId + projectId + what (+ optional why).',
  graphqlOperation: voteOnMaapHandler,

  paramSchema: {
    askId: { type: 'string', required: true, description: 'ID of the Maap record' },
    projectId: { type: 'string', required: true, description: 'Project ID' },
    what: { type: 'boolean', required: true, description: 'true = agree, false = decline' },
    why: { type: 'string', required: false, description: 'Optional decline reason' },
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
    intent: voteIntent,
    subject: (p) => noticeSubject('maap', p.askId, p.projectId),
    metadata: { type: 'maapVote', url: '/moach/{{projectId}}/votes' },
  },

  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p) =>
      scopeList([scope('project', p.projectId), decisionScope('maap', p.askId)]),
  },
};
