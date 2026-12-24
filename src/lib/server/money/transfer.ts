/**
 * The server side of a transfer's state machine (docs/inprogress/PLAN_MONEY_TRANSFER_CONSENT.md T2).
 *
 * Load a Haluka → its `TransferState`, apply one event, write it back, keep its one clock in
 * step, open any top-up leg the event split off, and — when it settled — run the same receipt
 * every path runs (`finishReceipt`). The actions and the timegrama handler are shells around
 * `transact`; the rules themselves live in `$lib/money/transfer/state`.
 *
 * Transport is injected twice, because Strapi is reached two ways: raw GraphQL for the new
 * fields (`exec`, no qid whitelist on the server) and the vetted qids `finishReceipt` already
 * uses (`runQid`). The action passes the caller's JWT for both; the clock passes the service.
 */

import {
  applyEvent,
  createTransfer,
  defaultClocks,
  type Party,
  type TransferClocks,
  type TransferEffect,
  type TransferEvent,
  type TransferState
} from '$lib/money/transfer/state';
import { dateField, enumField, fields, gqlStr, jsonField, numField, run, strField, type Exec } from '$lib/server/archive/gql';
import { calcDeadlineMs } from '$lib/server/actions/configs/actionUtils';
import { finishReceipt, type FinishReceiptResult, type RunQid } from '$lib/server/haluka/finishReceipt';
import { recordStakeIncome, type StakeIncomeResult } from '$lib/server/stake/income';

export interface HalukaTransfer {
  id: string;
  amount: number;
  senderId: string | null;
  /** Who holds the money at the other end. Null on a partner rikma's share until one of its members takes it. */
  receiverId: string | null;
  /** The rikma this money is for, when it is a rikma's share and not a person's (PLAN_RIKMA_AS_PARTNER §1.3). */
  receiveProjectId: string | null;
  receiveProjectName: string;
  receiveCurrency: string | null;
  isSiteShare: boolean;
  /** The split was agreed — the transfer is owed. */
  ushar: boolean;
  projectId: string | null;
  projectName: string;
  restime: string | null;
  currency: string | null;
  tosplitId: string | null;
  matbeaId: string | null;
  entryCurrency: string | null;
  entryRate: number | null;
  confirmed: boolean;
  senderconf: boolean;
  createdAt: number;
  timegramaId: string | null;
  timegramaDone: boolean;
  /** The state as stored; null on a Haluka that never went through the clock (legacy). */
  stored: TransferState | null;
}

export function clocksFor(restime: string | null): TransferClocks {
  return defaultClocks(calcDeadlineMs(restime ?? 'feh'));
}

const READ = (id: string) => `{ haluka(id: ${gqlStr(id)}) { data { id attributes {
  amount confirmed senderconf createdAt transferStatus transfer entryCurrency entryRate isSiteShare ushar
  usersend { data { id } }
  userrecive { data { id } }
  recive_project { data { id attributes { projectName currencyCode } } }
  matbea { data { id } }
  tosplit { data { id } }
  timegrama { data { id attributes { done } } }
  project { data { id attributes { projectName restime currencyCode } } }
} } } }`;

const idOf = (rel: any): string | null => (rel?.data?.id != null ? String(rel.data.id) : null);

export async function readTransfer(exec: Exec, id: string): Promise<HalukaTransfer | null> {
  const data = await run(exec, READ(id), 'transfer:read');
  const h = data?.haluka?.data;
  if (!h) return null;
  const a = h.attributes ?? {};
  const p = a.project?.data?.attributes ?? {};
  const rp = a.recive_project?.data?.attributes ?? {};
  return {
    id: String(h.id),
    amount: Number(a.amount ?? 0),
    senderId: idOf(a.usersend),
    receiverId: idOf(a.userrecive),
    receiveProjectId: idOf(a.recive_project),
    receiveProjectName: rp.projectName ?? '',
    receiveCurrency: rp.currencyCode ?? null,
    isSiteShare: a.isSiteShare === true,
    ushar: a.ushar === true,
    projectId: idOf(a.project),
    projectName: p.projectName ?? '',
    restime: p.restime ?? null,
    currency: p.currencyCode ?? null,
    tosplitId: idOf(a.tosplit),
    matbeaId: idOf(a.matbea),
    entryCurrency: a.entryCurrency ?? null,
    entryRate: a.entryRate != null ? Number(a.entryRate) : null,
    confirmed: !!a.confirmed,
    senderconf: !!a.senderconf,
    createdAt: a.createdAt ? Date.parse(a.createdAt) : Date.now(),
    timegramaId: idOf(a.timegrama),
    timegramaDone: !!a.timegrama?.data?.attributes?.done,
    stored: isState(a.transfer) ? (a.transfer as TransferState) : null
  };
}

