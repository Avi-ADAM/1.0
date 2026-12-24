/**
 * What a wish knows about the plan it came from (docs/inprogress/PLAN_LIVING_WISH.md §3.2).
 *
 * The full list is the plan's (`assistant-session`). The wish carries the same rows
 * and one mark, `ai_meta.plan`: which session, and the POSITIONS of the rows nobody
 * needs to be found for. Never a name: a wish is read by suppliers, and who does a
 * row is for the owner and whoever holds the plan's link.
 *
 * Everything that looks for people for a wish's rows skips `heldRows`.
 */

import type { AssistantItem, AssistantState } from '../assistant/types.js';
import { outsideWay, takenOf } from './view.js';

export type RowKind = 'mission' | 'resource';

export interface PlanMark {
  /** The plan's session. Trusted only when that session points back at the wish. */
  session: string;
  /** Rows someone from the plan is already doing. */
  taken: string[];
  /** Rows the plan does without (taken off, or of a way not chosen) that stay in the wish to hold a place. */
  off: string[];
}

/** A row by its place in the wish's lists: `m:2`, `r:0`. */
export const rowKey = (kind: RowKind, idx: number): string => `${kind === 'mission' ? 'm' : 'r'}:${idx}`;

const keys = (v: unknown): string[] => (Array.isArray(v) ? v.filter((k): k is string => typeof k === 'string' && /^[mr]:\d+$/.test(k)) : []);

/** `ai_meta` is free JSON: the mark, if there is a usable one. */
export function planMark(aiMeta: unknown): PlanMark | null {
  const p = (aiMeta as { plan?: Record<string, unknown> } | null | undefined)?.plan;
  if (!p || typeof p !== 'object' || !/^\d+$/.test(String(p.session ?? ''))) return null;
  return { session: String(p.session), taken: keys(p.taken), off: keys(p.off) };
}

/** The rows of a wish nobody should be looked for. */
export function heldRows(aiMeta: unknown): Set<string> {
  const m = planMark(aiMeta);
  return new Set(m ? [...m.taken, ...m.off] : []);
}

/** A saved `ai_meta` written over by a page that knows nothing of the plan keeps its mark. */
export function keepMark(next: Record<string, unknown>, saved: unknown): Record<string, unknown> {
  const { plan: _theirs, ...rest } = next;
  const mark = planMark(saved);
  return mark ? { ...rest, plan: mark } : rest;
}

const placeOf = (it: AssistantItem): string | null => {
  const idx = it.spec?.idx;
  if (typeof idx !== 'number' || (it.group !== 'wishMissions' && it.group !== 'wishResources')) return null;
  return rowKey(it.group === 'wishMissions' ? 'mission' : 'resource', idx);
};

/** The mark of a plan whose rows already know their places. */
export function markOf(session: string, state: AssistantState): PlanMark {
  const mark: PlanMark = { session, taken: [], off: [] };
  for (const it of state.items) {
    const at = placeOf(it);
    if (!at) continue;
    if (it.status === 'dropped' || outsideWay(state, it)) mark.off.push(at);
    else if (takenOf(it)) mark.taken.push(at);
  }
  mark.taken.sort();
  mark.off.sort();
  return mark;
}

/** Who does each taken row, by its place in the wish. For the owner's page only. */
export function takenNames(state: AssistantState): Record<string, string> {
  const out: Record<string, string> = {};
  for (const it of state.items) {
    const at = placeOf(it);
    const name = it.status === 'dropped' ? null : takenOf(it);
    if (at && name) out[at] = name;
  }
  return out;
}

/** The plan's row at a place in the wish. */
export const rowAt = (state: AssistantState, key: string): AssistantItem | undefined => state.items.find((it) => placeOf(it) === key);
