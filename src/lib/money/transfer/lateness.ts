/**
 * Who is late, who is in a dispute, and who may see it
 * (docs/inprogress/PLAN_MONEY_TRANSFER_CONSENT.md §4).
 *
 * Lateness is a fact, not an accusation: it is shown only to people with a stake in that money
 * (the other party and the members of the rikma the transfer belongs to), never to the public,
 * and it disappears from view the moment the transfer moves. The history (`overdueAt`) stays.
 */

import { isOverdue, type TransferState } from './state';

export type Ring = 'late' | 'disputed' | null;

export interface TransferView {
  senderId: string;
  receiverId: string;
  /** The rikma the transfer was created in. */
  projectId: string;
  state: TransferState;
}

export interface Viewer {
  id: string;
  /** Rikmas the viewer is a member of. */
  projectIds: Iterable<string>;
}

/** The other party always sees; a rikma member sees transfers of their rikma; nobody else. */
export function canSee(viewer: Viewer, t: TransferView): boolean {
  if (viewer.id === t.senderId || viewer.id === t.receiverId) return true;
  for (const p of viewer.projectIds) if (p === t.projectId) return true;
  return false;
}

/**
 * Red when the user owes a transfer whose pay clock ran out with nothing done. Amber when the user
 * is a party to a dispute — symmetric on purpose: an open dispute is a reason for both to settle,
 * not a mark against one. Red wins over amber.
 */
export function ringOf(userId: string, transfers: Iterable<TransferView>, now: number): Ring {
  let ring: Ring = null;
  for (const t of transfers) {
    if (t.senderId === userId && isOverdue(t.state, now)) return 'late';
    if (
      t.state.status === 'disputed' &&
      (t.senderId === userId || t.receiverId === userId)
    ) {
      ring = 'disputed';
    }
  }
  return ring;
}

/** The ring `viewer` sees around `subjectId`, counting only transfers the viewer may see. */
export function visibleRing(
  viewer: Viewer,
  subjectId: string,
  transfers: Iterable<TransferView>,
  now: number
): Ring {
  const projects = new Set(viewer.projectIds);
  const v: Viewer = { id: viewer.id, projectIds: projects };
  const seen: TransferView[] = [];
  for (const t of transfers) if (canSee(v, t)) seen.push(t);
  return ringOf(subjectId, seen, now);
}

export interface LatenessRecord {
  /** Legs this user sent that ever ran past their pay clock. */
  lateCount: number;
  /** Sum over those legs of the time from lateness to the first move (sent / settled / now). */
  lateMs: number;
  /** Legs still late right now. */
  openLate: number;
}

/**
 * Collected, not scored (§4.1). Whatever is done with it later — a soft block, a signal in
 * matching — is a separate decision (§4.2).
 */
export function latenessOf(userId: string, transfers: Iterable<TransferView>, now: number): LatenessRecord {
  const rec: LatenessRecord = { lateCount: 0, lateMs: 0, openLate: 0 };
  for (const t of transfers) {
    if (t.senderId !== userId) continue;
    const s = t.state;
    if (s.overdueAt == null) continue;
    rec.lateCount += 1;
    const end = s.sentAt != null && s.sentAt >= s.overdueAt ? s.sentAt : (s.settledAt ?? now);
    rec.lateMs += Math.max(0, end - s.overdueAt);
    if (isOverdue(s, now)) rec.openLate += 1;
  }
  return rec;
}
