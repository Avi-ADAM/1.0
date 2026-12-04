/**
 * A money transfer between two people, as a state machine
 * (docs/inprogress/PLAN_MONEY_TRANSFER_CONSENT.md §3).
 *
 * Pure: no I/O, no clock of its own. Every function takes `now` and returns a
 * new state plus the side effects the caller must carry out (open a top-up
 * leg). The server actions and the timegrama handler are thin shells around
 * `applyEvent`; this file is the only place the rules live.
 *
 * The rules, in one breath:
 *  - Each side is sovereign over its own report. "Sent" is the sender's, "received X" is the
 *    receiver's, and neither can write the other's.
 *  - Silence confirms only what is on the table. After "sent", the receiver's silence = received.
 *    Before "sent" nothing is on the table, so silence only marks the sender as late.
 *  - "I received nothing" is "I received 0": a counter, never a veto. It closes nothing.
 *  - The agreed part settles at once. Only the gap stays open, as its own leg.
 *  - A fact is never settled by a majority. Head-to-head goes to `disputed`, and only a version
 *    both sides sign (or let mature in silence) settles it.
 */

export type TransferStatus = 'due' | 'sent' | 'short' | 'disputed' | 'settled';
export type Party = 'sender' | 'receiver';
export type Actor = Party | 'mediator' | 'system';
export type SettledBy = 'receiver' | 'silence' | 'mediator';
export type ClockKind = 'pay' | 'delay' | 'receipt' | 'short' | 'mediation';

export interface TransferClock {
  kind: ClockKind;
  /** ms epoch */
  until: number;
}

export interface TransferRound {
  order: number;
  by: Actor;
  at: number;
  claim:
    | 'created'
    | 'sent'
    | 'received'
    | 'notYet'
    | 'delay'
    | 'delayApproved'
    | 'willTopUp'
    | 'reaffirm'
    | 'mediation'
    | 'mediationSigned'
    | 'overdue'
    | 'matured';
  amount?: number;
  dueAt?: number;
  why?: string;
  evidence?: string[];
}

export interface PendingDelay {
  dueAt: number;
  by: Party;
}

export interface Mediation {
  amount: number;
  signed: Party[];
}

export interface TransferState {
  /** What this leg owes. Shrinks when a part of it is split off into a top-up leg. */
  amount: number;
  status: TransferStatus;
  /** End of the pay clock. Moves only by an agreed (or silently matured) delay. */
  dueAt: number;
  /** Stamped the first time the pay clock ran out with nothing done. Never cleared: history. */
  overdueAt: number | null;
  sentAt: number | null;
  sentAmount: number | null;
  /** The receiver's own report — what reached them. */
  receivedAmount: number | null;
  settledBy: SettledBy | null;
  settledAt: number | null;
  clock: TransferClock | null;
  pendingDelay: PendingDelay | null;
  /** "Not visible yet" may be said once per leg. */
  notYetUsed: boolean;
  /** The sender reaffirmed "I sent it all" against a short report. */
  reaffirmed: boolean;
  mediation: Mediation | null;
  rounds: TransferRound[];
}