/**
 * A partner rikma's share of a split (PLAN_RIKMA_AS_PARTNER §1.3). A site-share leg also names
 * a receiving rikma, and settles through its own decision — it is never one of these.
 */
export const isStakeLeg = (h: Pick<HalukaTransfer, 'receiveProjectId' | 'isSiteShare'>): boolean =>
  h.receiveProjectId != null && !h.isSiteShare;

/** The share waits: nobody in the partner rikma took it on themselves to hold the money yet. */
export const awaitsHolder = (h: HalukaTransfer): boolean => isStakeLeg(h) && h.receiverId == null;

/** Where the receiving side acts on this transfer: a holder may not be a member of the host at all. */
export const receiverUrlOf = (h: HalukaTransfer): string | undefined =>
  isStakeLeg(h) ? `/moach/${h.receiveProjectId}/stakes` : undefined;

function isState(v: unknown): boolean {
  const s = v as TransferState;
  return !!s && typeof s === 'object' && typeof s.status === 'string' && Array.isArray(s.rounds);
}

/**
 * The state of a Haluka, including one that predates the clock. A legacy row is read as it
 * stands: received ⇒ settled; marked sent ⇒ sent, with its receipt clock starting now (it never
 * had one, and silence may only confirm from the moment a clock was visible); otherwise due.
 */
export function stateOf(h: HalukaTransfer, now: number): TransferState {
  if (h.stored) return h.stored;
  const clocks = clocksFor(h.restime);
  let s = createTransfer(Math.max(h.amount, 0.01), h.createdAt, clocks);
  if (h.confirmed) {
    s = { ...s, status: 'settled', receivedAmount: s.amount, settledBy: 'receiver', settledAt: now, clock: null };
  } else if (h.senderconf) {
    s = applyEvent(s, { type: 'sent', by: 'sender' }, now, clocks).state;
  }
  return s;
}

export function roleOf(h: HalukaTransfer, userId: string | null | undefined): Party | null {
  if (userId == null) return null;
  if (h.senderId === String(userId)) return 'sender';
  if (h.receiverId === String(userId)) return 'receiver';
  return null;
}

const STATUS = ['due', 'sent', 'short', 'disputed', 'settled'] as const;
const SETTLED_BY = ['receiver', 'silence', 'mediator'] as const;

function stateFields(s: TransferState): string {
  return fields(
    enumField('transferStatus', s.status, STATUS),
    jsonField('transfer', s),
    numField('amount', s.amount),
    dateField('dueAt', new Date(s.dueAt)),
    s.overdueAt != null ? dateField('overdueAt', new Date(s.overdueAt)) : null,
    s.settledAt != null ? dateField('settledAt', new Date(s.settledAt)) : null,
    enumField('settledBy', s.settledBy, SETTLED_BY),
    // The legacy flag readers still look at. `confirmed` is left to finishReceipt, which is
    // the one place allowed to flip it (it is what guards the split's distribution).
    s.sentAt != null || s.status === 'settled' ? 'senderconf: true' : null
  );
}

/** Keep the Haluka's one clock in step with the state: move it, reopen it, or close it. */
async function syncClock(exec: Exec, halukaId: string, tg: { id: string | null; done: boolean }, s: TransferState) {
  if (s.clock) {
    const date = dateField('date', new Date(s.clock.until));
    if (tg.id) {
      await run(
        exec,
        `mutation { updateTimegrama(id: ${gqlStr(tg.id)}, data: { ${fields(date, strField('whatami', 'haluka'), 'done: false')} }) { data { id } } }`,
        'transfer:clock'
      );
    } else {
      await run(
        exec,
        `mutation { createTimegrama(data: { ${fields(date, strField('whatami', 'haluka'), strField('haluka', halukaId), 'done: false')} }) { data { id } } }`,
        'transfer:clock'
      );
    }
  } else if (tg.id && !tg.done) {
    await run(exec, `mutation { updateTimegrama(id: ${gqlStr(tg.id)}, data: { done: true }) { data { id } } }`, 'transfer:clock');
  }
}

