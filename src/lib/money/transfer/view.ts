/**
 * What one side of a transfer sees and may do (docs/inprogress/PLAN_MONEY_TRANSFER_CONSENT.md §3).
 * Pure — the card renders this and the server checks the same list before applying an act,
 * so a button can never offer what the state machine would refuse.
 */

import { isOverdue, remaining, type Party, type TransferEvent, type TransferState } from './state';

/** The acts a person can take on a card. Each maps to exactly one state-machine event. */
export type TransferAct =
  | 'sent'
  | 'receivedFull'
  | 'receivedPartial'
  | 'receivedNone'
  | 'notYet'
  | 'willTopUp'
  | 'reaffirm'
  | 'proposeDelay'
  | 'approveDelay';

export interface TransferView {
  role: Party;
  status: TransferState['status'];
  amount: number;
  sentAmount: number | null;
  receivedAmount: number | null;
  remaining: number;
  clockKind: string | null;
  /** ISO, when silence will decide (or lateness begins). */
  clockUntil: string | null;
  /** ISO, the agreed date to pay by. */
  dueAt: string;
  /** A new date on the table, and who put it there. */
  pendingDelay: { dueAt: string; by: Party } | null;
  overdue: boolean;
  wasLate: boolean;
  reaffirmed: boolean;
  settledBy: TransferState['settledBy'];
  acts: TransferAct[];
}

/**
 * Asking for time (§2.7) ping-pongs like any bilateral version: the sender opens it, the other
 * side approves or counters with a date, and silence approves the one on the table. Whoever put
 * the date there waits; the other side answers.
 */
function delayActs(s: TransferState, role: Party): TransferAct[] {
  if (s.status !== 'due') return [];
  if (!s.pendingDelay) return role === 'sender' ? ['proposeDelay'] : [];
  return s.pendingDelay.by === role ? [] : ['approveDelay', 'proposeDelay'];
}

export function actsFor(s: TransferState, role: Party): TransferAct[] {
  if (s.status === 'settled') return [];
  if (role === 'sender') {
    if (s.status === 'due') return ['sent', ...delayActs(s, role)];
    if (s.status === 'short') return ['willTopUp', 'reaffirm'];
    return [];
  }
  switch (s.status) {
    case 'due':
      return ['receivedFull', 'receivedPartial', 'receivedNone', ...delayActs(s, role)];
    case 'sent':
      return s.notYetUsed
        ? ['receivedFull', 'receivedPartial', 'receivedNone']
        : ['receivedFull', 'notYet', 'receivedPartial', 'receivedNone'];
    case 'short':
      // A correction upward ("found it after all") is always welcome.
      return ['receivedFull', 'receivedPartial'];
    case 'disputed':
      return s.mediation ? [] : ['receivedFull'];
  }
}

export function viewOf(s: TransferState, role: Party, now: number): TransferView {
  return {
    role,
    status: s.status,
    amount: s.amount,
    sentAmount: s.sentAmount,
    receivedAmount: s.receivedAmount,
    remaining: remaining(s),
    clockKind: s.clock?.kind ?? null,
    clockUntil: s.clock ? new Date(s.clock.until).toISOString() : null,
    dueAt: new Date(s.dueAt).toISOString(),
    pendingDelay: s.pendingDelay
      ? { dueAt: new Date(s.pendingDelay.dueAt).toISOString(), by: s.pendingDelay.by }
      : null,
    overdue: isOverdue(s, now),
    wasLate: s.overdueAt != null,
    reaffirmed: s.reaffirmed,
    settledBy: s.settledBy,
    acts: actsFor(s, role)
  };
}

/** The act → event mapping. Throws on an act this role may not take right now. */
export function eventFor(
  s: TransferState,
  role: Party,
  act: TransferAct,
  input: { amount?: number; why?: string; evidence?: string[]; dueAt?: number } = {}
): TransferEvent {
  if (!actsFor(s, role).includes(act)) throw new Error(`act "${act}" is not open to the ${role} now`);
  switch (act) {
    case 'sent':
      return { type: 'sent', by: role, amount: input.amount, why: input.why, evidence: input.evidence };
    case 'receivedFull':
      return { type: 'received', by: role, amount: s.amount, why: input.why };
    case 'receivedPartial':
      if (input.amount == null) throw new Error('receivedPartial needs an amount');
      return { type: 'received', by: role, amount: input.amount, why: input.why };
    case 'receivedNone':
      return { type: 'received', by: role, amount: 0, why: input.why };
    case 'notYet':
      return { type: 'notYet', by: role };
    case 'willTopUp':
      return { type: 'willTopUp', by: role };
    case 'reaffirm':
      return { type: 'reaffirm', by: role, why: input.why, evidence: input.evidence };
    case 'proposeDelay':
      if (input.dueAt == null || !Number.isFinite(input.dueAt)) throw new Error('proposeDelay needs a date');
      return { type: 'proposeDelay', by: role, dueAt: input.dueAt, why: input.why };
    case 'approveDelay':
      return { type: 'approveDelay', by: role };
  }
}