export interface TransferClocks {
  /** Pay clock: from creation (or an agreed delay) to "late". */
  payMs: number;
  /** Receipt clock: from "sent" until silence confirms. */
  receiptMs: number;
  /** How long the sender has to answer a short report. */
  shortMs: number;
  /** How long a delay proposal stays open before silence approves it. */
  delayMs: number;
  /** How much "not visible yet" extends the receipt clock. */
  notYetMs: number;
  /** How long a mediator's version stays open before silence approves it. */
  mediationMs: number;
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * The defaults the plan proposes (§9 Q1): a rikma's restime can be a few hours, which is too
 * short for a bank transfer, so paying gets at least three days. Answering is the rikma's pace.
 */
export function defaultClocks(restimeMs: number): TransferClocks {
  const r = Math.max(0, restimeMs);
  return {
    payMs: Math.max(r, 3 * DAY),
    receiptMs: r,
    shortMs: r,
    delayMs: r,
    notYetMs: 3 * DAY,
    mediationMs: r
  };
}

/**
 * A part of the debt the caller must open as a new leg (`Haluka.topUpOf` → this one).
 *
 * `inherit` null = a fresh pay clock (the sender said so himself: an honest partial send or
 * "right, I'll complete it"). Otherwise the gap is money that was never sent although the
 * sender said it was, so it keeps the original deadline — and the lateness, when that deadline
 * already passed (§3.1 "retroactive from T1").
 */
export interface TopUpEffect {
  type: 'topUp';
  amount: number;
  inherit: { dueAt: number; overdueAt: number | null } | null;
}
export type TransferEffect = TopUpEffect;

export type TransferEvent =
  | { type: 'sent'; by: Party; amount?: number; why?: string; evidence?: string[] }
  | { type: 'received'; by: Party; amount: number; why?: string }
  | { type: 'notYet'; by: Party }
  | { type: 'proposeDelay'; by: Party; dueAt: number; why?: string }
  | { type: 'approveDelay'; by: Party }
  | { type: 'willTopUp'; by: Party }
  | { type: 'reaffirm'; by: Party; why?: string; evidence?: string[] }
  | { type: 'mediate'; by: Actor; amount: number; why?: string }
  | { type: 'signMediation'; by: Party }
  | { type: 'clock'; kind: ClockKind };

export type TransferErrorCode =
  | 'not_your_report'
  | 'wrong_status'
  | 'bad_amount'
  | 'bad_date'
  | 'not_yet_used'
  | 'no_pending_delay'
  | 'own_delay'
  | 'no_mediation'
  | 'stale_clock';

export class TransferError extends Error {
  constructor(
    public code: TransferErrorCode,
    message?: string
  ) {
    super(message ? `${code}: ${message}` : code);
    this.name = 'TransferError';
  }
}

export interface ApplyResult {
  state: TransferState;
  effects: TransferEffect[];
}

/** Money compares to the agora: below half an agora is the same amount. */
const EPS = 0.005;
const round2 = (n: number) => Math.round(n * 100) / 100;
const same = (a: number, b: number) => Math.abs(a - b) < EPS;

export function createTransfer(
  amount: number,
  now: number,
  clocks: TransferClocks,
  inherit: TopUpEffect['inherit'] = null
): TransferState {
  if (!Number.isFinite(amount) || amount <= 0) throw new TransferError('bad_amount');
  const dueAt = inherit ? inherit.dueAt : now + clocks.payMs;
  const overdueAt = inherit ? (inherit.overdueAt ?? (now >= dueAt ? dueAt : null)) : null;
  return {
    amount: round2(amount),
    status: 'due',
    dueAt,
    overdueAt,
    sentAt: null,
    sentAmount: null,
    receivedAmount: null,
    settledBy: null,
    settledAt: null,
    // An inherited deadline that already passed starts late, with no pay clock left to run.
    clock: overdueAt == null ? { kind: 'pay', until: dueAt } : null,
    pendingDelay: null,
    notYetUsed: false,
    reaffirmed: false,
    mediation: null,
    rounds: [{ order: 1, by: 'system', at: now, claim: 'created', amount: round2(amount), dueAt }]
  };
}

/** Late = still owed, nothing done, pay clock over, and no delay proposal on the table. */
export function isOverdue(s: TransferState, now: number): boolean {
  return s.status === 'due' && !s.pendingDelay && now >= s.dueAt;
}

/** What is still open on this leg: the full amount until something is reported, then the gap. */
export function remaining(s: TransferState): number {
  if (s.status === 'settled') return 0;
  if (s.receivedAmount == null) return s.amount;
  return round2(Math.max(0, s.amount - s.receivedAmount));
}

/** The version silence would approve right now, or null when silence approves nothing. */
export function standingVersion(
  s: TransferState
): { by: Actor; received: number; clock: ClockKind } | null {
  if (!s.clock) return null;
  switch (s.status) {
    case 'sent':
      return { by: 'sender', received: s.sentAmount ?? s.amount, clock: s.clock.kind };
    case 'short':
      return { by: 'receiver', received: s.receivedAmount ?? 0, clock: s.clock.kind };
    case 'disputed':
      return s.mediation
        ? { by: 'mediator', received: s.mediation.amount, clock: s.clock.kind }
        : null;
    default:
      return null;
  }
}

function clone(s: TransferState): TransferState {
  return {
    ...s,
    pendingDelay: s.pendingDelay ? { ...s.pendingDelay } : null,
    mediation: s.mediation ? { amount: s.mediation.amount, signed: [...s.mediation.signed] } : null,
    clock: s.clock ? { ...s.clock } : null,
    rounds: [...s.rounds]
  };
}

function log(s: TransferState, r: Omit<TransferRound, 'order'>) {
  s.rounds.push({ order: s.rounds.length + 1, ...r });
}

function need(cond: boolean, code: TransferErrorCode, msg?: string): asserts cond {
  if (!cond) throw new TransferError(code, msg);
}

function settle(s: TransferState, received: number, by: SettledBy, now: number) {
  s.status = 'settled';
  s.receivedAmount = round2(received);
  s.settledBy = by;
  s.settledAt = now;
  s.clock = null;
  s.pendingDelay = null;
}

/** The leg closes at what arrived, and the gap becomes a new leg (see `TopUpEffect`). */
function settleWithGap(
  s: TransferState,
  received: number,
  by: SettledBy,
  now: number,
  keepDeadline: boolean
): TransferEffect[] {
  const gap = round2(s.amount - received);
  s.amount = round2(received);
  settle(s, received, by, now);
  if (gap < EPS) return [];
  const inherit = keepDeadline ? { dueAt: s.dueAt, overdueAt: s.overdueAt } : null;
  return [{ type: 'topUp', amount: gap, inherit }];
}

function validAmount(x: number, max: number) {
  need(Number.isFinite(x) && x >= 0 && x <= max + EPS, 'bad_amount', `0..${max}`);
  return round2(Math.min(x, max));
}

export function applyEvent(
  prev: TransferState,
  ev: TransferEvent,
  now: number,
  clocks: TransferClocks
): ApplyResult {
  const s = clone(prev);
  const fx: TransferEffect[] = [];
  need(s.status !== 'settled', 'wrong_status', 'settled');

  switch (ev.type) {
    case 'sent': {
      need(ev.by === 'sender', 'not_your_report');
      need(s.status === 'due', 'wrong_status');
      const a = ev.amount == null ? s.amount : validAmount(ev.amount, s.amount);
      need(a > 0, 'bad_amount', 'sent 0 is not sending');
      log(s, { by: 'sender', at: now, claim: 'sent', amount: a, why: ev.why, evidence: ev.evidence });
      // Sending less than owed is honest, and the rest is still owed: it opens as its own leg
      // on a fresh pay clock — not late, nobody hid anything.
      if (a < s.amount - EPS) {
        fx.push({ type: 'topUp', amount: round2(s.amount - a), inherit: null });
        s.amount = a;
      }
      s.status = 'sent';
      s.sentAt = now;
      s.sentAmount = a;
      s.pendingDelay = null;
      s.clock = { kind: 'receipt', until: now + clocks.receiptMs };
      break;
    }

    case 'received': {
      need(ev.by === 'receiver', 'not_your_report');
      need(s.status !== 'disputed' || !s.mediation, 'wrong_status', 'sign or wait on the mediation');
      const x = validAmount(ev.amount, s.amount);
      log(s, { by: 'receiver', at: now, claim: 'received', amount: x, why: ev.why });
      if (same(x, s.amount)) {
        settle(s, s.amount, 'receiver', now);
        break;
      }
      // Standing again on a short report after the sender reaffirmed: head to head.
      if (s.reaffirmed) {
        s.status = 'disputed';
        s.receivedAmount = x;
        s.clock = null;
        break;
      }
      s.status = 'short';
      s.receivedAmount = x;
      s.pendingDelay = null;
      s.clock = { kind: 'short', until: now + clocks.shortMs };
      break;
    }

    case 'notYet': {
      need(ev.by === 'receiver', 'not_your_report');
      need(s.status === 'sent' && !!s.clock, 'wrong_status');
      need(!s.notYetUsed, 'not_yet_used');
      log(s, { by: 'receiver', at: now, claim: 'notYet' });
      s.notYetUsed = true;
      s.clock = { kind: 'receipt', until: Math.max(s.clock!.until, now) + clocks.notYetMs };
      break;
    }

    case 'proposeDelay': {
      need(s.status === 'due', 'wrong_status');
      need(ev.dueAt > now, 'bad_date');
      // The sender opens it; after that it ping-pongs, and the receiver may counter with a date.
      need(ev.by === 'sender' || !!s.pendingDelay, 'not_your_report');
      log(s, { by: ev.by, at: now, claim: 'delay', dueAt: ev.dueAt, why: ev.why });
      s.pendingDelay = { dueAt: ev.dueAt, by: ev.by };
      s.clock = { kind: 'delay', until: now + clocks.delayMs };
      break;
    }

    case 'approveDelay': {
      need(s.status === 'due', 'wrong_status');
      need(!!s.pendingDelay, 'no_pending_delay');
      need(s.pendingDelay!.by !== ev.by, 'own_delay');
      log(s, { by: ev.by, at: now, claim: 'delayApproved', dueAt: s.pendingDelay!.dueAt });
      applyDelay(s, now);
      break;
    }

    case 'willTopUp': {
      need(ev.by === 'sender', 'not_your_report');
      need(s.status === 'short', 'wrong_status');
      log(s, { by: 'sender', at: now, claim: 'willTopUp', amount: remaining(s) });
      fx.push(...settleWithGap(s, s.receivedAmount ?? 0, 'receiver', now, false));
      break;
    }

    case 'reaffirm': {
      need(ev.by === 'sender', 'not_your_report');
      need(s.status === 'short', 'wrong_status');
      log(s, { by: 'sender', at: now, claim: 'reaffirm', amount: s.amount, why: ev.why, evidence: ev.evidence });
      if (s.reaffirmed) {
        s.status = 'disputed';
        s.clock = null;
        break;
      }
      // Back on the table: "it all arrived". The receiver answers, or silence confirms it.
      s.reaffirmed = true;
      s.status = 'sent';
      s.sentAmount = s.amount;
      s.clock = { kind: 'receipt', until: now + clocks.receiptMs };
      break;
    }

    case 'mediate': {
      need(s.status === 'disputed', 'wrong_status');
      const m = validAmount(ev.amount, s.amount);
      log(s, { by: ev.by, at: now, claim: 'mediation', amount: m, why: ev.why });
      s.mediation = { amount: m, signed: [] };
      s.clock = { kind: 'mediation', until: now + clocks.mediationMs };
      break;
    }

    case 'signMediation': {
      need(s.status === 'disputed' && !!s.mediation, 'no_mediation');
      const med = s.mediation!;
      if (!med.signed.includes(ev.by)) med.signed.push(ev.by);
      log(s, { by: ev.by, at: now, claim: 'mediationSigned', amount: med.amount });
      if (med.signed.includes('sender') && med.signed.includes('receiver')) {
        fx.push(...settleWithGap(s, med.amount, 'mediator', now, true));
      }
      break;
    }

    case 'clock': {
      need(!!s.clock && s.clock.kind === ev.kind, 'stale_clock');
      need(now >= s.clock!.until, 'stale_clock', 'not yet');
      fx.push(...mature(s, now));
      break;
    }
  }
  return { state: s, effects: fx };
}

function applyDelay(s: TransferState, now: number) {
  s.dueAt = s.pendingDelay!.dueAt;
  s.pendingDelay = null;
  s.clock = { kind: 'pay', until: Math.max(s.dueAt, now) };
}

/** A clock ran out. What silence means depends only on which clock it was. */
function mature(s: TransferState, now: number): TransferEffect[] {
  const kind = s.clock!.kind;
  switch (kind) {
    case 'pay':
      // Nothing on the table, so silence approves nothing. It only marks the lateness.
      s.overdueAt ??= now;
      s.clock = null;
      log(s, { by: 'system', at: now, claim: 'overdue' });
      return [];
    case 'delay':
      log(s, { by: 'system', at: now, claim: 'matured', dueAt: s.pendingDelay?.dueAt });
      applyDelay(s, now);
      return [];
    case 'receipt':
      log(s, { by: 'system', at: now, claim: 'matured', amount: s.sentAmount ?? s.amount });
      settle(s, s.sentAmount ?? s.amount, 'silence', now);
      return [];
    case 'short':
      // The sender did not answer a short report: the receiver's version stands, and the gap
      // is money that was never sent — owed again on the original deadline.
      log(s, { by: 'system', at: now, claim: 'matured', amount: s.receivedAmount ?? 0 });
      return settleWithGap(s, s.receivedAmount ?? 0, 'silence', now, true);
    case 'mediation':
      log(s, { by: 'system', at: now, claim: 'matured', amount: s.mediation!.amount });
      return settleWithGap(s, s.mediation!.amount, 'mediator', now, true);
  }
}
