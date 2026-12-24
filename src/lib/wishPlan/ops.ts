/**
 * How a plan changes. Two hands, and only two:
 *
 *   contribute    anyone with the link offers an answer, themselves or someone
 *                 they know. It waits; it changes nothing in the plan.
 *   applyPlanOps  the owner (or their agent) puts an offer in, edits a row, adds
 *                 a question, chooses an option.
 *
 * No votes and no "no": an offer the owner does not take is set aside, which is
 * reversible and tells nobody anything (CLAUDE.md, "Consent & decisions").
 *
 * Pure and immutable, like `applyOps`, which does the row edits.
 */

import { applyOps, type RejectedOp } from '$lib/assistant/applyOps.js';
import type { AssistantItem, AssistantOp, AssistantState, ItemOrigin } from '$lib/assistant/types.js';
import { BASES, OFFER_KINDS, PLAN_LIMITS, type Basis, type OfferKind, type PlanMeta, type PlanOffer } from './types.js';
import { isQuestion, outsideWay, planMeta } from './view.js';

const L = PLAN_LIMITS;
const line = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

export interface Contribution {
  gap: string;
  kind: OfferKind;
  text?: string;
  name?: string;
  contact?: string;
}

export type ContributeError = 'gone' | 'kind' | 'text' | 'name' | 'contact' | 'full';
export type ContributeResult = { ok: true; state: AssistantState; offer: PlanOffer } | { ok: false; reason: ContributeError };

/** Something offered through the link. `id` and `at` come from the server. */
export function contribute(
  state: AssistantState,
  input: Contribution,
  stamp: { id: string; at: string; uid?: string | null }
): ContributeResult {
  const item = state.items.find((it) => it.key === input.gap && it.status !== 'dropped');
  if (!item) return { ok: false, reason: 'gone' };
  if (!OFFER_KINDS.includes(input.kind) || (input.kind === 'answer') !== isQuestion(item)) return { ok: false, reason: 'kind' };

  const text = line(input.text, L.offerText);
  const name = line(input.name, L.offerName);
  const contact = line(input.contact, L.offerContact);
  if (!name) return { ok: false, reason: 'name' };
  if (input.kind !== 'me' && !text) return { ok: false, reason: 'text' };
  // Someone who offers to do it has to be reachable; an answer stands by itself.
  if (input.kind !== 'answer' && !contact && !stamp.uid) return { ok: false, reason: 'contact' };

  const meta = planMeta(state);
  const offers = meta.offers ?? [];
  const unread = offers.filter((o) => o.gap === item.key && o.status === 'new').length;
  if (offers.length >= L.offers || unread >= L.offersPerGap) return { ok: false, reason: 'full' };

  const offer: PlanOffer = {
    id: stamp.id,
    gap: item.key,
    kind: input.kind,
    text,
    name,
    ...(contact ? { contact } : {}),
    at: stamp.at,
    ...(stamp.uid ? { uid: String(stamp.uid) } : {}),
    status: 'new'
  };
  return { ok: true, state: { ...state, plan: { ...meta, offers: [...offers, offer] } }, offer };
}

/** What the owner may do beyond the row edits every list has. */
type OwnOp =
  /** Put an offer in the plan, set it aside, or bring it back. */
  | { op: 'settle'; id: string; to: 'in' | 'aside' | 'new' }
  /** The owner's own answer to a question; empty text reopens it. */
  | { op: 'answer'; key: string; text: string; basis?: Basis; by?: string }
  /** The owner says who does a row; an empty name opens it again. */
  | { op: 'assign'; key: string; name: string }
  | { op: 'choose'; option: string | null }
  | { op: 'summary'; text: string };

export type PlanOp = AssistantOp | OwnOp;

const PLAN_OPS = new Set(['settle', 'answer', 'assign', 'choose', 'summary']);
/** What `setSpec` may not write by hand: each has an op that keeps the offers in step. */
const OWN_SPEC = ['answer', 'takenBy', 'idx'];
/** What only the plan says of a row. It may change after a supplier answered: their terms do not rest on it. */
const PLAN_ONLY_SPEC = ['low', 'high', 'basis', 'sourceUrl', 'who', 'waitsFor'];

export interface PlanOpsResult {
  state: AssistantState;
  applied: number;
  rejected: RejectedOp[];
}

