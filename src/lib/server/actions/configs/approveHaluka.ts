/**
 * Action Configuration: Approve Haluka (Division)
 *
 * When all users approve a tosplit:
 * 1. Mark tosplit finished + record votes (79approveTosplit)
 * 2. Mark all related sales as splited (80updateSale)
 * 3. Mark all halukot as ushar/approved (81updateHaluka)
 * 4. Apply hervachti deltas to non-giver/non-receiver participants
 *    (server fetches each user's CURRENT balance and adds the delta — never
 *    trusts a client-supplied absolute amount).
 * Notifications are sent by the NotificationOrchestrator.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { applyTosplitApproval } from '$lib/server/haluka/applyTosplitApproval';
import { readPlan, shouldDefer, deferAgreedSplit, runAs } from '$lib/server/haluka/splitSchedule';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { gqlStr, run } from '$lib/server/archive/gql.js';
import { quorumIds } from '$lib/server/stake/quorum';
import { ActionError } from '../errors.js';

async function assertPartnerSigners(context: any, tosplitId: string, userId: string): Promise<void> {
  const exec = execFromContext(context);
  const data = await run(
    exec,
    `{ tosplit(id: ${gqlStr(tosplitId)}) { data { attributes {
      vots { what users_permissions_user { data { id } } }
      project { data { id attributes { user_1s(pagination: { limit: 500 }) { data { id } } } } }
    } } } }`,
    'approveHaluka:partnerSigners'
  );
  const a = data?.tosplit?.data?.attributes;
  const project = a?.project?.data;
  if (!project) return;
  const members: string[] = (project.attributes?.user_1s?.data ?? []).map((u: any) => String(u.id));
  const quorum = await quorumIds(exec, project.id, members, 'tosplit');
  const outside = quorum.filter((id) => !members.includes(id));
  if (!outside.length) return;
  const yes = new Set<string>([
    userId,
    ...(a.vots ?? [])
      .filter((v: any) => v?.what !== false)
      .map((v: any) => String(v?.users_permissions_user?.data?.id ?? ''))
  ]);
  const pending = outside.filter((id) => !yes.has(id));
  if (pending.length) {
    throw new ActionError('CONFLICT', 'Members of a partner rikma have not approved this split yet');
  }
}

const approveHalukaHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const { tosplitId, userId, users = [], halukot = [], sales = [], hervachUpdates = [] } = params;

  // Build vots array: all existing votes + current user's vote
  const vots = (Array.isArray(users) ? users : []).map((u: any) => ({
    what: true,
    users_permissions_user: String(u.users_permissions_user?.data?.id || u.id || u)
  }));
  vots.push({ what: true, users_permissions_user: String(userId) });

  // A partner rikma's members sign the split too (PLAN_RIKMA_AS_PARTNER §2.1).
  // The members' own count stays the card's, as before; theirs is read from the
  // stored votes, so the split cannot close while one of them has not said yes.
  await assertPartnerSigners(context, String(tosplitId), String(userId));

  // Everyone agreed — on amounts that close later (PLAN_SPLIT_SCHEDULE §4).
  // The split waits for that date and runs on the numbers of that day, exactly
  // as the silence path in /api/timegrama/tosplit does. Before 1.0b the plan
  // cannot be read and this is the ordinary approval below.
  const plan = await readPlan(runAs(strapi, context.fetch), String(tosplitId));
  if (shouldDefer(plan, new Date())) {
    await deferAgreedSplit(runAs(strapi, context.fetch), plan, vots);
    return {
      data: { deferred: true, closesAt: plan.closesAt.toISOString() },
      updateStrategy: {
        type: 'refetchScope',
        config: { dataKeys: ['halukas'], projectId: String(params.projectId) }
      }
    };
  }

  // Steps 1-4 live in the shared helper so that this path and the restime
  // maturation in the timegrama finalizer cannot drift apart.
  const tosplitResult = await applyTosplitApproval(
    strapi,
    { jwt: context.jwt, fetch: context.fetch },
    { tosplitId, vots, halukot, sales, hervachUpdates }
  );

  return {
    data: tosplitResult,
    // The lev 'halukas' slice holds the tosplits; re-reading it drops the
    // finished one from every member's heart (REALTIME_TRACKING B5).
    updateStrategy: {
      type: 'refetchScope',
      config: { dataKeys: ['halukas'], projectId: String(params.projectId) }
    }
  };
};

export const approveHalukaConfig: ActionConfig = {
  key: 'approveHaluka',

  description: 'Approve a haluka (division) when all users agree: marks tosplit finished, sales splited, halukot ushar',

  graphqlOperation: approveHalukaHandler,

  paramSchema: {
    tosplitId: {
      type: 'string',
      required: true,
      validate: (value) => !isNaN(Number(value))
    },
    userId: {
      type: 'string',
      required: true,
      validate: (value) => !isNaN(Number(value))
    },
    users: {
      type: 'array',
      required: false,
      description: 'Existing vots component array'
    },
    halukot: {
      type: 'array',
      required: true,
      // MAY be empty: a balanced proposal has nothing to transfer (always the
      // case in a one-member rikma). Steps 1/2/4 still have work to do.
      validate: (value) => Array.isArray(value)
    },
    sales: {
      type: 'array',
      required: false,
      description: 'Sales to mark splited (falls back to tosplit response)'
    },
    hervachUpdates: {
      type: 'array',
      required: false,
      description: 'Per-user hervachti deltas to apply: [{ userId, amountDelta }]. Server reads current balance and adds delta.'
    },
    projectId: {
      type: 'string',
      // Required so the projectMember rule below always has something to check.
      // Without it, `jwt` alone let any authenticated user finalize any tosplit
      // by guessing its id — this is a money path.
      required: true,
      validate: (value) => !isNaN(Number(value))
    }
  },

  authRules: [
    {
      type: 'jwt',
      errorMessage: 'Must be authenticated to approve haluka'
    },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId', orStakeSigner: true },
      errorMessage: 'Must be a member of the project to approve its haluka'
    }
  ],

  notification: {
    // Was 'custom', which the orchestrator resolves to nobody: since the move
    // off /api/approveHaluka no approved split reached anyone (REALTIME_TRACKING B5).
    recipients: {
      type: 'projectMembers',
      config: { projectIdParam: 'projectId', excludeSender: false }
    },
    templates: {
      title: { he: 'חלוקה אושרה!', en: 'Division Approved!', ar: 'تمت الموافقة على التقسيم!' },
      body: { he: 'החלוקה אושרה על ידי כל המשתתפים', en: 'The division has been approved by all participants', ar: 'تمت الموافقة على التقسيم من قبل جميع المشاركين' }
    },
    // Agreed on a later closing date: the split has not happened yet — say so.
    templatesFor: (_p, r) =>
      r?.data?.deferred
        ? {
            title: { he: 'מועד החלוקה סוכם', en: 'The split date was agreed', ar: 'تم الاتفاق على موعد التقسيم' },
            body: {
              he: `הסכומים ייסגרו ב-${String(r.data.closesAt).slice(0, 10)} והחלוקה תתבצע אז מעצמה`,
              en: `The amounts close on ${String(r.data.closesAt).slice(0, 10)}, and the split will run by itself then`,
              ar: `ستُغلق المبالغ في ${String(r.data.closesAt).slice(0, 10)} وسيُنفَّذ التقسيم تلقائيًا حينها`
            }
          }
        : undefined,
    // A rikma-wide result on money: shares changed, nothing awaited from anyone.
    intent: 'outcome',
    emailTemplate: 'HalukaApproved',
    metadata: {
      icon: 'https://res.cloudinary.com/love1/image/upload/v1645647192/apple-touch-icon_irclue.png',
      url: 'lev',
      priority: 'high'
    }
  },

  updateStrategy: {
    type: 'refetchScope',
    config: { dataKeys: ['halukas'] }
  },

  realtime: {
    scopes: (p) =>
      scopeList([scope('project', p.projectId), decisionScope('tosplit', p.tosplitId)]),
  },
};
