/**
 * Action Configuration: Vote on Decision (project-level decision entity)
 *
 * Handles the agree() function in decisionMaking.svelte for non-sheirutpend
 * kinds (currently: 'pic' — logo change vote, future: other project decisions).
 *
 * Server-authoritative: fetches the Decision's current vots from DB, deduplicates
 * any prior vote by the same user, appends the new YES vote, then checks consensus
 * by comparing the set of YES voters against the project's member list.
 *
 * Non-consensus: saves updated vots to Decision only.
 *
 * Consensus (all members voted YES):
 *   - Archives the Decision (archived:true, vots:[...])
 *   - If kind=='pic' and newpicid is provided: updates Project.profilePic
 *   - If timegramaId is provided: marks Timegrama as done
 *   - Returns { consensus: true }
 *
 * Client sends: { decisionId, projectId, kind, newpicid?, timegramaId? }
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { ActionError } from '../errors.js';
import { voteIntent, type NotificationIntent } from '../../notifications/intent.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { signObjectChange } from '$lib/server/archive/vote.js';
import { dealSignersFor } from '$lib/server/sheirut/dealEdit.js';
import { signStipend } from '$lib/server/stipend/vote.js';
import { signRikmaStakeConfig } from './rikmaStake.js';
import { quorumIds } from '$lib/server/stake/quorum';
import { signPromoDecision } from '$lib/server/promotions/decision';
import { applyIdentityDecision } from '$lib/server/rikmaIdentity/identity.js';
import { applySplitRuleDecision } from '$lib/server/haluka/splitSchedule';
import { applyPluginDecision } from '$lib/server/plugins/installs';
import { settleQuestion } from '$lib/server/decision/question';
import { questionDecidedWords, type DecidedQuestion } from '../../notifications/questionDecided.js';
import { decisionToAmend, amendToStrapiWrite, type Amend } from '$lib/consent/specs/projectAmend';
import { applyEventDecision } from '$lib/server/events/publish';
import { applyPlaybookDecision } from '$lib/server/playbooks/store';
import { calcDeadlineMs } from './actionUtils.js';
import {
  fetchSaleClaim,
  standingOrder,
  standingSaleVersion,
  bothPartiesSigned,
  normalizeVots,
  type SaleClaim
} from './saleClaimShared.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';
import { tellRateFlush } from '$lib/server/timers/rateFlushNotice.js';
import { rateFlushScopes } from '$lib/server/timers/flushRateChange.js';
import { moveStock } from '$lib/shop/stock.js';
import { readStockFlags, writeStock } from '$lib/server/shop/stockFlags.js';
import type { ProbeRun } from '$lib/server/apiPublic/schemaProbe.js';
import { standingConsensus, standingOrder as decisionStandingOrder, voterOf, withStandingVote } from '$lib/decision/rounds';

/** Kinds whose branch notifies its own audience. */
const INLINE_NOTICE_KINDS = new Set(['saleClaim', 'archiveObject', 'editObject', 'stipendProgram', 'stipendPledge', 'promotion', 'promoPolicy']);

/**
 * saleClaim agree() branch (PLAN_sale_holder_consent — phase 2).
 *
 * A saleClaim Decision is bilateral: the only valid voters are the reporter
 * and the claimed holder. A YES vote signs the *standing* round (highest
 * negom round, or round 1 = the original claim). When BOTH parties have signed
 * the same standing round, the version matures onto the Sale:
 *   - values applied (unit/in/dates from the round's negom, or original for r1)
 *   - inventory delta reconciled if the quantity changed
 *   - holderStatus:'confirmed', confirmedBy:'vote'
 *   - Decision archived, timegrama done, both parties notified.
 */