export function applyPlanOps(state: AssistantState, ops: readonly unknown[], origin: ItemOrigin = 'manual', now = new Date()): PlanOpsResult {
  let next = state;
  let applied = 0;
  const rejected: RejectedOp[] = [];

  for (const raw of ops.slice(0, 60)) {
    const op = raw as OwnOp;
    if (!op || typeof op !== 'object' || !PLAN_OPS.has(op.op)) {
      const spec = (raw as { spec?: Record<string, unknown> } | null)?.spec;
      const safe = spec && typeof spec === 'object' ? { ...(raw as object), spec: Object.fromEntries(Object.entries(spec).filter(([k]) => !OWN_SPEC.includes(k))) } : raw;
      const answered = estimateOnAnswered(next, safe);
      const r = applyOps(answered ? unlocked(next, answered) : next, [safe], { kind: 'wish', origin });
      next = answered ? relocked(r.state, answered) : r.state;
      applied += r.applied.length;
      rejected.push(...r.rejected);
      continue;
    }
    const done = applyOne(next, op, now);
    if (done) {
      next = done;
      applied++;
    } else rejected.push({ op: raw, reason: 'unknownKey' });
  }
  return { state: next, applied, rejected };
}

/** The answered row an op only re-estimates, or null. */
function estimateOnAnswered(state: AssistantState, raw: unknown): AssistantItem | null {
  const op = raw as { op?: string; key?: string; spec?: Record<string, unknown> } | null;
  if (op?.op !== 'setSpec' || !op.spec || !Object.keys(op.spec).every((k) => PLAN_ONLY_SPEC.includes(k))) return null;
  return state.items.find((it) => it.key === op.key && !!it.committed) ?? null;
}
const swap = (state: AssistantState, key: string, to: (it: AssistantItem) => AssistantItem): AssistantState => ({
  ...state,
  items: state.items.map((it) => (it.key === key ? to(it) : it))
});
const unlocked = (state: AssistantState, row: AssistantItem) => swap(state, row.key, ({ committed: _c, ...it }) => it);
const relocked = (state: AssistantState, row: AssistantItem) => swap(state, row.key, (it) => ({ ...it, committed: row.committed }));

function patchItem(state: AssistantState, key: string, patch: (spec: Record<string, unknown>) => Record<string, unknown>): AssistantState {
  return { ...state, items: state.items.map((it) => (it.key === key ? { ...it, spec: patch({ ...(it.spec ?? {}) }) } : it)) };
}

function withMeta(state: AssistantState, patch: Partial<PlanMeta>): AssistantState {
  return { ...state, plan: { ...planMeta(state), ...patch } };
}

function without(spec: Record<string, unknown>, key: string): Record<string, unknown> {
  const { [key]: _gone, ...rest } = spec;
  return rest;
}

/** One of the plan's own ops, or null when it names something that is not there. */
function applyOne(state: AssistantState, op: OwnOp, now: Date): AssistantState | null {
  const meta = planMeta(state);
  const find = (key: unknown): AssistantItem | undefined => state.items.find((it) => it.key === key);

  switch (op.op) {
    case 'settle': {
      const offer = (meta.offers ?? []).find((o) => o.id === op.id);
      const item = offer && find(offer.gap);
      if (!offer || !item || !['in', 'aside', 'new'].includes(op.to)) return null;
      const slot = isQuestion(item) ? 'answer' : 'takenBy';
      const holds = (item.spec?.[slot] as { offerId?: string } | undefined)?.offerId === offer.id;
      const offers = (meta.offers ?? []).map((o) =>
        o.id === offer.id
          ? { ...o, status: op.to }
          : // One answer, one pair of hands: the one it replaces is set aside, not lost.
            op.to === 'in' && o.gap === offer.gap && o.status === 'in'
            ? { ...o, status: 'aside' as const }
            : o
      );
      const s = withMeta(state, { offers });
      if (op.to === 'in') {
        const value = isQuestion(item)
          ? { text: offer.text, by: offer.name, basis: 'said', at: offer.at, offerId: offer.id }
          : { name: offer.name, at: now.toISOString(), offerId: offer.id };
        return patchItem(s, item.key, (spec) => ({ ...spec, [slot]: value }));
      }
      return holds ? patchItem(s, item.key, (spec) => without(spec, slot)) : s;
    }
    case 'answer': {
      const item = find(op.key);
      if (!item || !isQuestion(item)) return null;
      const text = line(op.text, L.offerText);
      const basis = BASES.includes(op.basis as Basis) ? (op.basis as Basis) : 'said';
      return patchItem(state, item.key, (spec) =>
        text ? { ...spec, answer: { text, by: line(op.by, L.offerName), basis, at: now.toISOString() } } : without(spec, 'answer')
      );
    }
    case 'assign': {
      const item = find(op.key);
      if (!item || isQuestion(item)) return null;
      const name = line(op.name, L.offerName);
      return patchItem(state, item.key, (spec) => (name ? { ...spec, takenBy: { name, at: now.toISOString() } } : without(spec, 'takenBy')));
    }
    case 'choose': {
      if (!op.option) return withMeta(state, { choice: undefined });
      return (meta.options ?? []).some((o) => o.name === op.option) ? withMeta(state, { choice: op.option }) : null;
    }
    case 'summary':
      return withMeta(state, { summary: typeof op.text === 'string' ? op.text.trim().slice(0, L.summary) : '' });
  }
}

