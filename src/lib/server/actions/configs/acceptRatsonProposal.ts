/**
 * Accept Ratson Proposal — PLAN_CONCIERGE §5.1
 *
 * The wisher accepts a proposal. This is *not* a deal yet — it opens the
 * existing Sheirutpend consent gate. The proposers must vote in their
 * Sheirutpend; once consensus is reached (simple matanot = 1 member,
 * complex matanot = unanimous of involved members) the existing
 * `createSheirutFromPending` flow creates the actual Sheirut and the
 * BOM activates.
 *
 * Flow:
 *   1. Load proposal (matanot, project, total_price, status).
 *   2. Guard: only proposals in `suggested`/`viewed` can be accepted.
 *   3. Update `ratson_proposal.status_proposal='accepted'` (wisher side).
 *   4. Call `createSheirutpend` mutation directly so the proposer project
 *      members get the standard "new service request" notification.
 *   5. Return both ids; the existing `approveSheirutpend` flow takes over.
 *
 * Out of scope here:
 *   - The 72h expiry sweeper (M5.1 cron `closeRatsonProposalExpired`).
 *   - The post-Sheirut hook that flips the proposal status to its terminal
 *     'fulfilled' marker on `ratson.status_ratson` (handled where Sheirut
 *     is actually created — the boundary lives in createSheirutFromPending).
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { requireOnePayer } from '$lib/server/wish/payers.js';
import { passBuyers } from '$lib/server/wish/buyersSide.js';
import { requestWishMissionConfig } from './requestWishMission.js';
import { openingPrice, plainExcerpt } from '$lib/sheirut/quoteState';
import { loadQuote, postToRequestChat } from '../../sheirut/quote.js';
import { acceptWishOfferConfig } from './acceptWishOffer.js';
import { isTurnOf, proposalPath, standing } from '$lib/wish/proposalRounds.js';
import { coveredVersion } from '$lib/server/wish/proposal.js';
import { assertStandingRound } from '$lib/server/nego/candidacyVote.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

const ACCEPTABLE_FROM_STATUSES = new Set(['suggested', 'viewed']);

const handler: ActionExecutionHandler = async (params, context, util) => {
  const { strapi } = util;
  const { proposalId, note, viaSilence } = params as {
    proposalId: string;
    note?: string;
    /** Set by the silence clock: the wisher stayed silent, so the volunteer's terms are approved by default (C-9). */
    viaSilence?: boolean;
  };
  const auto = viaSilence === true;
  if (!proposalId) throw new Error('proposalId is required');

  const ratsonId = (params as any).ratsonId;
  if (!ratsonId) {
    throw new Error('ratsonId is required (until a single-proposal query is added)');
  }

  // ── 1. Load the proposal via its parent ratson ──────────────────────────

  const ratRes = await strapi.execute(
    '105queryRatsonWithProposals',
    { id: ratsonId },
    context.jwt,
    context.fetch
  );
  const propsNodes = ratRes?.data?.ratsonProposals?.data ?? [];
  const proposal = propsNodes.find((p: any) => String(p.id) === String(proposalId));
  if (!proposal) {
    throw new Error(`Proposal ${proposalId} not found under ratson ${ratsonId}`);
  }

  const pa = proposal.attributes ?? {};
  const currentStatus = pa.status_proposal ?? 'suggested';
  if (!ACCEPTABLE_FROM_STATUSES.has(currentStatus)) {
    throw new Error(`Proposal status '${currentStatus}' cannot transition to 'accepted'`);
  }

  const matanotId = pa.matanot?.data?.id ?? null;
  const projectId = pa.project?.data?.id ?? null;
  const totalPrice = typeof pa.total_price === 'number' ? pa.total_price : 0;

  const ratsonAttrs = ratRes?.data?.ratson?.data?.attributes ?? {};
  const owners = ratsonAttrs.users_permissions_users?.data ?? [];
  const ratsonStart = ratsonAttrs.startDate ?? null;
  const ratsonFinish = ratsonAttrs.finnishDate ?? null;

  if (owners.length === 0) {
    throw new Error('Ratson has no owner - cannot create Sheirutpend');
  }
  const wisherUserId = String(owners[0].id);

  // ── Terms are negotiable (C-9): approving means approving the version on the table
  // `counterRatsonProposal` leaves there. Two shapes of proposal carry no product
  // for the wisher to open a Sheirutpend on — an invitation she authored a slot
  // for, and a volunteer's offer on a published need — and approving *those* is
  // `acceptWishOffer`'s job when it is the provider's move (an invited provider
  // approving; a volunteer approving the wisher's counter) or when the wisher
  // approves an invited provider's counter. Only the volunteer's offer is closed
  // here, by the wisher, below.
  const openMissionRef = pa.open_mission?.data?.id ? String(pa.open_mission.data.id) : null;
  const proposerIds = (pa.proposer_users?.data ?? []).map((u: any) => String(u.id));
  const callerIsProvider = proposerIds.includes(String(context.userId));
  const slotPath = proposalPath({
    kind: pa.kind,
    hasMatanot: !!matanotId,
    hasProject: !!projectId,
    hasOpenMission: !!openMissionRef
  });
  const isSlotProposal = slotPath !== null;
  if (slotPath === 'invite') {
    return (acceptWishOfferConfig.graphqlOperation as ActionExecutionHandler)(params, context, util) as any;
  }
  if (slotPath === 'volunteer' && callerIsProvider) {
    return (acceptWishOfferConfig.graphqlOperation as ActionExecutionHandler)(params, context, util) as any;
  }

  // Authorization sanity: only the wisher (or an owner) can accept on her own ratson.
  if (String(context.userId) !== wisherUserId) {
    throw new Error('Only the ratson owner may accept its proposals');
  }
  // …and only the version the volunteer put on the table: if the wisher countered,
  // she waits for the volunteer's answer rather than approving her own terms.
  let joint = false;
  let made = async () => {};
  if (slotPath !== 'volunteer') {
    await requireOnePayer(strapi, context, String(ratsonId), ratsonAttrs);
  } else {
    const ref = {
      wisherIds: owners.map((o: any) => String(o.id)),
      proposerIds,
      openedBy: 'provider' as const
    };
    const st = standing(ref, pa.ratson_willingness_entry ?? [], coveredVersion(pa).version, ratsonAttrs.terms_digest ?? null);
    assertStandingRound((params as any).expectRound, st.round);
    if (!isTurnOf('wisher', st)) {
      throw new Error(
        st.termsChanged
          ? 'You changed the wish since the volunteer signed - it is their turn to answer the new terms'
          : "You countered the volunteer's terms - it is their turn to answer"
      );
    }
    // Several may pay: it is approved once it is inside what all of them signed.
    const passed = await passBuyers(
      strapi,
      context,
      { ratsonId: String(ratsonId), proposalId: String(proposalId), round: st.round, attrs: ratsonAttrs, proposals: propsNodes },
      { do: 'approve', silent: auto, ...coveredVersion(pa).version }
    );
    if ('held' in passed) return passed.held;
    ({ joint, made } = passed);
  }

  const now = new Date().toISOString();
  const chatForumId = ratsonAttrs.chat_forum?.data?.id ?? null;

  // ── COMMUNITY-VOLUNTEER CASE (PLAN_CONCIERGE M7) ─────────────────────────
  // A volunteer who applied to a community-published open mission (applyToMission
  // concierge path) has no proposer project/matanot — accepting can't open a
  // Sheirutpend. Instead the owner's accept *materialises the BOM slot for this
  // need and binds the volunteer to it*: we author the mission slot on the wish's
  // draft product (reusing requestWishMission), assign the volunteer, mark the
  // proposal accepted, and archive the open mission. The wish then completes via
  // the normal materializeWish flow once all slots are filled.
  const openMissionId = pa.open_mission?.data?.id ? String(pa.open_mission.data.id) : null;
  if (!matanotId && !projectId && openMissionId) {
    const volunteerId = (pa.proposer_users?.data ?? [])[0]?.id
      ? String(pa.proposer_users.data[0].id)
      : null;
    if (!volunteerId) throw new Error('Volunteer proposal has no proposer to assign');

    const coveredMission = (pa.covered_missions ?? [])[0] ?? {};
    const hours = typeof coveredMission.hours === 'number' ? coveredMission.hours : null;
    const price = typeof coveredMission.price === 'number' ? coveredMission.price : totalPrice;

    // Read the open mission for the authoritative name/rate of the published need.
    const omRes = await strapi.execute(
      '51GetOpenMissionById',
      { id: openMissionId },
      context.jwt,
      context.fetch
    );
    const omAttrs = omRes?.data?.openMission?.data?.attributes ?? {};
    const missionName = String(omAttrs.name || 'משימה');
    const ratePerHour =
      typeof omAttrs.perhour === 'number' && omAttrs.perhour > 0
        ? omAttrs.perhour
        : hours && price
          ? price / hours
          : null;

    // 1. Author the unassigned BOM slot on the wish's draft product (no target →
    //    planOnly). Reuses requestWishMission so slot/product/recipe stay identical
    //    to the invite flow.
    const slotOut = await (requestWishMissionConfig.graphqlOperation as ActionExecutionHandler)(
      {
        ratsonId: String(ratsonId),
        name: missionName,
        hours: hours ?? omAttrs.noofhours ?? null,
        ratePerHour,
        descrip: omAttrs.descrip || '',
        label: missionName
      },
      context,
      util
    );
    const recipeMissionId = (slotOut as any)?.data?.recipeMissionId
      ? String((slotOut as any).data.recipeMissionId)
      : null;
    if (!recipeMissionId) throw new Error('Failed to author the BOM slot for the volunteer');

    // 2. Bind the volunteer to the slot (assignedMember → materializeWish picks it up).
    await strapi.execute(
      '143assignRecipeMissionMember',
      { id: recipeMissionId, assignedMember: volunteerId },
      context.jwt,
      context.fetch
    );

    // 3. Mark the proposal accepted. Leave covered_missions as the need's array
    //    index so it keeps rendering under the right plan row (now as 'accepted').
    await strapi.execute(
      '102updateRatsonProposal',
      { id: proposalId, status_proposal: 'accepted' },
      context.jwt,
      context.fetch
    );

    // 4. Archive the open mission so it leaves the community feed.
    try {
      await strapi.execute(
        '73archiveOpenMission',
        { openMid: openMissionId },
        context.jwt,
        context.fetch
      );
    } catch (err) {
      console.warn('[acceptRatsonProposal] archiving open mission failed (non-fatal):', err);
    }

    // 5. Seed the wish chat documenting the acceptance.
    if (chatForumId) {
      try {
        await strapi.execute(
          '1chatsend',
          {
            fid: chatForumId,
            fidn: parseInt(String(chatForumId), 10),
            idL: context.userId,
            da: now,
            mes: auto
              ? `הצעת ההתנדבות למשימה "${missionName}" אושרה אוטומטית - לא נענתה בזמן שנקבע למשאלה.`
              : joint
                ? `הצד המזמין בחר בהצעה למשימה "${missionName}".`
              : note
                ? `בחרתי הצעת התנדבות למשימה "${missionName}". ${note}`
                : `בחרתי הצעת התנדבות למשימה "${missionName}".`
          },
          context.jwt,
          context.fetch
        );
      } catch (err) {
        console.warn('[acceptRatsonProposal] chat seed message failed:', err);
      }
    }

    await made();

    // Notify the chosen volunteer. The action-level config targets the proposer
    // rikma, which a volunteer does not have, so dispatch explicitly. Fire & forget.
    if (util.notifier) {
      util.notifier
        .notify(
          {
            recipients: { type: 'specificUsers', config: { userIdsParam: 'recipientIds' } },
            templates: {
              title: {
                he: 'נבחרת למשימה מתוך משאלה 💗',
                en: 'You were chosen for a wish task 💗',
                ar: 'تم اختيارك لمهمة من أمنية 💗'
              },
              body: {
                he: `נבחרת לבצע את "${missionName}". נמשיך משם להשלמת הדיל.`,
                en: `You were chosen to do "${missionName}". The deal continues from here.`,
                ar: `تم اختيارك لتنفيذ "${missionName}".`
              }
            },
            // About them; nothing waits on their answer.
            intent: 'personal',
            emailTemplate: 'SimpleNuti',
            metadata: { priority: 'high', type: 'ratsonProposal', url: `/concierge/${ratsonId}` }
          },
          params,
          { recipientIds: [volunteerId], data: { proposalId, ratsonId } },
          context
        )
        .catch((e: unknown) =>
          console.warn('[acceptRatsonProposal] volunteer notification failed (non-fatal):', e)
        );
    }

    // When silence chose, the wisher is told what her silence did.
    if (auto && util.notifier) {
      util.notifier
        .notify(
          {
            recipients: { type: 'specificUsers', config: { userIdsParam: 'recipientIds' } },
            templates: {
              title: { he: 'הצעה אושרה בשתיקה', en: 'An offer was approved by silence', ar: 'تمت الموافقة على عرض بالصمت' },
              body: {
                he: `לא השבת להצעת ההתנדבות למשימה "${missionName}" בזמן שנקבע למשאלה, ולכן היא אושרה אוטומטית.`,
                en: `You did not answer a volunteer's offer for "${missionName}" within the pace set for the wish, so it was approved automatically.`,
                ar: `لم تردّوا على عرض متطوّع لمهمة "${missionName}" ضمن الوقت المحدد للأمنية، لذلك تمت الموافقة عليه تلقائياً.`
              }
            },
            intent: 'personal',
            metadata: { priority: 'high', type: 'ratsonProposal', url: `/concierge/${ratsonId}` }
          },
          params,
          { recipientIds: [String(context.userId)], data: { proposalId, ratsonId } },
          context
        )
        .catch((e: unknown) => console.warn('[acceptRatsonProposal] silence notification failed (non-fatal):', e));
    }

    return {
      data: {
        success: true,
        proposalId: String(proposalId),
        ratsonId: String(ratsonId),
        recipeMissionId,
        volunteerId,
        openMissionId,
        statusProposal: 'accepted',
        concierge: true
      },
      // No recipientIds / projectId here: the volunteer was notified above, and
      // the action-level notification (to a proposer rikma) must stay silent.
      updateStrategy: { type: 'none' as const }
    };
  }

  if (!matanotId) {
    throw new Error('Proposal has no matanot - cannot open Sheirutpend (custom_offer flow handled separately in M7)');
  }
  if (!projectId) {
    throw new Error('Proposal has no proposer project - cannot open Sheirutpend');
  }

  // ── 2. Flip status to 'accepted' (wisher side of the gate) ──────────────
  await strapi.execute(
    '102updateRatsonProposal',
    { id: proposalId, status_proposal: 'accepted' },
    context.jwt,
    context.fetch
  );

  // ── 3. Create the Sheirutpend so the proposer side can vote ─────────────
  // A proposal without a price (a product priced by quote) opens at her
  // budget, or open — the shop names it on the request (§6 of
  // PLAN_CONCIERGE_LOCAL_PROVIDERS).
  const requestPrice = openingPrice({
    price: typeof pa.total_price === 'number' ? pa.total_price : null,
    budget:
      ratsonAttrs.bounti && typeof ratsonAttrs.totalbounti === 'number' ? ratsonAttrs.totalbounti : null
  });
  const sheirutpendRes = await strapi.execute(
    '71createSheirutpend',
    {
      project: projectId,
      userId: wisherUserId,
      matanots: [matanotId],
      price: requestPrice,
      quant: 1,
      total: requestPrice,
      startDate: ratsonStart,
      finnishDate: ratsonFinish,
      appruved: false
    },
    context.jwt,
    context.fetch
  );
  const sheirutpendId = sheirutpendRes?.data?.createSheirutpend?.data?.id
    ? String(sheirutpendRes.data.createSheirutpend.data.id)
    : null;

  // ── 4. Best-effort: link the Sheirutpend back to the ratson_proposal
  //       so the deals screen can show "this came from a wish".
  //       Requires Sheirutpend.ratson_proposal field in Strapi — if absent,
  //       the mutation will reject and we swallow the error. No effect on
  //       the consent flow itself.
  if (sheirutpendId) {
    try {
      await strapi.execute(
        '73updateSheirutpend',
        { id: sheirutpendId, data: { ratson_proposal: proposalId } },
        context.jwt,
        context.fetch
      );
    } catch (err) {
      console.warn(
        '[acceptRatsonProposal] could not link sheirutpend.ratson_proposal - schema field may be missing:',
        err
      );
    }
    // Her wish, where the shop answers it — the request's chat.
    const wishText = plainExcerpt(ratsonAttrs.longDes || ratsonAttrs.desc || '');
    if (wishText) {
      const q = await loadQuote(strapi as any, sheirutpendId).catch(() => null);
      if (q) await postToRequestChat(strapi as any, q, String(context.userId), `📝 ${wishText}`);
    }
  }

  // ── 5. Update the parent ratson status → 'negotiating' ──────────────────
  try {
    await strapi.execute(
      '100updateRatson',
      { id: ratsonId, status_ratson: 'negotiating' },
      context.jwt,
      context.fetch
    );
  } catch (err) {
    console.warn('[acceptRatsonProposal] ratson status update failed:', err);
  }

  // ── 6. (Optional) seed a chat message documenting the acceptance ────────
  if (chatForumId) {
    try {
      await strapi.execute(
        '1chatsend',
        {
          fid: chatForumId,
          fidn: parseInt(chatForumId, 10),
          idL: context.userId,
          da: now,
          mes: note
            ? `אישרתי את ההצעה. ${note}`
            : 'אישרתי את ההצעה - Sheirutpend נפתח לאישור הספקים.'
        },
        context.jwt,
        context.fetch
      );
    } catch (err) {
      console.warn('[acceptRatsonProposal] chat seed message failed:', err);
    }
  }

  return {
    success: true,
    proposalId: String(proposalId),
    sheirutpendId,
    ratsonId: String(ratsonId),
    matanotId: String(matanotId),
    projectId: String(projectId),
    statusProposal: 'accepted',
    statusRatson: 'negotiating'
  };
};

