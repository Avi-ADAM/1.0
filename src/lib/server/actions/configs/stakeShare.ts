/**
 * A partner rikma's share of a profit split, from the split to the partner's books
 * (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §1.3, K4).
 *
 *   createStakeTransfer — the split screen drafts the row: it names the giver and the rikma, and
 *                         nobody in it. (The scheduled split writes the same row itself.)
 *   holdStakeTransfer   — a member of the partner rikma takes it on themselves to hold the money,
 *                         or steps back while nothing was sent. Never appointed, never the first
 *                         member by default; until someone does, the share waits.
 *   confirmStakeIncome  — the holder says what arrived. Settling it records the income in the
 *                         partner rikma (`$lib/server/stake/income`).
 *   getStakeIncome      — the partner side's view: what waits for a holder, what the reader holds.
 *
 * There is no "no" here: an amount that did not arrive is a report of what did (0 included), and
 * the rest stays owed — the transfer state machine every money transfer runs on.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { ActionError } from '../errors.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { gqlStr, run, type Exec } from '$lib/server/archive/gql.js';
import { NAME_FIELDS, nameFieldsOf } from '$lib/translation/displayName';
import { loadProjects } from '$lib/server/stake/graph';
import {
  assertPartnerRikmas,
  canStepBack,
  NotAPartnerError,
  openLegs,
  readShareIds,
  releaseLeg,
  takeLeg
} from '$lib/server/stake/shares';
import { shareHasHolder, shareLostHolder } from '$lib/server/stake/shareNotices';
import { recordedStakeIncome, recordStakeIncome } from '$lib/server/stake/income';
import { isStakeLeg, readTransfer, stateOf, type HalukaTransfer } from '$lib/server/money/transfer.js';
import { viewOf, type TransferView } from '$lib/money/transfer/view.js';
import { tellMatured } from '$lib/server/notifications/matured.js';
import { actOnTransfer } from './transferAct.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

const money = (n: unknown) => Math.round(Number(n) * 100) / 100;

/** The people named on a few transfers, with the fields `$nameOf` reads. */
async function people(exec: Exec, ids: readonly (string | null)[]): Promise<Record<string, Record<string, unknown>>> {
  const uniq = [...new Set(ids.filter((id): id is string => !!id))];
  if (!uniq.length) return {};
  const data = await run(
    exec,
    `{ usersPermissionsUsers(filters: { id: { in: [${uniq.map(gqlStr).join(', ')}] } }, pagination: { limit: ${uniq.length} }) { data { id attributes { username ${NAME_FIELDS.join(' ')} } } } }`,
    'stakeShare:people'
  );
  return Object.fromEntries((data?.usersPermissionsUsers?.data ?? []).map((u: any) => [String(u.id), u.attributes ?? {}]));
}

// ─── createStakeTransfer ────────────────────────────────────────────────────

const createHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const exec = execFromContext(context);
  const hostId = String(params.projectId);
  const partnerId = String(params.partnerId);
  const senderId = String(params.senderId);
  const amount = money(params.amount);
  if (!(amount > 0)) throw new ActionError('VALIDATION_FAILED', 'A transfer needs an amount above zero');

  const host = (await loadProjects(exec, [hostId]))[hostId];
  if (!host?.memberIds.includes(senderId)) {
    throw new ActionError('VALIDATION_FAILED', 'Only a member of this rikma can hold the money its split moves');
  }
  try {
    await assertPartnerRikmas(exec, hostId, [{ toProject: partnerId }]);
  } catch (e) {
    if (e instanceof NotAPartnerError) throw new ActionError('VALIDATION_FAILED', e.message);
    throw e;
  }

  const created = await strapi.execute(
    '69createHaluka',
    {
      data: {
        project: hostId,
        usersend: senderId,
        recive_project: partnerId,
        amount,
        matbea: '2',
        confirmed: false,
        publishedAt: new Date().toISOString()
      }
    },
    context.jwt,
    context.fetch
  );
  const halukaId = created?.data?.createHaluka?.data?.id;
  if (!halukaId) throw new Error(`The transfer to rikma ${partnerId} was not created: ${JSON.stringify(created?.errors ?? 'no id')}`);
  return { data: { halukaId: String(halukaId), partnerId, amount }, updateStrategy: { type: 'none' as const } };
};

export const createStakeTransferConfig: ActionConfig = {
  key: 'createStakeTransfer',
  description:
    "Draft the transfer of a partner rikma's share in a profit split. It names the rikma and no person: a member of that rikma volunteers to hold the money after the split is agreed.",
  graphqlOperation: createHandler,
  paramSchema: {
    projectId: { type: 'string', required: true, description: 'The rikma whose profit is split' },
    partnerId: { type: 'string', required: true, description: 'The rikma that holds a share in it' },
    senderId: { type: 'string', required: true, description: 'The member who holds the money now' },
    amount: { type: 'number', required: true }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be logged in' },
    { type: 'projectMember', config: { projectIdParam: 'projectId' }, errorMessage: 'Only a member of the rikma can propose its split' }
  ],
  updateStrategy: { type: 'none' },
  // A draft: nothing shows it until the split that links it is proposed, and that one publishes.
  realtime: { scopes: () => [] }
};