async function handleSaleClaimVote(
  params: Record<string, any>,
  context: any,
  strapi: any,
  notifier: any,
) {
  const { decisionId } = params;
  const now = new Date();
  const userId = String(context.userId);

  const claim: SaleClaim = await fetchSaleClaim(strapi, context, decisionId);
  if (!claim) throw new Error(`saleClaim Decision ${decisionId} not found`);
  if (claim.archived) throw new Error('This sale claim is already resolved');

  // Only the two parties may vote (unlike ordinary rikma-wide decisions).
  if (userId !== claim.holderId && userId !== claim.reporterId) {
    throw new Error('Only the reporter or the claimed holder may vote on a sale claim');
  }

  const order = standingOrder(claim); // the round currently on the table
  const alreadySigned = claim.vots.some(
    (v) => String(v.userId) === userId && Number(v.order) === order && v.what,
  );
  if (alreadySigned) {
    throw new Error('You already agreed to the current version - waiting for the other side');
  }

  // Append this YES vote to the standing round.
  const newVote = {
    what: true,
    users_permissions_user: userId,
    ide: parseInt(userId, 10),
    zman: now.toISOString(),
    order,
  };
  const allVots = [...normalizeVots(claim.vots), newVote];

  if (!bothPartiesSigned(allVots, order, claim.holderId, claim.reporterId)) {
    // Not yet mutual — persist the vote and wait.
    await strapi.execute('121addVoteToDecision', { decisionId, vots: allVots }, context.jwt, context.fetch);
    return {
      data: { id: decisionId, consensus: false, kind: 'saleClaim' },
      updateStrategy: { type: 'partialUpdate', config: { dataKeys: ['decisions'] } },
    };
  }

  // ── MUTUAL CONSENSUS on the standing round → mature the version ───────────
  const version = standingSaleVersion(claim, order);

  // Reconcile inventory if the agreed quantity differs from what was reserved.
  if (version.unit != null && claim.matanotQuant != null && claim.matanotId) {
    const oldUnit = Number(claim.saleUnit ?? 0);
    const newUnit = Number(version.unit);
    if (newUnit !== oldUnit) {
      try {
        // "Unlimited" is the flag once deployed — a count of -1 is a queue of one (§2.5).
        const stockRun: ProbeRun = (qid, vars) => strapi.execute(qid, vars, context.jwt, context.fetch);
        const flags = await readStockFlags(stockRun, { productIds: [String(claim.matanotId)] });
        const fresh = flags.products.get(String(claim.matanotId));
        const next = moveStock(
          { quant: fresh?.quant ?? claim.matanotQuant, unlimited: fresh?.unlimited ?? null },
          oldUnit - newUnit
        );
        if (next) await writeStock(stockRun, { productId: String(claim.matanotId) }, next);
      } catch (err) {
        console.warn('[saleClaim] inventory delta failed:', err);
      }
    }
  }

  // Apply the agreed version + stamp the holder outcome onto the Sale.
  await strapi.execute(
    'applySaleVersion',
    {
      id: claim.saleId,
      in: version.in,
      unit: version.unit,
      date: version.date ?? undefined,
      startDate: version.startDate ?? undefined,
      finishDate: version.finishDate ?? undefined,
      note: version.note ?? undefined,
      holderStatus: 'confirmed',
      confirmedBy: 'vote',
      holderDecidedAt: now.toISOString(),
    },
    context.jwt,
    context.fetch,
  );

  // Archive the Decision and mark the timegrama done.
  await strapi.execute('160archiveDecision', { id: decisionId, vots: allVots }, context.jwt, context.fetch);
  if (claim.timegramaId) {
    await strapi.execute('35updateTimeGrama', { id: String(claim.timegramaId), done: true }, context.jwt, context.fetch);
  }

  // Notify both parties that the sale is confirmed.
  if (notifier) {
    try {
      await notifier.notify(
        {
          recipients: { type: 'specificUsers', config: { userIdsParam: 'recipients' } },
          templates: {
            title: { he: 'המכירה אושרה', en: 'Sale confirmed' },
            body: {
              he: `הדיווח על מחזיק-הכסף אושר בהסכמת שני הצדדים${order > 1 ? ' (בגרסה המעודכנת)' : ''}.`,
              en: `The money-holder report was confirmed by both parties${order > 1 ? ' (updated version)' : ''}.`,
            },
          },
          // Bilateral: the two parties' own result, nothing awaited.
          intent: 'personal',
          metadata: { type: 'saleClaimConfirmed', url: 'lev', priority: 'normal' },
        },
        { recipients: [claim.holderId, claim.reporterId], projectId: params.projectId, decisionId },
        { data: { id: decisionId } },
        context,
      );
    } catch (err) {
      console.warn('[saleClaim] confirm notification failed:', err);
    }
  }

  return {
    data: { decisionId, consensus: true, kind: 'saleClaim', confirmedBy: 'vote' },
    updateStrategy: { type: 'fullRefresh' },
  };
}