/** What the wish's own fields say of a row; after a rebuild they are the truth, also when empty. */
const WISH_SPEC = ['idx', 'importance', 'hoursEst', 'quantityEst', 'kindOf', 'notes'];

/**
 * The wish as it is saved now, back into its plan. The wish's fields have no room for a
 * range, a source, a question or a name, so each rebuilt row takes its old key and those
 * details; the questions and what people offered stay as they were, in their order.
 *
 * A row is the same row by its name, else by its place (it was renamed). One the wish no
 * longer has was taken off there: it is set aside here, where it can come back. One that
 * never reached the wish (another way's, or not saved yet) is left alone.
 */
export function carryPlan(before: AssistantState, rebuilt: AssistantState): AssistantState {
  if (!before.plan) return rebuilt;
  const at = (it: AssistantItem): number => (typeof it.spec?.idx === 'number' ? it.spec.idx : -1);
  const free = new Set(before.items.filter((it) => !isQuestion(it) && (at(it) >= 0 || !outsideWay(before, it))));
  const home = new Map<AssistantItem, AssistantItem>();
  const pair = (same: (old: AssistantItem, now: AssistantItem) => boolean) => {
    for (const now of rebuilt.items) {
      if (home.has(now)) continue;
      const old = [...free].find((o) => o.group === now.group && same(o, now));
      if (!old) continue;
      home.set(now, old);
      free.delete(old);
    }
  };
  const live = (it: AssistantItem) => it.status !== 'dropped';
  pair((o, now) => o.label === now.label && at(o) === at(now));
  pair((o, now) => o.label === now.label && live(o));
  pair((o, now) => o.label === now.label);
  pair((o, now) => live(o) && at(o) === at(now));

  const now = new Map([...home].map(([fresh, old]) => [old.key, fresh]));
  const items = before.items.map((old): AssistantItem => {
    if (isQuestion(old)) return old;
    const fresh = now.get(old.key);
    const { droppedFrom: _d, committed: _c, why, ...rest } = old;
    if (!fresh) {
      if (at(old) < 0) return old;
      const { idx: _i, ...spec } = old.spec ?? {};
      return old.status === 'dropped' ? { ...old, spec } : { ...old, spec, status: 'dropped', droppedFrom: old.status };
    }
    const own = Object.fromEntries(Object.entries(old.spec ?? {}).filter(([k]) => !WISH_SPEC.includes(k)));
    const note = typeof fresh.spec?.notes === 'string' ? fresh.spec.notes : at(old) >= 0 ? undefined : why;
    // Taken off the plan, and still in the wish only for its place: it stays off.
    const off = !live(old) && at(old) === at(fresh);
    return {
      ...rest,
      label: fresh.label,
      status: off ? 'dropped' : live(old) ? old.status : 'kept',
      ...(off && old.droppedFrom ? { droppedFrom: old.droppedFrom } : {}),
      ...(note ? { why: note.slice(0, 300) } : {}),
      ...(fresh.committed ? { committed: fresh.committed } : {}),
      spec: { ...own, ...(fresh.spec ?? {}) }
    };
  });

  let n = Math.max(0, ...before.items.map((it) => Number(/(\d+)$/.exec(it.key)?.[1] ?? 0)));
  const added = rebuilt.items.filter((it) => !home.has(it)).map((it): AssistantItem => ({ ...it, key: `w${++n}`, status: 'kept', ...(it.spec?.notes ? { why: String(it.spec.notes).slice(0, 300) } : {}) }));
  const fields: Record<string, unknown> = { ...(before.fields ?? {}), ...(rebuilt.fields ?? {}) };
  // The wish keeps a moment; the plan's date is a day.
  if (typeof fields.dateTo === 'string') fields.dateTo = fields.dateTo.slice(0, 10);
  return { ...before, items: [...items, ...added], fields, plan: before.plan };
}
