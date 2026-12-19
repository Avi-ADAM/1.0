/**
 * Action Configuration: Add Vote
 * 
 * Action כללי להוספת הצבעה לסוגים שונים של פריטים
 * תומך ב-pend (users component) ו-sheirutpend (vots component)
 */

import { quorumIds } from '$lib/server/stake/quorum';
import { execFromContext } from '$lib/server/archive/exec.js';
import { loadQuote, ensureQuoteClock } from '../../sheirut/quote.js';
import { providerCanApprove } from '$lib/sheirut/quoteState';
import type { ActionConfig, ActionExecutionHandler } from '../types';
import { createSheirutFromPendingConfig } from './createSheirutFromPending';
import { addVoteConsentSpec } from '$lib/consent/specs/addVote';
import { voteAndOpenClock, announceRequestFirstYes } from '../../nego/firstYes';
import { evaluateCandidacyVote, assertStandingRound, candidacyQuorum } from '../../nego/candidacyVote';
import { ActionError } from '../errors.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';
import { addAskwantYes, approveAskwant } from '../../sheirut/approveSheirutRequests';
import { tellMatured } from '../../notifications/matured';
import { askwantApproved } from '../../notifications/maturedNotices';
import { restimeToMs } from './saleClaimShared.js';

/** addVote's `type` names the record voted on; this is its scope. */
function addVoteScope(type: unknown, id: unknown): string | null {
  const v = id as string | number | null | undefined;
  switch (type) {
    case 'pend': return decisionScope('pendm', v);
    case 'ask': return decisionScope('ask', v);
    case 'decision': return decisionScope('decision', v);
    case 'weFinnish': return decisionScope('finiapruval', v);
    case 'tosplit': return decisionScope('tosplit', v);
    case 'sheirutpend': return scope('deal', v);
    // An askwant has no scope of its own; the project scope carries it.
    case 'askwant': return null;
    default: return null;
  }
}

/**
 * Custom handler לבניית קומפוננטות ועדכון
 */