/**
 * archiveObject / editObject branch (PLAN_OBJECT_ARCHIVAL — phase 2).
 *
 * Consensus is rikma-wide and unanimous, the same bar the object's creation
 * had to clear. What differs from the other kinds is that a vote belongs to a
 * round: signing round 2 says nothing about round 1, and only the standing
 * round can mature.
 */
async function handleObjectChangeVote(
  params: Record<string, any>,
  context: any,
  notifier: any,
  strapi: any,
) {
  const decisionId = String(params.decisionId);
  const exec = execFromContext(context);
  // A version that raises a part of a customer's deal also waits for her signature, and
  // once applied the deal follows it (C-14, $lib/server/sheirut/dealEdit).
  const outcome = await signObjectChange(
    exec,
    decisionId,
    String(context.userId),
    dealSignersFor((qid, vars) => strapi.execute(qid, vars, context.jwt, context.fetch)),
  );
  // Not awaited: mail must not hold up the vote's answer. It never throws.
  void tellRateFlush(exec, outcome.applied?.rateFlush, context.fetch);

  // An empty `awaiting` must not reach specificUsers — it falls back to the
  // whole rikma (N4).
  if (notifier && params.projectId && (outcome.consensus || outcome.awaiting?.length)) {
    const applied = outcome.applied;
    const endedFor = applied?.membershipEnded?.userId;
    const recipients = outcome.consensus
      ? undefined // everyone in the rikma sees the result
      : outcome.awaiting;

    notifier
      .notify(
        {
          recipients: outcome.consensus
            ? { type: 'projectMembers', config: { projectIdParam: 'projectId', excludeSender: false } }
            : { type: 'specificUsers', config: { userIdsParam: 'recipients' } },
          templates: {
            title: outcome.consensus
              ? { he: 'ההצעה אושרה', en: 'The proposal was approved' }
              : { he: 'נדרשת תגובתך', en: 'Your response is needed' },
            body: outcome.consensus
              ? {
                  he: endedFor
                    ? 'ההצעה אושרה פה אחד. עם האובייקט הסתיימה גם חברותו של החבר ברקמה.'
                    : 'ההצעה אושרה פה אחד והוחלה.',
                  en: endedFor
                    ? 'Approved unanimously. The member’s membership of the rikma ended along with the object.'
                    : 'Approved unanimously and applied.',
                }
              : {
                  he: 'חבר נוסף חתם על הגרסה העומדת - נותרת תגובתך.',
                  en: 'Another member signed the standing version - yours is still open.',
                },
          },
          // The round's opening already reached every channel; a co-signature
          // stays on the site. Applying it changes the rikma for everyone.
          intent: outcome.consensus ? 'outcome' : 'ambient',
          metadata: { type: 'voteUpdate', url: `/moach/${params.projectId}/votes/decision/${decisionId}` },
        },
        { recipients, projectId: params.projectId },
        { projectId: params.projectId, decisionId },
        context,
      )
      .catch((e: unknown) => console.warn('[voteOnDecision:archive] notification failed:', e));
  }

  return {
    data: {
      decisionId,
      kind: params.kind,
      order: outcome.order,
      consensus: outcome.consensus,
      awaiting: outcome.awaiting,
      applied: outcome.applied ?? null,
    },
    updateStrategy: { type: 'fullRefresh' as const },
  };
}

