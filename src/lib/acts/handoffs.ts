/**
 * An act's work log — `Act.handoffs` (docs/inprogress/PLAN_AGENT_WORK.md, AW3).
 *
 * AW1 writes every report into the act's thread, for people. The log is the
 * same report as structure, for machines: an agent starting a task tomorrow
 * reads what yesterday's agent wrote when it finished — what changed, where,
 * how to check it, what is left — without parsing chat.
 *
 * Pure: the component input, reading it back, and the "what came before /
 * what comes after" cut around one task.
 */

import { REPORT_LIMITS, safeLink, type ReportPhase, type TaskReport } from './agentTasks';

export type HandoffPhase = ReportPhase | 'return';
export const HANDOFF_PHASES: readonly HandoffPhase[] = ['plan', 'progress', 'blocked', 'done', 'return'];

/** The log keeps its newest entries; older ones still live in the thread. */
export const HANDOFF_KEEP = 60;

export interface Handoff {
  phase: HandoffPhase;
  summary: string;
  changes: string[];
  links: string[];
  verifySteps: string[];
  remaining: string[];
  byId: string | null;
  via: 'site' | 'agent';
  at: string | null;
  messageId: string | null;
}

const oneLine = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, REPORT_LIMITS.item);
const list = (v: unknown, clean: (s: unknown) => string | null = (s) => oneLine(s) || null): string[] =>
  (Array.isArray(v) ? v : []).map(clean).filter((s): s is string => !!s).slice(0, REPORT_LIMITS.items);

/** One report (or a validator's not-yet) as the `ComponentProjectsHandoffInput` to append. */
export function handoffInput(input: {
  phase: HandoffPhase;
  report?: Partial<TaskReport> & { changes?: unknown };
  note?: string;
  byId: string;
  viaAgent: boolean;
  at: string;
  messageId: string | null;
}): Record<string, unknown> {
  const phase = HANDOFF_PHASES.includes(input.phase) ? input.phase : 'progress';
  const r = input.report ?? {};
  const summary = String(phase === 'return' ? (input.note ?? '') : (r.summary ?? '')).trim().slice(0, REPORT_LIMITS.summary);
  return {
    phase,
    summary,
    changes: list(r.changes),
    links: list(r.links, safeLink),
    verifySteps: list(r.verifySteps),
    remaining: list(r.remaining),
    by: input.byId,
    via: input.viaAgent ? 'agent' : 'site',
    at: input.at,
    ...(input.messageId ? { messageId: input.messageId } : {})
  };
}

/**
 * The whole repeatable list to write back: every kept entry by its id (Strapi
 * replaces a repeatable component wholesale, and an entry sent without its id is
 * created again), then the new one. Bounded to the newest HANDOFF_KEEP.
 */
export function appendHandoff(existing: any[] | null | undefined, entry: Record<string, unknown>): Record<string, unknown>[] {
  const kept = (Array.isArray(existing) ? existing : [])
    .filter((e) => e && e.id != null)
    .map((e) => ({
      id: String(e.id),
      phase: e.phase,
      summary: e.summary ?? '',
      changes: e.changes ?? [],
      links: e.links ?? [],
      verifySteps: e.verifySteps ?? [],
      remaining: e.remaining ?? [],
      by: e.by?.data?.id != null ? String(e.by.data.id) : null,
      via: e.via ?? 'site',
      at: e.at ?? null,
      ...(e.messageId ? { messageId: e.messageId } : {})
    }));
  return [...kept, entry].slice(-HANDOFF_KEEP);
}

/** A stored entry read back. */
export function handoffOf(node: any): Handoff | null {
  if (!node || !HANDOFF_PHASES.includes(node.phase)) return null;
  const strings = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []);
  return {
    phase: node.phase,
    summary: String(node.summary ?? ''),
    changes: strings(node.changes),
    links: strings(node.links).filter((s) => safeLink(s) === s),
    verifySteps: strings(node.verifySteps),
    remaining: strings(node.remaining),
    byId: node.by?.data?.id != null ? String(node.by.data.id) : null,
    via: node.via === 'agent' ? 'agent' : 'site',
    at: node.at ?? null,
    messageId: node.messageId ?? null
  };
}

export function handoffsOf(nodes: unknown): Handoff[] {
  return (Array.isArray(nodes) ? nodes : []).map(handoffOf).filter((h): h is Handoff => !!h);
}