const addVoteHandler: ActionExecutionHandler = async (params, context, util) => {
  const { type, id, projectId, order } = params;
  const { userId } = context;
  const { strapi } = util;

  // Validation
  if (!type || !['pend', 'sheirutpend', 'ask', 'decision', 'weFinnish', 'tosplit', 'askwant'].includes(type)) {
    throw new Error('Invalid type. Must be "pend", "sheirutpend", "ask", "decision", "weFinnish", "tosplit", or "askwant"');
  }

  if (!id || !projectId) {
    throw new Error('Missing required parameters: id and projectId');
  }

  const voteOrder = order || 0;

  // --- Logic for Ask (Component Based, 3+ members simple vote) ---
  if (type === 'ask') {
    // The card's `existingComponentData` is no longer read: the list is the
    // DB's, and the yes goes on the standing round (see nego/candidacyVote.ts —
    // the card's copy dropped other members' later votes, and the yes used to be
    // written without an `order`, i.e. on round 0, where a renegotiated
    // candidacy never counts it).
    const now = new Date();
    const read = await strapi.execute('getAskNegoRounds', { id: String(id) }, context.jwt, context.fetch);
    const attrs = read?.data?.ask?.data?.attributes;
    if (!attrs) throw new Error(`Ask ${id} could not be loaded - vote not recorded`);
    if (attrs.archived === true) {
      throw new ActionError('ALREADY_RESOLVED', `Ask ${id} was already resolved`);
    }
    // projectMember is checked against `projectId`; the ask has to be that rikma's.
    const askProject = attrs.project?.data?.id;
    if (askProject != null && String(askProject) !== String(projectId)) {
      throw new ActionError('FORBIDDEN', `Ask ${id} does not belong to project ${projectId}`);
    }
    const vote = evaluateCandidacyVote({
      attrs,
      side: 'ask',
      callerId: userId,
      takerApplied: attrs.open_mission?.data?.attributes?.isRishon !== true,
      quorum: await candidacyQuorum(execFromContext(context), attrs, 'ask'),
      now
    });
    assertStandingRound(params.expectRound, vote.L);

    const result = await strapi.execute('120addVoteToAsk', { askId: id, vots: vote.vots }, context.jwt, context.fetch);

    if (!result || result.errors) {
      throw new Error(`AddVoteToAsk failed: ${JSON.stringify(result?.errors || 'Unknown error')}`);
    }

    // A rikma member has now engaged with this candidacy → start the auto-approval
    // clock if it isn't already running (external-candidate timegrama is deferred
    // to here; Path A/B1). No-op-safe; never blocks the vote. When this yes is
    // the one that started it, the candidate hears so now, not at the end.
    await voteAndOpenClock(strapi, context, { side: 'ask', id }, {
      voterId: userId,
      approvable: vote.gate.approvable,
      allMembersYes: vote.allMembersYes,
      assignedOffer: attrs.open_mission?.data?.attributes?.isRishon === true
    }, util.notifier);

    const strapiVote = {
      what: true,
      users_permissions_user: { data: { id: String(userId) } },
      ide: parseInt(String(userId), 10),
      zman: now.toISOString(),
      order: vote.L
    };

    return {
      data: { id, newVote: strapiVote, round: vote.L, allMembersYes: vote.allMembersYes },
      updateStrategy: {
        type: 'partialUpdate',
        config: {
          dataKeys: ['asked'],
          updateFunction: 'appendVote'
        }
      }
    };
  }

  // --- Logic for Decision (Component Based, project config vote) ---
  if (type === 'decision') {
    const { existingComponentData } = params;

    const now = new Date();
    const newVote = {
      what: true,
      users_permissions_user: userId,
      ide: parseInt(String(userId), 10),
      zman: now.toISOString(),
      order: 0
    };

    const existingVots = Array.isArray(existingComponentData)
      ? existingComponentData.map((v: any) => {
          const raw = {
            what: v.what ?? v.attributes?.what,
            users_permissions_user:
              v.users_permissions_user?.data?.id ??
              v.users_permissions_user?.id ??
              v.users_permissions_user,
            ide: v.ide ?? v.attributes?.ide,
            zman: v.zman ?? v.attributes?.zman,
            order: v.order ?? v.attributes?.order ?? 0
          };
          if (raw.ide !== undefined && raw.ide !== null) {
            raw.ide = parseInt(String(raw.ide), 10);
          }
          return raw;
        })
      : [];

    const allVots = [...existingVots, newVote];

    const result = await strapi.execute('121addVoteToDecision', { decisionId: id, vots: allVots }, context.jwt, context.fetch);

    if (!result || result.errors) {
      throw new Error(`AddVoteToDecision failed: ${JSON.stringify(result?.errors || 'Unknown error')}`);
    }

    // Return new vote in Strapi nested format so socket handler can append to store
    const strapiVote = {
      what: true,
      users_permissions_user: { data: { id: String(userId) } },
      ide: parseInt(String(userId), 10),
      zman: now.toISOString(),
      order: 0
    };

    return {
      data: { id, newVote: strapiVote },
      updateStrategy: {
        type: 'partialUpdate',
        config: {
          dataKeys: ['decisions'],
          updateFunction: 'appendVote'
        }
      }
    };
  }

  // --- Logic for SheirutPend (Relation Based) ---
  if (type === 'sheirutpend') {
    // 1. Fetch current sheirutpend to get votes and calculate order from DB (more reliable than params)
    const sheirutpendRes = await strapi.execute('72getSheirutpendById', { id }, context.jwt, context.fetch);
    const sheirutpendData = sheirutpendRes?.data?.sheirutpend?.data?.attributes;

    if (!sheirutpendData) {
      throw new Error(`Sheirutpend ${id} not found`);
    }

    // Price quotes (PLAN_CONCIERGE_LOCAL_PROVIDERS §6): an open price has to be
    // quoted before anyone can approve it, and the seller's own quote is the
    // customer's to answer — approving it here would close a deal she never saw.
    // Only open product requests: a service *proposal* (proposeSheirut) has a
    // `sheirut` from birth and no price, and counts as closed here.
    const quote = await loadQuote(strapi as any, String(id)).catch(() => null);
    if (
      quote &&
      !quote.closed &&
      quote.customerId !== String(userId) &&
      !providerCanApprove(quote.state)
    ) {
      throw new Error(
        quote.state.openPrice
          ? 'Set a price first — this request is priced by quote'
          : 'Waiting for the customer to answer the current price'
      );
    }

    const currentVots = sheirutpendData.votes?.data || [];

    // Calculate max order from existing votes in DB
    const maxOrder = currentVots.reduce((max: number, v: any) => {
      const vOrder = v.attributes.order !== undefined && v.attributes.order !== null ? Number(v.attributes.order) : 0;
      return Math.max(max, vOrder);
    }, 0);

    // If order was passed in params, use it. Otherwise use the current max order.
    const finalVoteOrder = order !== undefined ? Number(order) : maxOrder;

    // 2. Create Vote via Mutation
    const createVariables = {
      sheirutpend: id,
      user: userId,
      what: true,
      order: finalVoteOrder,
      why: ''
    };

    try {
      await strapi.execute('86addVoteToSheirutpend_v2', createVariables, context.jwt, context.fetch);
    } catch (error: any) {
      console.error('[AddVote Action] Strapi Mutation Failed:', JSON.stringify(error, null, 2));
      throw new Error(`Strapi Mutation Failed: ${error.message || 'Unknown error'}`);
    }

    // 3. Consensus Logic Check
    // Fetch Project Members to get count
    const projectRes = await strapi.execute('3projectJSONQue', { pid: projectId }, context.jwt, context.fetch);
    const members = projectRes?.data?.project?.data?.attributes?.user_1s?.data || [];
    // Partner rikmas' members sign a service proposal too (PLAN_RIKMA_AS_PARTNER §2.1).
    const memberIds: string[] = await quorumIds(
      execFromContext(context),
      projectId,
      members.map((m: any) => String(m.id)),
      'sheirutpend'
    );
    const totalMembers = memberIds.length;

    // Add our new vote temporarily for calculation (since DB might not be refreshed yet in local state)
    const newVoteObj = {
      attributes: {
        order: finalVoteOrder,
        what: true,
        users_permissions_user: { data: { id: String(userId) } }
      }
    };

    // Combine previous votes with our new vote
    const otherVotes = currentVots.filter((v: any) => {
      const vUserId = v.users_permissions_user?.data?.id || v.users_permissions_user?.id || v.ide;
      return String(vUserId) !== String(userId);
    });
    const allVotes = [...otherVotes, newVoteObj];

    // Filter by the order we just voted on
    const votesAtOrder = allVotes.filter((v: any) => {
      const vOrder = v.attributes.order !== undefined && v.attributes.order !== null ? Number(v.attributes.order) : 0;
      return vOrder === finalVoteOrder;
    });

    // Count Positive Project Member Votes
    const positiveMemberVotes = votesAtOrder.filter((v: any) => {
      const isPositive = v.attributes.what === true || v.attributes.what === 'true' || v.attributes.what === 1;
      const voterId = String(v.attributes.users_permissions_user?.data?.id || v.attributes.users_permissions_user?.id || v.attributes.ide);
      return isPositive && memberIds.includes(voterId);
    });

    console.log(`[Consensus Check] Project: ${projectId}, SheirutPend: ${id}, Order: ${finalVoteOrder}`);
    console.log(`[Consensus Check] Members: ${memberIds.join(', ')}`);
    console.log(`[Consensus Check] Positive Member Votes: ${positiveMemberVotes.length} / ${totalMembers}`);

    // Check Full Consensus
    if (positiveMemberVotes.length >= totalMembers && totalMembers > 0) {
      console.log(`[Consensus] Full consensus reached for sheirutpend ${id} at order ${finalVoteOrder}`);

      try {
        const handler = createSheirutFromPendingConfig.graphqlOperation as ActionExecutionHandler;
        const clientId = sheirutpendData.users_permissions_user?.data?.id;

        // Calculate all recipients: Project Members + Client
        const recipientIds = Array.from(new Set([...memberIds, String(clientId)])).filter(Boolean);

        console.log('[Consensus] Triggering createSheirutFromPending...');
        const created = await handler({
          sheirutpendId: id,
          projectId: projectId,
          clientId: clientId,
          recipientIds: recipientIds
        }, context, util);

        // The handler runs outside ActionService, so its own notification never
        // fired: the customer whose request this was heard nothing. The members
        // hear it through this action's notification (an outcome).
        const customerId = clientId ? String(clientId) : null;
        const notice = createSheirutFromPendingConfig.notification;
        if (notice && util.notifier && customerId && !memberIds.includes(customerId)) {
          util.notifier
            .notify(
              notice,
              { recipientIds: [customerId], projectId },
              created,
              context
            )
            .catch((e: unknown) => console.warn('[addVote] customer approval notice failed:', e));
        }
        return created;

      } catch (err) {
        console.error('[Consensus] Auto-creation failed:', err);
        // Continue to return vote success
      }
    }

    // A customer's purchase request (not a service proposal) that just got its
    // first member yes on the version on the table: from now the rest of the
    // rikma's silence completes it, so the clock runs — and the customer hears
    // it now, while it is warm, not only when the deal opens.
    const isFirstMemberYes =
      memberIds.includes(String(userId)) &&
      !otherVotes.some((v: any) => {
        const at = v.attributes?.order !== undefined && v.attributes?.order !== null ? Number(v.attributes.order) : 0;
        const by = String(v.attributes?.users_permissions_user?.data?.id ?? v.attributes?.users_permissions_user?.id ?? '');
        const yes = v.attributes?.what === true || v.attributes?.what === 'true' || v.attributes?.what === 1;
        return yes && at === finalVoteOrder && memberIds.includes(by);
      });
    if (quote && !quote.closed && isFirstMemberYes && finalVoteOrder === quote.state.order) {
      const clock = await ensureQuoteClock(strapi as any, quote);
      if (clock.deadline) {
        await announceRequestFirstYes(
          {
            kind: 'product',
            customerId: quote.customerId,
            voterId: userId,
            name: quote.productName,
            projectName: quote.projectName,
            deadline: clock.deadline,
            url: `/deals/request/${quote.id}`
          },
          context.fetch,
          util.notifier
        );
      }
    }

    return {
      data: { id, vots: allVotes, success: true, message: 'Vote recorded' },
      updateStrategy: {
        type: 'partialUpdate',
        config: {
          dataKeys: ['sheirutpends'], // Client should refresh this list
          updateFunction: 'refreshVotes'
        }
      }
    };
  }

  // --- Logic for Askwant (Component Based - someone asks to receive a service) ---
  // TIMEGRAMA_REMINDERS R2: until this branch existed nothing could answer an
  // askwant, so under D2 none could ever mature. Reads and writes go under the
  // service token — the askwant qids are serviceAdmin-only, and the checks here
  // (member of this rikma, the askwant is this rikma's) are what guard them.
  if (type === 'askwant') {
    const read = await strapi.execute('298getAskwantForFinalize', { id: String(id) }, undefined, context.fetch);
    const row = read?.data?.askwant?.data;
    const attrs = row?.attributes;
    if (!attrs) throw new Error(`Askwant ${id} could not be loaded - vote not recorded`);
    if (attrs.archived === true) {
      throw new ActionError('ALREADY_RESOLVED', `Askwant ${id} was already answered`);
    }
    const project = attrs.project?.data;
    if (!project || String(project.id) !== String(projectId)) {
      throw new ActionError('FORBIDDEN', `Askwant ${id} does not belong to project ${projectId}`);
    }
    const memberIds = await quorumIds(
      execFromContext(context),
      project.id,
      (project.attributes?.user_1s?.data ?? []).map((u: any) => String(u.id)),
      'askwant'
    );
    if (!memberIds.includes(String(userId))) {
      throw new ActionError('FORBIDDEN', 'Only a member of the rikma can answer a service request');
    }

    const { rows, changed, allYes } = addAskwantYes({
      vots: attrs.vots ?? [],
      memberIds,
      userId,
      now: new Date()
    });
    if (changed) {
      await strapi.execute('301updateAskwant', { id: String(id), data: { vots: rows } }, undefined, context.fetch);
    }

    // A member's yes is what D2 waits for — but a request whose clock already
    // ran out (every askwant filed before this branch existed) has nothing left
    // to mature it on the rest's silence. Give it a fresh restime.
    const clock = attrs.timegrama?.data;
    const clockRuns = !!clock && clock.attributes?.done !== true;
    let dueAt: string | null = clockRuns ? (clock.attributes?.date ?? null) : null;
    if (changed && !allYes && !clockRuns) {
      dueAt = new Date(Date.now() + restimeToMs(project.attributes?.restime)).toISOString();
      await strapi.execute('300createTimegramaForAskwant', { date: dueAt, askwantId: String(id) }, undefined, context.fetch);
    }

    // The first member's yes is the one D2 waits for: from here the rest's
    // silence approves the request, so the asker hears it now.
    const sheirutRow = attrs.sheirut?.data;
    const hadMemberYes = (attrs.vots ?? []).some(
      (v: any) => v?.what === true && memberIds.includes(String(v?.users_permissions_user?.data?.id ?? v?.users_permissions_user ?? ''))
    );
    if (
      changed && !allYes && !hadMemberYes &&
      sheirutRow?.attributes?.isApruved === true && sheirutRow?.attributes?.archived !== true
    ) {
      await announceRequestFirstYes(
        {
          kind: 'askwant',
          customerId: attrs.users_permissions_user?.data?.id ?? null,
          voterId: userId,
          name: sheirutRow.attributes?.name ?? null,
          projectName: project.attributes?.projectName ?? null,
          deadline: dueAt,
          url: `/askwant/${id}`
        },
        context.fetch,
        util.notifier
      );
    }

    // Every member signed: the explicit twin of the clock's one-yes-plus-silence.
    // Settle through the same function the clock calls (approveSheirutRequests),
    // under the same conditions it checks, so the two cannot disagree.
    const sheirut = attrs.sheirut?.data;
    const askerId = attrs.users_permissions_user?.data?.id;
    let approved = false;
    if (allYes && sheirut && sheirut.attributes?.isApruved === true && sheirut.attributes?.archived !== true && askerId) {
      const { created } = await approveAskwant(
        strapi,
        { fetch: context.fetch },
        { askwantId: String(id), sheirutId: String(sheirut.id), userId: String(askerId) }
      );
      approved = true;
      if (created) {
        await tellMatured(
          askwantApproved({ requesterId: askerId, name: sheirut.attributes?.name, unanimous: true }),
          context.fetch
        );
      }
    }

    return {
      data: { id, askwantId: String(id), approved, success: true },
      updateStrategy: {
        type: 'partialUpdate',
        config: { dataKeys: ['askwants'], updateFunction: 'refreshVotes' }
      }
    };
  }

  // --- Logic for weFinnish (Relation Based - Sheirut delivery confirmation) ---
  if (type === 'weFinnish') {
    const result = await strapi.execute(
      '122addWeFinnishVote',
      { sheirut: id, user: userId },
      context.jwt,
      context.fetch
    );

    if (!result || result.errors) {
      throw new Error(`CreateWeFinnishVote failed: ${JSON.stringify(result?.errors || 'Unknown error')}`);
    }

    const newVoteId = result.data?.createVote?.data?.id;

    return {
      data: {
        id,
        newVoteId,
        userId,
        success: true
      },
      updateStrategy: {
        type: 'partialUpdate',
        config: {
          dataKeys: ['sheiruts'],
          updateFunction: 'refreshVotes'
        }
      }
    };
  }

  // --- Logic for Tosplit (Component Based - partial vote, not yet allVoted) ---
  // Supports both positive (default) and negative (decline) votes:
  // pass `what: false` + `why: "..."` to record a decline.
  if (type === 'tosplit') {
    const { existingComponentData, what, why } = params;
    const newWhat = typeof what === 'boolean' ? what : true;
    const newWhy = typeof why === 'string' ? why : '';

    const existingVots = Array.isArray(existingComponentData)
      ? existingComponentData.map((v: any) => {
          const mapped: any = {
            what: v.what ?? v.attributes?.what ?? true,
            users_permissions_user:
              v.users_permissions_user?.data?.id ??
              v.users_permissions_user?.id ??
              v.users_permissions_user,
          };
          const existingWhy = v.why ?? v.attributes?.why;
          if (typeof existingWhy === 'string' && existingWhy.length > 0) {
            mapped.why = existingWhy;
          }
          return mapped;
        })
      : [];

    const newVote: any = { what: newWhat, users_permissions_user: userId };
    if (newWhy.length > 0) newVote.why = newWhy;
    const allVots = [...existingVots, newVote];

    const result = await strapi.execute(
      '124addVoteToTosplit',
      { id, vots: allVots },
      context.jwt,
      context.fetch
    );

    if (!result || result.errors) {
      throw new Error(`AddVoteToTosplit failed: ${JSON.stringify(result?.errors || 'Unknown error')}`);
    }

    return {
      data: { id, success: true, what: newWhat },
      updateStrategy: { type: 'none' }
    };
  }

  // --- Logic for Pend (Component Based - Legacy) ---

  // בניית קומפוננטה חדשה של הצבעה
  const now = new Date();
  const newVote: any = {
    what: true, // approve
    users_permissions_user: userId,
    order: voteOrder,
    ide: userId,
    zman: now.toISOString()
  };

  // בניית מערך קומפוננטות מעודכן
  // Read from params like the decision and tosplit branches do: this branch used
  // the name without declaring it, so every "pend" vote threw a ReferenceError.
  const { existingComponentData } = params;
  const existingComponents = Array.isArray(existingComponentData)
    ? existingComponentData.map((comp: any) => {
      if (comp.data && comp.data.attributes) {
        return {
          what: comp.data.attributes.what ?? comp.what,
          users_permissions_user: comp.data.attributes.users_permissions_user?.data?.id ?? comp.users_permissions_user?.data?.id ?? comp.users_permissions_user,
          order: comp.data.attributes.order ?? comp.order ?? 0,
          ide: comp.data.attributes.ide ?? comp.ide,
          zman: comp.data.attributes.zman ?? comp.zman
        };
      }
      if (comp.users_permissions_user?.data?.id) {
        return {
          ...comp,
          users_permissions_user: comp.users_permissions_user.data.id
        };
      }
      return comp;
    })
    : [];

  const updatedComponents = [...existingComponents, newVote];

  const qid = '85addVoteToPend';
  const variableName = 'users';

  const variables: any = {
    id: id,
    [variableName]: updatedComponents
  };

  const result = await strapi.execute(qid, variables, context.jwt, context.fetch);

  if (!result || result.errors) {
    throw new Error(`GraphQL mutation failed: ${JSON.stringify(result?.errors || 'Unknown error')}`);
  }

  return {
    data: result.data || result,
    updateStrategy: {
      type: 'partialUpdate',
      config: {
        dataKeys: ['sheirutpends'],
        updateFunction: 'refreshVotes'
      }
    }
  };
};