// ─── holdStakeTransfer ──────────────────────────────────────────────────────

const holdHandler: ActionExecutionHandler = async (params, context, { notifier }) => {
  const exec = execFromContext(context);
  const me = String(context.userId);
  const partnerId = String(params.projectId);
  const tosplitId = String(params.tosplitId);
  const release = params.release === true;

  const legs = await openLegs(exec, tosplitId, partnerId);
  if (!legs.length) throw new ActionError('NOT_FOUND', 'stake.errors.noShare');
  const { projectId: hostId, projectName: hostName, currency } = legs[0];
  const partnerName = legs[0].receiveProjectName;
  const result = (moved: HalukaTransfer[]) => ({
    data: { tosplitId, hostId, partnerId, held: !release, halukaIds: moved.map((h) => h.id) },
    updateStrategy: { type: 'none' as const }
  });

  if (release) {
    const mine = legs.filter((h) => h.receiverId === me);
    if (!mine.length) throw new ActionError('FORBIDDEN', 'stake.errors.notHolder');
    const free = mine.filter((h) => canStepBack(h));
    if (!free.length) throw new ActionError('CONFLICT', 'stake.errors.alreadySent');
    for (const h of free) await releaseLeg(exec, h);
    tellMatured(
      shareLostHolder({
        hostId,
        hostName,
        partnerId,
        partnerName,
        amount: free.reduce((sum, h) => sum + h.amount, 0),
        currency,
        giverIds: free.map((h) => h.senderId).filter((id) => id !== me)
      }),
      context.fetch,
      notifier
    ).catch(() => {});
    return result(free);
  }

  // One holder for the whole share: another member's word stands until they step back.
  if (legs.some((h) => h.receiverId && h.receiverId !== me)) throw new ActionError('CONFLICT', 'stake.errors.held');
  const waiting = legs.filter((h) => !h.receiverId);
  for (const h of waiting) await takeLeg(exec, h, me);
  if (waiting.length) {
    const names = await people(exec, [me]);
    tellMatured(
      shareHasHolder({
        hostId,
        hostName,
        partnerName,
        holder: names[me],
        currency,
        givers: waiting.filter((h) => h.senderId !== me).map((h) => ({ userId: h.senderId, amount: h.amount }))
      }),
      context.fetch,
      notifier
    ).catch(() => {});
  }
  return result(waiting);
};

export const holdStakeTransferConfig: ActionConfig = {
  key: 'holdStakeTransfer',
  description:
    "A member of a partner rikma takes it on themselves to hold the rikma's share of another rikma's split — or steps back (release) while nothing was sent yet.",
  graphqlOperation: holdHandler,
  paramSchema: {
    projectId: { type: 'string', required: true, description: 'The partner rikma, the one the money is for' },
    tosplitId: { type: 'string', required: true, description: 'The split the share comes from' },
    release: { type: 'boolean', required: false, description: 'Step back instead: the share waits for someone else' }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be logged in' },
    { type: 'projectMember', config: { projectIdParam: 'projectId' }, errorMessage: 'Only a member of the rikma can hold its money' }
  ],
  access: ['user'],
  updateStrategy: { type: 'none' },
  realtime: {
    scopes: (p, r) => scopeList([scope('project', p.projectId), scope('project', r?.data?.hostId), scope('split', p.tosplitId)])
  }
};

// ─── confirmStakeIncome ─────────────────────────────────────────────────────

const confirmHandler: ActionExecutionHandler = async (params, context, deps) => {
  const exec = execFromContext(context);
  const h = await readTransfer(exec, String(params.halukaId));
  if (!h || !isStakeLeg(h)) throw new ActionError('NOT_FOUND', 'stake.errors.noShare');
  if (h.receiverId !== String(context.userId)) throw new ActionError('FORBIDDEN', 'stake.errors.notHolder');

  // Already received, and only its income is missing (that write failed when it settled).
  const state = stateOf(h, Date.now());
  if (state.status === 'settled') {
    const stakeIncome = await recordStakeIncome(exec, h, state);
    return {
      data: { halukaId: h.id, projectId: h.projectId, partnerId: h.receiveProjectId, tosplitId: h.tosplitId, stakeIncome },
      updateStrategy: { type: 'none' as const }
    };
  }
  return actOnTransfer({ ...params, act: params.act ?? 'receivedFull' }, context, deps, 'receiver');
};