/**
 * stipendProgram / stipendPledge branch (PLAN_STIPEND §5).
 *
 * Same round-based signing as the archive kinds; what differs is only the set
 * of signers, and that set is derived from the terms, not stored: while the
 * rikma's total value does not move, only the two parties are asked.
 */
async function handleStipendVote(
  params: Record<string, any>,
  context: any,
  notifier: any,
) {
  const decisionId = String(params.decisionId);
  const exec = execFromContext(context);
  const outcome = await signStipend(exec, decisionId, String(context.userId));

  if (notifier && params.projectId && (outcome.consensus || outcome.awaiting?.length)) {
    notifier
      .notify(
        {
          recipients: outcome.consensus
            ? { type: 'projectMembers', config: { projectIdParam: 'projectId', excludeSender: false } }
            : { type: 'specificUsers', config: { userIdsParam: 'recipients' } },
          templates: {
            title: outcome.consensus
              ? { he: 'המלגה אושרה', en: 'The stipend was approved' }
              : { he: 'נדרשת תגובתך', en: 'Your response is needed' },
            body: outcome.consensus
              ? {
                  he: 'ההסכמה הושלמה וההתחייבות נכנסה לתוקף. התשלום מחושב מהשעות שאושרו בכל מחזור.',
                  en: 'Everyone signed and the pledge is live. Each cycle is paid from the hours the rikma approved.',
                }
              : {
                  he: 'צד נוסף חתם על הגרסה שעל השולחן — נותרה תגובתך.',
                  en: 'Another party signed the version on the table — yours is still open.',
                },
          },
          intent: outcome.consensus ? 'outcome' : 'ambient',
          metadata: { type: 'voteUpdate', url: `/moach/${params.projectId}/votes/decision/${decisionId}` },
        },
        { recipients: outcome.consensus ? undefined : outcome.awaiting, projectId: params.projectId },
        { projectId: params.projectId, decisionId },
        context,
      )
      .catch((e: unknown) => console.warn('[voteOnDecision:stipend] notification failed:', e));
  }

  return {
    data: {
      decisionId,
      kind: params.kind,
      order: outcome.order,
      consensus: outcome.consensus,
      awaiting: outcome.awaiting,
      applied: outcome.applied ?? null,
    },
    updateStrategy: { type: 'fullRefresh' as const },
  };
}

/**
 * promotion / promoPolicy branch (PLAN_SHOP_PROMOTIONS §3.3–3.4). A vote
 * belongs to the standing round; the last signature applies it, through the
 * same applier the restime clock uses.
 */
async function handlePromoVote(params: Record<string, any>, context: any, notifier: any) {
  const decisionId = String(params.decisionId);
  const outcome = await signPromoDecision(execFromContext(context), decisionId, String(context.userId));

  if (notifier && params.projectId && outcome.consensus) {
    const status = outcome.applied?.status;
    notifier
      .notify(
        {
          recipients: { type: 'projectMembers', config: { projectIdParam: 'projectId', excludeSender: false } },
          templates: {
            title: outcome.kind === 'promoPolicy'
              ? { he: 'מסגרת המבצעים אושרה', en: 'The promotion envelope was approved' }
              : { he: 'המבצע אושר', en: 'The promotion was approved' },
            body: outcome.kind === 'promoPolicy'
              ? { he: 'מבצע בתוך המסגרת ייצא מעכשיו בלי הצבעה, עם הודעה לכולם.', en: 'From now on a promotion inside the envelope goes out without a vote, with a notice to everyone.' }
              : status === 'active'
                ? { he: 'כולם חתמו — המבצע פעיל עכשיו.', en: 'Everyone signed — the promotion is live now.' }
                : status === 'scheduled'
                  ? { he: 'כולם חתמו — המבצע יתחיל בתאריך שנקבע.', en: 'Everyone signed — the promotion starts on its date.' }
                  : { he: 'כולם חתמו על הגרסה שעל השולחן.', en: 'Everyone signed the version on the table.' },
          },
          intent: 'outcome',
          metadata: { type: 'voteUpdate', url: `/moach/${params.projectId}/votes/decision/${decisionId}` },
        },
        { projectId: params.projectId },
        { projectId: params.projectId, decisionId },
        context,
      )
      .catch((e: unknown) => console.warn('[voteOnDecision:promotion] notification failed:', e));
  }

  return {
    data: {
      decisionId,
      kind: params.kind,
      order: outcome.order,
      consensus: outcome.consensus,
      awaiting: outcome.awaiting,
      applied: outcome.applied,
    },
    updateStrategy: { type: 'fullRefresh' as const },
  };
}