export const addVoteConfig: ActionConfig = {
  key: 'addVote',
  description: 'Add a vote to a pend or sheirutpend item',
  graphqlOperation: addVoteHandler,

  paramSchema: {
    type: {
      type: 'string',
      required: true,
      validate: (value) => ['pend', 'sheirutpend', 'ask', 'decision', 'weFinnish', 'tosplit', 'askwant'].includes(value),
      description: 'Type of item: "pend", "sheirutpend", "ask", "decision", "weFinnish", "tosplit", or "askwant"'
    },
    id: {
      type: 'string',
      required: true,
      description: 'ID of the item to vote on'
    },
    expectRound: {
      type: 'number',
      required: false,
      description: 'type "ask": the round the caller was shown; ROUND_MOVED when it is no longer the standing one'
    },
    projectId: {
      type: 'string',
      required: true,
      description: 'ID of the project'
    },
    existingComponentData: {
      type: 'array',
      required: false,
      description: 'Existing component data (users for pend)'
    },
    order: {
      type: 'number',
      required: false,
      description: 'Order number for the vote (defaults to 0)'
    },
    what: {
      type: 'boolean',
      required: false,
      description: 'Vote value: true (approve, default) or false (decline). Currently supported by type=tosplit.'
    },
    why: {
      type: 'string',
      required: false,
      description: 'Optional reason text for the vote (used with what=false). Currently supported by type=tosplit.'
    }
  },

  authRules: [
    {
      type: 'jwt',
      errorMessage: 'Must be authenticated to vote'
    },
    {
      type: 'projectMember',
      config: {
        projectIdParam: 'projectId', orStakeSigner: true
      },
      errorMessage: 'Must be a project member to vote'
    }
  ],

  notification: {
    recipients: {
      type: 'projectMembers',
      config: {
        projectIdParam: 'projectId',
        excludeSender: false
      }
    },
    templates: {
      title: {
        he: 'הצבעה חדשה',
        en: 'New vote',
        ar: 'تصويت جديد'
      },
      body: {
        he: 'משתמש הצביע על פריט בפרויקט',
        en: 'A user voted on an item in the project',
        ar: 'صوت مستخدم على عنصر في المشروع'
      }
    },
    // A plain vote stays on the site. The one branch that matures here — a
    // service request every member signed — becomes a sheirut: an outcome.
    // An askwant every member signed is the same kind of result (`approved`).
    intent: (_params, result) => (result?.data?.serviceId || result?.data?.approved ? 'outcome' : 'ambient'),
    metadata: {
      type: 'voteUpdate',
      url: 'lev'
    }
  },

  // updateStrategy מוגדר דינמית ב-handler בהתבסס על type

  // Phase 1 shadow signing — shared spec, identical on client + server.
  // See src/lib/consent/specs/addVote.ts.
  consentSpec: addVoteConsentSpec,

  realtime: {
    scopes: (p, r) =>
      scopeList([scope('project', p.projectId), addVoteScope(p.type, p.id), scope('deal', r?.data?.serviceId)]),
  },
};