export const confirmStakeIncomeConfig: ActionConfig = {
  key: 'confirmStakeIncome',
  description:
    "The member who holds a partner rikma's share says what arrived: receivedFull (default) / receivedPartial / receivedNone (=0) / notYet / proposeDelay / approveDelay. A settled receipt is recorded as the partner rikma's income.",
  graphqlOperation: confirmHandler,
  paramSchema: {
    halukaId: { type: 'string', required: true, description: 'The transfer' },
    act: { type: 'string', required: false, description: 'receivedFull unless said otherwise' },
    amount: { type: 'number', required: false, description: 'For receivedPartial' },
    why: { type: 'string', required: false, description: 'Free text shown to the giver' },
    dueAt: { type: 'string', required: false, description: 'ISO date — for proposeDelay' }
  },
  // The holder is checked against the transfer itself: the money is with them, whatever they are a member of.
  authRules: [{ type: 'jwt', errorMessage: 'Must be logged in' }],
  access: ['user'],
  updateStrategy: { type: 'none' },
  realtime: {
    scopes: (p, r) =>
      scopeList([
        scope('project', r?.data?.partnerId),
        scope('project', r?.data?.projectId),
        scope('split', p.halukaId),
        scope('split', r?.data?.tosplitId)
      ])
  }
};

// ─── getStakeIncome ─────────────────────────────────────────────────────────

type Named = { userId: string; username: string } & ReturnType<typeof nameFieldsOf>;

export interface StakeShareLeg {
  halukaId: string;
  amount: number;
  giver: Named | null;
  status: string;
  /** What the reader may do on it — only when they hold the share. */
  view: TransferView | null;
}

export interface StakeShare {
  key: string;
  tosplitId: string | null;
  host: { id: string; name: string };
  partner: { id: string; name: string };
  /** The host's currency: what is owed is owed in it. */
  currency: string | null;
  amount: number;
  /** Null: nobody took it yet, and the share waits. */
  holder: Named | null;
  iHold: boolean;
  /** Nothing was sent yet, so the reader may still step back. */
  canRelease: boolean;
  legs: StakeShareLeg[];
}

const readHandler: ActionExecutionHandler = async (params, context) => {
  const exec = execFromContext(context);
  const me = String(context.userId);
  const now = Date.now();
  const ids = await readShareIds(exec, me, params.projectId ? String(params.projectId) : null);

  // A settled transfer comes back only while its income is missing from the partner's books.
  const recorded = await recordedStakeIncome(exec, ids.settled);
  const wanted = [...ids.open, ...ids.settled.filter((id) => !recorded[id])];
  const rows = (await Promise.all(wanted.map((id) => readTransfer(exec, id)))).filter(
    (h): h is HalukaTransfer => h != null && isStakeLeg(h) && (!h.confirmed || h.amount > 0)
  );

  const names = await people(exec, rows.flatMap((h) => [h.senderId, h.receiverId]));
  const named = (id: string | null): Named | null =>
    id ? { userId: id, ...nameFieldsOf(names[id]), username: String(names[id]?.username ?? '') } : null;

  const shares = new Map<string, StakeShare>();
  for (const h of rows) {
    const key = `${h.receiveProjectId}:${h.tosplitId ?? h.id}:${h.receiverId ?? ''}`;
    const iHold = h.receiverId === me;
    const share = shares.get(key) ?? {
      key,
      tosplitId: h.tosplitId,
      host: { id: String(h.projectId ?? ''), name: h.projectName },
      partner: { id: String(h.receiveProjectId), name: h.receiveProjectName },
      currency: h.currency,
      amount: 0,
      holder: named(h.receiverId),
      iHold,
      canRelease: false,
      legs: []
    };
    const state = stateOf(h, now);
    share.amount = money(share.amount + h.amount);
    share.canRelease ||= iHold && canStepBack(h, now);
    share.legs.push({
      halukaId: h.id,
      amount: h.amount,
      giver: named(h.senderId),
      status: state.status,
      view: iHold ? viewOf(state, 'receiver', now) : null
    });
    shares.set(key, share);
  }
  return { data: { shares: [...shares.values()] }, updateStrategy: { type: 'none' as const } };
};

export const getStakeIncomeConfig: ActionConfig = {
  key: 'getStakeIncome',
  description:
    "Read the profit shares coming to the reader's rikmas from rikmas they are partners in: which wait for someone to hold the money, and what the reader who holds one can do.",
  graphqlOperation: readHandler,
  paramSchema: { projectId: { type: 'string', required: false, description: 'One partner rikma; all of mine without it' } },
  // Only shares of rikmas the caller is a member of are ever queried.
  authRules: [{ type: 'jwt', errorMessage: 'Must be logged in' }],
  access: ['user'],
  updateStrategy: { type: 'none' }
};
