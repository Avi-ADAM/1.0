/**
 * Actions: transferAct + getTransfer (docs/inprogress/PLAN_MONEY_TRANSFER_CONSENT.md T2).
 *
 * One act on one money transfer (Haluka), by one of its two sides:
 *   sender   — sent (optionally a smaller amount: the rest opens as its own leg),
 *              willTopUp / reaffirm in answer to a short report;
 *   receiver — receivedFull / receivedPartial(amount) / receivedNone (= received 0) / notYet;
 *   either   — proposeDelay(dueAt) / approveDelay: asking for time instead of being late
 *              (the sender opens it, the other side approves or counters, silence approves).
 *
 * There is no "reject": "I received nothing" is a report of 0 and keeps the transfer open.
 * The side is never a parameter — it is read off the Haluka (usersend / userrecive) against the
 * signed-in user, so nobody can report for the other side. The rules are the state machine's
 * (`$lib/money/transfer/state`); this file only loads, checks the role, and tells the other side.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { awaitsHolder, isStakeLeg, readTransfer, receiverUrlOf, roleOf, stateOf, transact } from '$lib/server/money/transfer.js';
import { shareReceived } from '$lib/server/stake/shareNotices.js';
import { transferNotices } from '$lib/server/money/transferNotices.js';
import { tellMatured } from '$lib/server/notifications/matured.js';
import { eventFor, viewOf, type TransferAct } from '$lib/money/transfer/view.js';
import { TransferError, type TransferEvent } from '$lib/money/transfer/state.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

const ACTS: readonly TransferAct[] = [
  'sent',
  'receivedFull',
  'receivedPartial',
  'receivedNone',
  'notYet',
  'willTopUp',
  'reaffirm',
  'proposeDelay',
  'approveDelay'
];

const getTransferHandler: ActionExecutionHandler = async (params, context) => {
  const exec = execFromContext(context);
  const h = await readTransfer(exec, String(params.halukaId));
  if (!h) throw new Error('Transfer not found');
  const role = roleOf(h, context.userId);
  if (!role) throw new Error('Only the two sides of a transfer can read its state');
  const now = Date.now();
  const view = viewOf(stateOf(h, now), role, now);
  // A partner rikma's share nobody there holds yet: there is no one to pay, so nothing is offered.
  const waiting = awaitsHolder(h);
  return {
    data: {
      enabled: true,
      halukaId: h.id,
      currency: h.currency,
      view: waiting ? { ...view, acts: [], clockUntil: null } : view,
      awaitsHolder: waiting,
      toRikma: isStakeLeg(h) ? { id: h.receiveProjectId, name: h.receiveProjectName } : null
    },
    updateStrategy: { type: 'none' as const }
  };
};

/**
 * `as: 'receiver'` is for the member who holds a partner rikma's share (`confirmStakeIncome`): the
 * same person can also be the giver, as a member of both rikmas, and `roleOf` would then read every
 * act of theirs as the giver's. The caller has already checked they are the receiver.
 */