/** Kinds with signers or rounds of their own: each has its branch at the top of the handler. */
const OWN_BRANCH_KINDS = new Set([
  'saleClaim',
  'archiveObject',
  'editObject',
  'stipendProgram',
  'stipendPledge',
  'rikmaStake',
  'promotion',
  'promoPolicy',
]);

const voteOnDecisionHandler: ActionExecutionHandler = async (params, context, { strapi, notifier }) => {
  const { decisionId, projectId, newpicid, timegramaId } = params;
  // Until the decision is read: which branch to take. From there on, the stored kind.
  let kind = params.kind;
  const { userId } = context;
  const now = new Date();

  // Bilateral sale-holder consent rides a distinct branch (two parties only).
  if (kind === 'saleClaim') {
    return handleSaleClaimVote(params, context, strapi, notifier);
  }

  // Archive/edit proposals vote per *round*, not once per decision — the
  // question is which version you stand behind, and a counter opens a new one.
  if (kind === 'archiveObject' || kind === 'editObject') {
    return handleObjectChangeVote(params, context, notifier, strapi);
  }

  // Stipend proposals vote per round too, and their signer set depends on
  // whether the terms dilute anyone but the two parties.
  if (kind === 'stipendProgram' || kind === 'stipendPledge') {
    return handleStipendVote(params, context, notifier);
  }

  // A rikma entering as a partner is signed by both rikmas' members, not only
  // this one's (PLAN_RIKMA_AS_PARTNER §2.2) — its own signer, never the
  // member-count consensus below.
  if (kind === 'rikmaStake') {
    return (signRikmaStakeConfig.graphqlOperation as ActionExecutionHandler)(
      { decisionId, expectRound: params.expectRound },
      context,
      { strapi, notifier }
    );
  }

  // Shop promotions and their envelope vote per round too (PLAN_SHOP_PROMOTIONS §3.3);
  // rikma-wide and unanimous, the bar every change to the rikma's income clears.
  if (kind === 'promotion' || kind === 'promoPolicy') {
    return handlePromoVote(params, context, notifier);
  }

  // 1. Fetch Decision with current vots
  const decisionRes = await strapi.execute(
    '159getDecisionForVote',
    { eid: decisionId },
    context.jwt,
    context.fetch,
  );
  const decisionData = decisionRes?.data?.decision?.data;
  if (!decisionData) throw new Error(`Decision ${decisionId} not found`);

  if (decisionData.attributes.archived) {
    throw new Error('Decision is already archived - voting is closed');
  }

  // Both come from the client, and the members counted below are `projectId`'s:
  // a decision of another rikma must not be closed by this one's quorum, and a
  // wrong kind must not close it without applying what was approved.
  const homes: string[] = (decisionData.attributes.projects?.data ?? []).map((p: any) => String(p.id));
  if (homes.length && !homes.includes(String(projectId))) {
    throw new ActionError('NOT_FOUND', 'This decision belongs to another rikma');
  }
  kind = decisionData.attributes.kind ?? kind;
  if (OWN_BRANCH_KINDS.has(kind)) {
    throw new ActionError('VALIDATION_FAILED', `A ${kind} decision is signed as what it is`);
  }

  // 2. Fetch project members for consensus check
  const projectRes = await strapi.execute(
    '3projectJSONQue',
    { pid: projectId },
    context.jwt,
    context.fetch,
  );
  const members: any[] = projectRes?.data?.project?.data?.attributes?.user_1s?.data ?? [];
  // A value kind is signed by the members of partner rikmas too, an internal one
  // by this rikma's own (PLAN_RIKMA_AS_PARTNER §2.1, $lib/stake/decisionScope).
  const memberIds = await quorumIds(
    execFromContext(context),
    projectId,
    members.map((m: any) => String(m.id)),
    // The stored kind, never the client's: `kind: 'pic'` on a restime decision
    // must not drop the partner members from its count.
    kind,
  );
  const totalMembers = memberIds.length;
  // The auth rule admits a partner member for any kind; an internal one is not theirs.
  if (!memberIds.includes(String(userId))) {
    throw new Error('Only a signer of this rikma may vote on this decision');
  }

  // 3. Normalize vots. A vote belongs to a round ($lib/decision/rounds): a
  //    counter-proposal opens a new one, and only the standing round counts.
  //    Earlier rounds stay as the record of who stood behind which version.
  const existingVots: any[] = (decisionData.attributes.vots ?? []).map((v: any) => {
    // The voter is the relation; `ide` mirrors it. Falling back to the
    // *current* voter's id stamped someone else's id onto old votes.
    const voter = voterOf(v);
    return {
      what: v.what ?? true,
      why: v.why ?? null,
      users_permissions_user: voter,
      ide: parseInt(voter, 10),
      zman: v.zman ?? now.toISOString(),
      order: v.order ?? 0,
    };
  });

  // 4. This user's YES replaces their answer on the standing round.
  const order = decisionStandingOrder(existingVots);
  const allVots = withStandingVote(existingVots, String(userId), {
    what: true,
    why: null,
    users_permissions_user: String(userId),
    ide: parseInt(String(userId), 10),
    zman: now.toISOString(),
    order,
  });

  // 5. Consensus: every member has a YES on the standing round.
  const allMembersVoted = totalMembers > 0 && standingConsensus(allVots, memberIds);

  if (allMembersVoted) {
    // ── CONSENSUS ────────────────────────────────────────────────────────────
    // Archive the Decision with full vots
    await strapi.execute(
      '160archiveDecision',
      { id: decisionId, vots: allVots },
      context.jwt,
      context.fetch,
    );

    const da = decisionData.attributes;

    // Apply the approved change. What a settings kind changes is one pure
    // mapping ($lib/consent/specs/projectAmend), shared with the silence path
    // in /api/timegrama/decision and with the client that signs project.amend —
    // so the write, the silence and the signature cannot drift apart (A2b).
    let amend: Amend | null = null;
    let decided: DecidedQuestion | null = null;
    if (kind === 'address' || kind === 'look') {
      // PLAN_RIKMA_SUBDOMAINS — the same applier the restime-silence path uses,
      // which re-validates the address (it may have been taken meanwhile) and
      // the look. A refusal leaves the decision closed and unapplied; the
      // members propose again.
      try {
        const res = await applyIdentityDecision(
          {
            read: (qid, vars) => strapi.execute(qid, vars, undefined, context.fetch),
            write: (qid, vars) => strapi.execute(qid, vars, context.jwt, context.fetch),
          },
          String(decisionId),
          String(projectId),
        );
        amend = res.amend;
      } catch (e) {
        console.error('[voteOnDecision:identity] approved but not applied:', { decisionId, kind, error: e });
      }
    } else if (kind === 'playbook') {
      // PLAN_AGENT_WORK AW2 — the same applier the restime-silence path uses,
      // which re-checks that the playbook is still this rikma's.
      try {
        const out = await applyPlaybookDecision(
          (qid, vars) => strapi.execute(qid, vars, undefined, context.fetch),
          String(decisionId),
          String(projectId),
        );
        if (!out.applied) console.warn('[voteOnDecision:playbook] approved but not applied:', { decisionId, reason: 'reason' in out ? out.reason : null });
      } catch (e) {
        console.error('[voteOnDecision:playbook] approved but not applied:', { decisionId, error: e });
      }
    } else if (kind === 'splitRule') {
      // PLAN_SPLIT_SCHEDULE §2.1 — the same applier the restime-silence path
      // uses: the rule, then the waiting run that matches it.
      try {
        await applySplitRuleDecision(
          (qid, vars) => strapi.execute(qid, vars as Record<string, any>, undefined, context.fetch),
          String(decisionId),
          String(projectId),
        );
      } catch (e) {
        console.error('[voteOnDecision:splitRule] approved but not applied:', { decisionId, error: e });
      }
    } else if (kind === 'plugin') {
      // PLAN_PLUGINS — the same applier the restime-silence path uses.
      try {
        await applyPluginDecision(
          (qid, vars) => strapi.execute(qid, vars as Record<string, any>, undefined, context.fetch),
          String(decisionId),
          String(projectId),
        );
      } catch (e) {
        console.error('[voteOnDecision:plugin] approved but not applied:', { decisionId, error: e });
      }
    } else if (kind === 'question') {
      // What a member, a tool or a connected site asked — the same way back the restime-silence path uses.
      try {
        const view = await settleQuestion(
          (qid, vars) => strapi.execute(qid, vars as Record<string, any>, undefined, context.fetch),
          String(decisionId),
          String(projectId),
          'vote',
          { fetch: context.fetch, memberIds },
        );
        decided = { title: view.title, go: view.go };
      } catch (e) {
        console.error('[voteOnDecision:question] decided, but the asker was not told:', { decisionId, error: e });
      }
    } else if (kind === 'event') {
      // PLAN_EVENTS_WEBINARS — the same applier the restime-silence path uses.
      try {
        await applyEventDecision(
          (qid, vars) => strapi.execute(qid, vars, undefined, context.fetch),
          String(decisionId),
          String(projectId),
        );
      } catch (e) {
        console.error('[voteOnDecision:event] approved but not published:', { decisionId, error: e });
      }
    } else {
      let currentValueIds: string[] | undefined;
      if (kind === 'vallueadd' || kind === 'vallueles') {
        const projRes2 = await strapi.execute(
          'getProjectBaseInfo',
          { pid: projectId },
          context.jwt,
          context.fetch,
        );
        currentValueIds = (projRes2?.data?.project?.data?.attributes?.vallues?.data ?? []).map((v: any) =>
          String(v.id),
        );
      }
      // The logo on the table is the Decision's own — a counter-proposal may have
      // replaced the one the card was opened with.
      amend = decisionToAmend(kind, da, { currentValueIds, newPicId: da.newpic?.data?.id ?? newpicid ?? null });
      const write = amend ? amendToStrapiWrite(String(projectId), amend, now.toISOString()) : null;
      if (write) await strapi.execute(write.qid, write.vars, context.jwt, context.fetch);
    }

    // Mark timegrama as done
    const tgId = timegramaId ?? da.timegrama?.data?.id;
    if (tgId) {
      await strapi.execute(
        '35updateTimeGrama',
        { id: String(tgId), done: true },
        context.jwt,
        context.fetch,
      );
    }

    // Consensus archives the Decision and applies the project change — refresh everywhere.
    return {
      // `amend` is what took effect — the client signs it as project.amend.
      data: { decisionId, consensus: true, kind, ...(amend ? { amend } : {}), ...(decided ? { decided } : {}) },
      updateStrategy: { type: 'fullRefresh' },
    };
  } else {
    // ── NON-CONSENSUS: save updated vots ─────────────────────────────────────
    await strapi.execute(
      '121addVoteToDecision',
      { decisionId, vots: allVots },
      context.jwt,
      context.fetch,
    );

    // Silence can only mature this decision while a timegrama is open. A clock
    // that was closed (or never created) leaves a standing proposal nothing
    // will ever finalize — decision 3 sat with 2/3 yes for months that way.
    // A vote on such a decision gives the rest of the rikma a fresh restime.
    const tg = decisionData.attributes.timegrama?.data;
    if (!tg || tg.attributes?.done) {
      try {
        const baseRes = await strapi.execute(
          'getProjectBaseInfo',
          { pid: projectId },
          context.jwt,
          context.fetch,
        );
        const restime: string = baseRes?.data?.project?.data?.attributes?.restime ?? 'feh';
        await strapi.execute(
          '32createTimeGrama',
          {
            whatami: 'decision',
            decision: decisionId,
            date: new Date(now.getTime() + calcDeadlineMs(restime)).toISOString(),
          },
          context.jwt,
          context.fetch,
        );
      } catch (err) {
        console.warn('[voteOnDecision] reopening the decision clock failed:', err);
      }
    }

    // Vote in Strapi-nested shape so the decisions store can append it and
    // processDecisions() recomputes the live counts for every member + device.
    const strapiVote = {
      what: true,
      users_permissions_user: { data: { id: String(userId) } },
      ide: parseInt(String(userId), 10),
      zman: now.toISOString(),
      order,
    };

    return {
      data: { id: decisionId, newVote: strapiVote, consensus: false, kind, order },
      updateStrategy: { type: 'partialUpdate', config: { dataKeys: ['decisions'] } },
    };
  }
};