async function openTopUp(exec: Exec, h: HalukaTransfer, fx: TransferEffect, now: number): Promise<string | null> {
  const leg = createTransfer(fx.amount, now, clocksFor(h.restime), fx.inherit);
  const created = await run(
    exec,
    `mutation { createHaluka(data: { ${fields(
      strField('usersend', h.senderId),
      strField('userrecive', h.receiverId),
      strField('recive_project', h.receiveProjectId),
      isStakeLeg(h) && h.ushar ? 'ushar: true' : null,
      strField('project', h.projectId),
      strField('tosplit', h.tosplitId),
      strField('matbea', h.matbeaId),
      strField('entryCurrency', h.entryCurrency),
      numField('entryRate', h.entryRate),
      strField('topUpOf', h.id),
      'confirmed: false',
      'senderconf: false',
      stateFields(leg),
      dateField('publishedAt', new Date(now))
    )} }) { data { id } } }`,
    'transfer:topUp'
  );
  const id = created?.createHaluka?.data?.id ? String(created.createHaluka.data.id) : null;
  if (id) await syncClock(exec, id, { id: null, done: false }, leg);
  return id;
}

/**
 * Start the pay clock on a transfer the rikma has just agreed to (T3). A Haluka is drafted
 * while its split is still a proposal, so nothing is owed until the split is applied — this is
 * called from that moment (`applyTosplitApproval`), and the clock runs from now, not from the
 * row's creation.
 *
 * Idempotent and conservative: a row that already carries a state, or that either side already
 * touched the legacy way (`senderconf` / `confirmed`), is left as it is. Returns whether a clock
 * was opened.
 *
 * A partner rikma's share has nobody to pay until one of its members agrees to hold the money, so
 * its clock starts then (`holdStakeTransfer`), never at the approval: the giver would be marked
 * late for a transfer that has no address.
 */
export async function openPayClock(exec: Exec, halukaId: string, now = Date.now()): Promise<boolean> {
  const h = await readTransfer(exec, halukaId);
  if (!h || h.stored || h.confirmed || h.senderconf || !(h.amount > 0) || awaitsHolder(h)) return false;
  const s = createTransfer(h.amount, now, clocksFor(h.restime));
  await run(
    exec,
    `mutation { updateHaluka(id: ${gqlStr(h.id)}, data: { ${stateFields(s)} }) { data { id } } }`,
    'transfer:open'
  );
  await syncClock(exec, h.id, { id: h.timegramaId, done: h.timegramaDone }, s);
  return true;
}

export interface TransactResult {
  haluka: HalukaTransfer;
  before: TransferState;
  state: TransferState;
  topUps: { id: string | null; amount: number }[];
  receipt: FinishReceiptResult | null;
  /** The income this receipt recorded in the partner rikma; null when the leg is not a rikma's share. */
  stakeIncome: StakeIncomeResult | null;
}

/**
 * Apply one event to one Haluka and carry out everything it implies. `TransferError` from the
 * state machine propagates unchanged — an act the state does not allow writes nothing.
 */
export async function transact(
  deps: { exec: Exec; runQid: RunQid },
  halukaId: string,
  event: TransferEvent | ((s: TransferState, h: HalukaTransfer) => TransferEvent),
  now = Date.now()
): Promise<TransactResult> {
  const h = await readTransfer(deps.exec, halukaId);
  if (!h) throw new Error(`Haluka ${halukaId} not found`);
  const before = stateOf(h, now);
  const ev = typeof event === 'function' ? event(before, h) : event;
  const { state, effects } = applyEvent(before, ev, now, clocksFor(h.restime));

  await run(
    deps.exec,
    `mutation { updateHaluka(id: ${gqlStr(h.id)}, data: { ${stateFields(state)} }) { data { id } } }`,
    'transfer:write'
  );
  await syncClock(deps.exec, h.id, { id: h.timegramaId, done: h.timegramaDone }, state);

  const topUps: TransactResult['topUps'] = [];
  for (const fx of effects) {
    try {
      topUps.push({ id: await openTopUp(deps.exec, h, fx, now), amount: fx.amount });
    } catch (e) {
      // The leg itself is already right; a missing top-up is visible as an open gap on it.
      console.error(`[transfer] top-up of ${fx.amount} on haluka ${h.id} failed:`, e);
      topUps.push({ id: null, amount: fx.amount });
    }
  }

  let receipt: FinishReceiptResult | null = null;
  if (state.status === 'settled' && before.status !== 'settled') {
    receipt = await finishReceipt(deps.runQid, h.id);
  }
  let stakeIncome: StakeIncomeResult | null = null;
  if (receipt && isStakeLeg(h)) {
    try {
      stakeIncome = await recordStakeIncome(deps.exec, h, state, now);
    } catch (e) {
      // The money is received either way. The partner rikma's page shows a received share with no
      // income beside it, and `confirmStakeIncome` on it writes the missing row.
      console.error(`[transfer] haluka ${h.id} is received but rikma ${h.receiveProjectId}'s income was not recorded:`, e);
    }
  }
  return { haluka: h, before, state, topUps, receipt, stakeIncome };
}