export const actOnTransfer = async (
  params: Record<string, any>,
  context: Parameters<ActionExecutionHandler>[1],
  { strapi, notifier }: Parameters<ActionExecutionHandler>[2],
  as?: 'receiver'
) => {
  const act = String(params.act) as TransferAct;
  if (!ACTS.includes(act)) throw new Error(`Unknown act "${act}"`);
  const amount = params.amount == null || params.amount === '' ? undefined : Number(params.amount);
  if (amount != null && !Number.isFinite(amount)) throw new Error('amount must be a number');
  const why = params.why ? String(params.why).slice(0, 2000) : undefined;
  const evidence = Array.isArray(params.evidence)
    ? params.evidence.map((e: unknown) => String(e).slice(0, 500)).slice(0, 10)
    : undefined;
  const dueAt = params.dueAt == null || params.dueAt === '' ? undefined : Date.parse(String(params.dueAt));
  if (dueAt != null && !Number.isFinite(dueAt)) throw new Error('dueAt must be a date');

  const exec = execFromContext(context);
  const runQid = (qid: string, vars: Record<string, unknown>) => strapi.execute(qid, vars, context.jwt, context.fetch);

  let role: 'sender' | 'receiver' | null = null;
  let event: TransferEvent | null = null;
  try {
    const res = await transact({ exec, runQid }, String(params.halukaId), (s, h) => {
      role = as === 'receiver' && h.receiverId === String(context.userId) ? 'receiver' : roleOf(h, context.userId);
      if (!role) throw new Error('Only the two sides of a transfer can act on it');
      if (awaitsHolder(h)) throw new Error('transfer_refused:no_holder');
      event = eventFor(s, role, act, { amount, why, evidence, dueAt });
      return event;
    });

    const notices = transferNotices({
      projectId: res.haluka.projectId,
      projectName: res.haluka.projectName,
      currency: res.haluka.currency,
      senderId: res.haluka.senderId,
      receiverId: res.haluka.receiverId,
      receiverUrl: receiverUrlOf(res.haluka),
      event: event!,
      before: res.before,
      after: res.state,
      topUps: res.topUps
    });
    if (res.stakeIncome && !res.stakeIncome.already) {
      notices.push(
        shareReceived({
          partnerId: res.stakeIncome.partnerId,
          hostName: res.haluka.projectName,
          amount: res.stakeIncome.amount,
          currency: res.stakeIncome.currency,
          holderId: res.haluka.receiverId
        })
      );
    }
    tellMatured(notices, context.fetch, notifier).catch(() => {});

    const now = Date.now();
    return {
      data: {
        halukaId: res.haluka.id,
        projectId: res.haluka.projectId,
        tosplitId: res.haluka.tosplitId,
        currency: res.haluka.currency,
        view: viewOf(res.state, role!, now),
        topUps: res.topUps,
        consensus: res.receipt?.consensus ?? false,
        dealParts: res.receipt?.dealParts ?? [],
        partnerId: isStakeLeg(res.haluka) ? res.haluka.receiveProjectId : null,
        stakeIncome: res.stakeIncome
      },
      updateStrategy: { type: 'none' as const }
    };
  } catch (e) {
    if (e instanceof TransferError) throw new Error(`transfer_refused:${e.code}`);
    throw e;
  }
};

export const transferActHandler: ActionExecutionHandler = (params, context, deps) => actOnTransfer(params, context, deps);

const auth: ActionConfig['authRules'] = [
  { type: 'jwt' },
  {
    type: 'projectMember',
    config: { projectIdParam: 'projectId' },
    errorMessage: 'Must be a project member to act on a money transfer'
  }
];

export const getTransferConfig: ActionConfig = {
  key: 'getTransfer',
  description: "Read one money transfer's state (status, clock, what this side may do) — for its two sides only.",
  graphqlOperation: getTransferHandler,
  paramSchema: {
    halukaId: { type: 'string', required: true, description: 'Haluka record ID' },
    projectId: { type: 'string', required: true, description: 'Project ID (for auth)' }
  },
  authRules: auth,
  updateStrategy: { type: 'none' }
};

export const transferActConfig: ActionConfig = {
  key: 'transferAct',
  description:
    'One side of a money transfer acts on it: sent / receivedFull / receivedPartial / receivedNone (=0) / notYet / willTopUp / reaffirm / proposeDelay / approveDelay. Never a reject.',
  graphqlOperation: transferActHandler,
  paramSchema: {
    halukaId: { type: 'string', required: true, description: 'Haluka record ID' },
    projectId: { type: 'string', required: true, description: 'Project ID (for auth)' },
    act: { type: 'string', required: true, description: ACTS.join(' | ') },
    amount: { type: 'number', required: false, description: 'For sent (partial) and receivedPartial' },
    why: { type: 'string', required: false, description: 'Free text shown to the other side' },
    dueAt: { type: 'string', required: false, description: 'ISO date — for proposeDelay' },
    evidence: { type: 'array', required: false, description: 'References: bank transfer number, link to a screenshot' }
  },
  authRules: auth,
  updateStrategy: { type: 'none' },
  realtime: {
    scopes: (p, r) =>
      scopeList([
        scope('project', p.projectId),
        scope('split', p.halukaId),
        scope('split', r?.data?.tosplitId),
        // A partner rikma's share: its own page follows what the giver does here.
        scope('project', r?.data?.partnerId),
        ...((r?.data?.dealParts ?? []) as Array<{ sheirutId?: string }>).map((d) => scope('deal', d.sheirutId))
      ])
  }
};