export const voteOnDecisionConfig: ActionConfig = {
  key: 'voteOnDecision',
  description:
    'Vote YES on a project Decision entity. Server-authoritative: fetches current vots from DB, deduplicates, checks member consensus. On consensus: archives Decision, updates Project.profilePic (kind=pic), marks Timegrama done.',
  graphqlOperation: voteOnDecisionHandler,

  paramSchema: {
    decisionId: { type: 'string', required: true, description: 'Decision entity ID' },
    projectId: { type: 'string', required: true, description: 'Project ID (for auth + member list)' },
    kind: {
      type: 'string',
      required: true,
      description: 'Decision kind: "pic" (logo change) or other future kinds',
    },
    newpicid: {
      type: 'string',
      required: false,
      description: 'Upload file ID of the new project picture (required when kind="pic")',
    },
    timegramaId: {
      type: 'string',
      required: false,
      description: 'Timegrama ID to mark done on consensus',
    },
  },

  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      // A partner rikma's member signs the value kinds; each branch below
      // re-checks that this kind is theirs to sign.
      config: { projectIdParam: 'projectId', orStakeSigner: true },
      errorMessage: 'Must be a project member to vote on a decision',
    },
  ],

  notification: {
    recipients: {
      type: 'projectMembers',
      config: { projectIdParam: 'projectId', excludeSender: false },
    },
    templates: {
      title: { he: 'הצבעה על החלטת פרויקט', en: 'Project decision vote' },
      body: { he: 'חבר הצביע על שינוי בפרויקט', en: 'A member voted on a project change' },
    },
    templatesFor: (_params, result) => (result?.data?.decided ? questionDecidedWords(result.data.decided, 'vote') : undefined),
    // saleClaim / archive / edit / stipend votes tell their own audience inline
    // (a sale claim is bilateral, never the whole rikma) — here they only move
    // screens. Every other kind: a plain vote stays on the site, maturing is an outcome.
    intent: (params, result): NotificationIntent =>
      INLINE_NOTICE_KINDS.has(String(params.kind)) ? 'ambient' : voteIntent(params, result),
    metadata: { type: 'decisionVote', url: '/moach/{{projectId}}/votes/decision/{{decisionId}}' },
  },

  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p, r) =>
      scopeList([
        scope('project', p.projectId),
        decisionScope('decision', p.decisionId),
        // The last yes on an editObject that moved a mission's hourly value
        // closed its owner's timer — their open tab must re-read it.
        ...rateFlushScopes(r?.data?.applied?.rateFlush),
      ]),
  },
};