/**
 * The handoff that counts: the last `done`, unless a not-yet came after it —
 * then the work is back with the doer and that done no longer describes it.
 */
export function lastDone(log: Handoff[]): Handoff | null {
  for (let i = log.length - 1; i >= 0; i--) {
    if (log[i].phase === 'return') return null;
    if (log[i].phase === 'done') return log[i];
  }
  return null;
}

// ---------------------------------------------------------------------------
// What came before, what comes after
// ---------------------------------------------------------------------------

/** `gh:<repoId>#<n>` → `gh:<repoId>#` — the tasks of one connected repository. */
export function repoKeyOf(externalId: string | null | undefined): string | null {
  const m = /^(gh:\d+#)\d+$/.exec(String(externalId ?? ''));
  return m ? m[1] : null;
}

export interface RelatedAct {
  id: string;
  name: string;
  done: boolean;
  validated: boolean;
  updatedAt: string | null;
  missionIds: string[];
  roleIds: string[];
  externalId: string | null;
  log: Handoff[];
}

export type Relation = 'sameMission' | 'sameRole' | 'sameRepo';

export interface RelatedRow {
  taskId: string;
  name: string;
  why: Relation[];
  updatedAt: string | null;
  validated?: boolean;
  lastDone?: Handoff | null;
}

/** Why `other` is related to `task`, strongest first; empty when it is not. */
export function relationOf(
  task: { missionIds: string[]; roleIds: string[]; externalId: string | null },
  other: RelatedAct
): Relation[] {
  const why: Relation[] = [];
  if (other.missionIds.some((id) => task.missionIds.includes(id))) why.push('sameMission');
  if (other.roleIds.some((id) => task.roleIds.includes(id))) why.push('sameRole');
  const repo = repoKeyOf(task.externalId);
  if (repo && repoKeyOf(other.externalId) === repo) why.push('sameRepo');
  return why;
}

/**
 * "Before": finished tasks in the same mission, role or repository, each with
 * its last done handoff — newest first. "After": the tasks still open there, and
 * what this task's own last done report left for later (each one a task to open,
 * linked back to this one).
 */
export function beforeAndAfter(
  task: { id: string; missionIds: string[]; roleIds: string[]; externalId: string | null; log: Handoff[] },
  candidates: RelatedAct[],
  cap = 5
): { before: RelatedRow[]; after: { openTasks: RelatedRow[]; leftForLater: string[] } } {
  const related = candidates
    .filter((c) => c.id !== task.id)
    .map((c) => ({ c, why: relationOf(task, c) }))
    .filter((r) => r.why.length > 0)
    .sort((a, b) => String(b.c.updatedAt ?? '').localeCompare(String(a.c.updatedAt ?? '')));

  const before = related
    .filter((r) => r.c.done)
    .slice(0, cap)
    .map(({ c, why }) => ({ taskId: c.id, name: c.name, why, updatedAt: c.updatedAt, validated: c.validated, lastDone: lastDone(c.log) }));
  const openTasks = related
    .filter((r) => !r.c.done)
    .slice(0, cap)
    .map(({ c, why }) => ({ taskId: c.id, name: c.name, why, updatedAt: c.updatedAt }));

  return { before, after: { openTasks, leftForLater: lastDone(task.log)?.remaining ?? [] } };
}

/** One related act row from the `agentRelatedActs` query. */
export function relatedActOf(node: any): RelatedAct | null {
  if (!node?.id) return null;
  const a = node.attributes ?? {};
  return {
    id: String(node.id),
    name: String(a.shem ?? ''),
    done: a.naasa === true,
    validated: a.valiIshur === true,
    updatedAt: a.updatedAt ?? null,
    missionIds: (a.mesimabetahaliches?.data ?? []).map((m: any) => String(m.id)),
    roleIds: (a.tafkidims?.data ?? []).map((r: any) => String(r.id)),
    externalId: a.externalId ?? null,
    log: handoffsOf(a.handoffs)
  };
}

/** A follow-up task's description: the item, and where it came from. */
export function followUpDescription(item: string, fromTaskId: string, fromName: string): string {
  return `${oneLine(item)}\n\n↩ #${fromTaskId} ${oneLine(fromName)}`;
}