export const acceptRatsonProposalConfig: ActionConfig = {
  key: 'acceptRatsonProposal',
  description:
    'Wisher accepts a ratson_proposal - opens a Sheirutpend so the proposer project members can vote.',
  graphqlOperation: handler,
  paramSchema: {
    proposalId: { type: 'string', required: true },
    ratsonId: { type: 'string', required: true },
    note: { type: 'string', required: false },
    viaSilence: { type: 'boolean', required: false, description: 'Set by the silence clock when the silent wisher approves by default' },
    // The round a notice showed; ROUND_MOVED instead of signing newer terms (PLAN_SMART_NOTICES §3.3).
    expectRound: { type: 'number', required: false },
    expectTerms: { type: 'string', required: false },
  },
  authRules: [{ type: 'jwt', errorMessage: 'Must be logged in to accept a proposal' }],
  notification: {
    // The provider rikma comes from the *result* — the client sends only
    // proposalId/ratsonId; `projectMembers` reads projectId off the result
    // when params have none. The paths that already told the volunteer return
    // no projectId, so this one reaches nobody there.
    recipients: {
      type: 'projectMembers',
      config: {
        projectIdParam: 'projectId',
        excludeSender: true
      }
    },
    templates: {
      title: {
        he: 'הצעה אושרה - נדרשת הסכמה',
        en: 'Proposal accepted - your consent needed',
        ar: 'تمت الموافقة على العرض - مطلوبة موافقتك'
      },
      body: {
        he: 'המוצר שלך נבחר דרך הקונסיירז׳. יש להיכנס ל־Deals כדי לאשר את הבקשה.',
        en: 'A customer chose your product through the concierge. Open Deals to approve the request.',
        ar: 'اختارت عميلة منتجك عبر الكونسيرج. افتح Deals للموافقة على الطلب.'
      }
    },
    // The provider's approval is awaited.
    intent: 'consent',
    emailTemplate: 'SimpleNuti',
    metadata: {
      priority: 'high',
      type: 'sheirutUpdate',
      url: '/deals'
    }
  },

  realtime: {
    scopes: (p) =>
      scopeList([scope('wish', p.ratsonId)]),
  },
};
