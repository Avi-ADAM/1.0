/**
 * How a plan changes, and by whom:
 *
 *   contribute    anyone with the link offers an answer, themselves, someone they
 *                 know, or a change to the list. It waits; it changes nothing.
 *   say           anyone with the link writes beside a row, for everyone to read.
 *   applyPlanOps  the owner (or their agent) puts an offer in, edits a row, adds
 *                 a question, chooses an option. Someone the owner chose edits the
 *                 rows the same way (`EDITOR_OPS`), and only the rows.
 *
 * No votes and no "no": an offer the owner does not take is set aside, which is
 * reversible and tells nobody anything (CLAUDE.md, "Consent & decisions").
 *
 * Pure and immutable, like `applyOps`, which does the row edits.
 */

import { applyOps, normalizeLabel, type RejectedOp } from '$lib/assistant/applyOps.js';
import type { AssistantItem, AssistantOp, AssistantState, ItemOrigin } from '$lib/assistant/types.js';
import {
  BASES,
  EDIT_KINDS,
  OFFER_KINDS,
  PLAN_GROUPS,
  PLAN_LIMITS,
  type Basis,
  type OfferKind,
  type PlanMeta,
  type PlanOffer,
  type PlanProposal,
  type PlanRange,
  type PlanTalk
} from './types.js';
import { estimate, isQuestion, outsideWay, planMeta, rowRange } from './view.js';

const L = PLAN_LIMITS;
const line = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

export interface Contribution {
  /** The question or row. An `add` has none. */
  gap?: string;
  kind: OfferKind;
  text?: string;
  name?: string;
  contact?: string;
  /** What a `change` or an `add` asks for. */
  propose?: unknown;
}

export type ContributeError = 'gone' | 'kind' | 'text' | 'name' | 'contact' | 'full' | 'label' | 'same';
export type ContributeResult = { ok: true; state: AssistantState; offer: PlanOffer } | { ok: false; reason: ContributeError };

const isEdit = (kind: OfferKind): boolean => (EDIT_KINDS as readonly string[]).includes(kind);
const live = (state: AssistantState, key: unknown): AssistantItem | undefined => state.items.find((it) => it.key === key && it.status !== 'dropped');

/** A price as someone typed it: one end is both, and a reversed pair is turned around. */
function pricePair(raw: { low?: unknown; high?: unknown }): PlanRange | null {
  const [a, b] = [raw.low, raw.high].map((v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e9 ? v : null));
  if (a === null && b === null) return null;
  const [x, y] = [a ?? b!, b ?? a!];
  return { low: Math.min(x, y), high: Math.max(x, y) };
}

/** What the proposal comes to against the row as it is now; a reason when there is nothing in it. */
function proposalOf(kind: OfferKind, raw: unknown, item: AssistantItem | undefined): PlanProposal | ContributeError {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const label = line(p.label, L.label);
  if (kind === 'add') {
    const group = PLAN_GROUPS.find((g) => g === p.group);
    if (!group) return 'kind';
    if (label.length < 2) return 'label';
    return { group, label, ...(group === 'wishQuestions' ? {} : pricePair(p)) };
  }
  // A row a supplier answered keeps its name: their terms rest on it. Its estimate may move.
  if (!item || (item.committed && kind === 'drop')) return 'kind';
  if (kind === 'drop') return {};
  const renamed = label.length >= 2 && label !== item.label && !item.committed;
  const price = isQuestion(item) ? null : pricePair(p);
  const was = rowRange(item);
  const priced = price && (price.low !== was?.low || price.high !== was?.high);
  if (!renamed && !priced) return 'same';
  return { ...(renamed ? { label } : {}), ...(priced ? price : {}) };
}

/** Something offered through the link. `id` and `at` come from the server. */
export function contribute(
  state: AssistantState,
  input: Contribution,
  stamp: { id: string; at: string; uid?: string | null }
): ContributeResult {
  const { kind } = input;
  if (!OFFER_KINDS.includes(kind)) return { ok: false, reason: 'kind' };
  const item = kind === 'add' ? undefined : live(state, input.gap);
  if (!item && kind !== 'add') return { ok: false, reason: 'gone' };
  const edits = isEdit(kind);
  if (!edits && (kind === 'answer') !== isQuestion(item!)) return { ok: false, reason: 'kind' };

  const text = line(input.text, L.offerText);
  const name = line(input.name, L.offerName);
  const contact = edits ? '' : line(input.contact, L.offerContact);
  if (!name) return { ok: false, reason: 'name' };
  if (['answer', 'someone', 'drop'].includes(kind) && !text) return { ok: false, reason: 'text' };
  // Someone who offers to do it has to be reachable; an answer or a change stands by itself.
  if ((kind === 'me' || kind === 'someone') && !contact && !stamp.uid) return { ok: false, reason: 'contact' };
  const propose = edits ? proposalOf(kind, input.propose, item) : undefined;
  if (typeof propose === 'string') return { ok: false, reason: propose };

  const gap = item?.key ?? '';
  const meta = planMeta(state);
  const offers = meta.offers ?? [];
  const unread = offers.filter((o) => o.gap === gap && o.status === 'new').length;
  if (offers.length >= L.offers || unread >= L.offersPerGap) return { ok: false, reason: 'full' };

  const offer: PlanOffer = {
    id: stamp.id,
    gap,
    kind,
    ...(propose && Object.keys(propose).length ? { propose } : {}),
    text,
    name,
    ...(contact ? { contact } : {}),
    at: stamp.at,
    ...(stamp.uid ? { uid: String(stamp.uid) } : {}),
    status: 'new'
  };
  return { ok: true, state: { ...state, plan: { ...meta, offers: [...offers, offer] } }, offer };
}

// ── the conversation beside a row ──────────────────────────────────────────

export type SayError = 'gone' | 'text' | 'name' | 'talkFull';
export type SayResult = { ok: true; state: AssistantState; note: PlanTalk } | { ok: false; reason: SayError };

/** A message beside a row. Unlike an offer it is read at once, by everyone with the link. */
export function say(
  state: AssistantState,
  input: { gap: string; name?: unknown; text?: unknown },
  stamp: { id: string; at: string; uid?: string | null; by?: PlanTalk['by'] }
): SayResult {
  const item = live(state, input.gap);
  if (!item) return { ok: false, reason: 'gone' };
  const text = line(input.text, L.talkText);
  const name = line(input.name, L.offerName);
  if (!text) return { ok: false, reason: 'text' };
  if (!name) return { ok: false, reason: 'name' };
  const meta = planMeta(state);
  const talk = meta.talk ?? [];
  if (talk.length >= L.talk || talk.filter((m) => m.gap === item.key).length >= L.talkPerGap) return { ok: false, reason: 'talkFull' };
  const note: PlanTalk = {
    id: stamp.id,
    gap: item.key,
    name,
    text,
    at: stamp.at,
    ...(stamp.uid ? { uid: String(stamp.uid) } : {}),
    ...(stamp.by ? { by: stamp.by } : {})
  };
  return { ok: true, state: withMeta(state, { talk: [...talk, note] }), note };
}

const QUIET_MS = 15 * 60_000;

/**
 * The accounts to tell of a message: the owner, and whoever spoke or offered on that row.
 * One notice opens a conversation; what follows within a quarter of an hour, before they
 * wrote back, is read together with it.
 */
export function hearers(state: AssistantState, note: PlanTalk, ownerId: string | null): string[] {
  const meta = planMeta(state);
  const here = (meta.talk ?? []).filter((m) => m.gap === note.gap && m.id !== note.id);
  const took = (meta.offers ?? []).filter((o) => o.gap === note.gap && o.status !== 'aside');
  const all = new Set([ownerId, ...[...here, ...took].map((x) => x.uid)].filter((u): u is string => !!u && u !== note.uid));
  const since = Date.parse(note.at) - QUIET_MS;
  return [...all].filter((uid) => !here.slice(here.findLastIndex((m) => m.uid === uid) + 1).some((m) => Date.parse(m.at) > since));
}

// ── the owner, and whoever they chose ──────────────────────────────────────

/** What the owner may do beyond the row edits every list has. */
type OwnOp =
  /** Put an offer in the plan, set it aside, or bring it back. */
  | { op: 'settle'; id: string; to: 'in' | 'aside' | 'new' }
  /** The owner's own answer to a question; empty text reopens it. */
  | { op: 'answer'; key: string; text: string; basis?: Basis; by?: string }
  /** The owner says who does a row; an empty name opens it again. */
  | { op: 'assign'; key: string; name: string }
  | { op: 'choose'; option: string | null }
  | { op: 'summary'; text: string }
  /** Someone who edits the rows too, through a link of their own. */
  | { op: 'invite'; name: string }
  | { op: 'uninvite'; id: string }
  /** Take a message off the page. */
  | { op: 'unsay'; id: string };

export type PlanOp = AssistantOp | OwnOp;

const PLAN_OPS = new Set(['settle', 'answer', 'assign', 'choose', 'summary', 'invite', 'uninvite', 'unsay']);
/** The rows are theirs to change; what people offered, the way to go and the plan itself are the owner's. */
const EDITOR_OPS = new Set(['add', 'rename', 'setSpec', 'drop', 'restore', 'answer', 'assign']);
/** What `setSpec` may not write by hand: each has an op that keeps the offers in step. */
const OWN_SPEC = ['answer', 'takenBy', 'idx'];
/** What only the plan says of a row. It may change after a supplier answered: their terms do not rest on it. */
const PLAN_ONLY_SPEC = ['low', 'high', 'basis', 'sourceUrl', 'who', 'waitsFor'];

export interface PlanOpsResult {
  state: AssistantState;
  applied: number;
  rejected: { op: unknown; reason: RejectedOp['reason'] | 'notAllowed' }[];
}

export interface PlanOpsRules {
  /** The one asking is not the owner but someone they chose to edit. */
  editor?: boolean;
  /** A new editor's id. From the server: one that was used before would revive a link that ended. */
  mint?: () => string;
}

export function applyPlanOps(
  state: AssistantState,
  ops: readonly unknown[],
  origin: ItemOrigin = 'manual',
  now = new Date(),
  rules: PlanOpsRules = {}
): PlanOpsResult {
  let next = state;
  let applied = 0;
  const rejected: PlanOpsResult['rejected'] = [];

  for (const raw of ops.slice(0, 60)) {
    const op = raw as OwnOp;
    const known = !!op && typeof op === 'object';
    if (rules.editor && !(known && EDITOR_OPS.has(op.op))) {
      rejected.push({ op: raw, reason: 'notAllowed' });
      continue;
    }
    if (!known || !PLAN_OPS.has(op.op)) {
      const r = rowOp(next, raw, origin);
      next = r.state;
      applied += r.applied.length;
      rejected.push(...r.rejected);
      continue;
    }
    const done = applyOne(next, op, { now, origin, mint: rules.mint });
    if (done && typeof done === 'object') {
      next = done;
      applied++;
    } else rejected.push({ op: raw, reason: (done as RejectedOp['reason'] | '') || 'unknownKey' });
  }
  return { state: applied ? withFirst(next) : next, applied, rejected };
}

/** An edit every list has, as a plan allows it. */
function rowOp(state: AssistantState, raw: unknown, origin: ItemOrigin): ReturnType<typeof applyOps> {
  const spec = (raw as { spec?: Record<string, unknown> } | null)?.spec;
  const safe = spec && typeof spec === 'object' ? { ...(raw as object), spec: Object.fromEntries(Object.entries(spec).filter(([k]) => !OWN_SPEC.includes(k))) } : raw;
  const answered = estimateOnAnswered(state, safe);
  const r = applyOps(answered ? unlocked(state, answered) : state, [safe], { kind: 'wish', origin });
  return answered ? { ...r, state: relocked(r.state, answered) } : r;
}

/** A plan that opened with no prices starts being measured once every must row has one. */
function withFirst(state: AssistantState): AssistantState {
  if (planMeta(state).first) return state;
  const { range, unpriced } = estimate(state);
  return range && !unpriced ? withMeta(state, { first: range }) : state;
}

const DAY = 86_400_000;

/**
 * The range as the people who helped should hear it, when an edit made it at least a fifth
 * tighter than what they last knew. At most once a day; null = nothing to tell.
 */
export function worthTelling(before: AssistantState, after: AssistantState, now: Date): PlanRange | null {
  const { told, first } = planMeta(after);
  const known = told ?? first;
  const is = estimate(after);
  if (!known || !is.range || is.unpriced > estimate(before).unpriced) return null;
  if (told && now.getTime() - Date.parse(told.at) < DAY) return null;
  return is.range.high - is.range.low <= (known.high - known.low) * 0.8 && known.high > known.low ? is.range : null;
}

/** The accounts whose answer or change is part of the plan. */
export const helpers = (state: AssistantState, ownerId: string | null): string[] => [
  ...new Set((planMeta(state).offers ?? []).filter((o) => o.status === 'in' && o.uid && o.uid !== ownerId).map((o) => o.uid!))
];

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

const marked = (state: AssistantState, id: string, patch: Partial<PlanOffer>): AssistantState =>
  withMeta(state, { offers: (planMeta(state).offers ?? []).map((o) => (o.id === id ? { ...o, ...patch } : o)) });

/** A proposed change, as the row edits it stands for. */
function editsOf(o: PlanOffer): AssistantOp[] {
  const { group, label, low, high } = o.propose ?? {};
  const price = low === undefined && high === undefined ? null : { low: low ?? high, high: high ?? low, basis: 'said' };
  if (o.kind === 'drop') return [{ op: 'drop', key: o.gap }];
  if (o.kind === 'add') return group && label ? [{ op: 'add', group, label, ...(o.text ? { why: o.text } : {}), spec: { importance: 'must', ...price } }] : [];
  return [
    ...(label ? [{ op: 'rename' as const, key: o.gap, label }] : []),
    // The old source spoke for the old figure.
    ...(price ? [{ op: 'setSpec' as const, key: o.gap, spec: { ...price, sourceUrl: null } }] : [])
  ];
}

function settleEdit(state: AssistantState, o: PlanOffer, to: PlanOffer['status'], origin: ItemOrigin): AssistantState | RejectedOp['reason'] | null {
  // What it did to the list is changed on the list, like any row.
  if (o.status === 'in') return null;
  if (to !== 'in') return marked(state, o.id, { status: to });
  const ops = editsOf(o);
  let next = state;
  for (const op of ops) {
    const r = rowOp(next, op, origin);
    if (r.rejected.length) return r.rejected[0].reason;
    next = r.state;
  }
  if (!ops.length) return null;
  const row = o.kind === 'add' ? next.items.find((it) => it.group === o.propose?.group && normalizeLabel(it.label) === normalizeLabel(o.propose?.label ?? '')) : null;
  return marked(next, o.id, { status: 'in', gap: row?.key ?? o.gap });
}

interface Doing {
  now: Date;
  origin: ItemOrigin;
  mint?: () => string;
}

/** One of the plan's own ops. Null when it names something that is not there, or the reason it cannot be. */
function applyOne(state: AssistantState, op: OwnOp, { now, origin, mint }: Doing): AssistantState | RejectedOp['reason'] | null {
  const meta = planMeta(state);
  const find = (key: unknown): AssistantItem | undefined => state.items.find((it) => it.key === key);

  switch (op.op) {
    case 'settle': {
      const offer = (meta.offers ?? []).find((o) => o.id === op.id);
      if (offer && isEdit(offer.kind)) return ['in', 'aside', 'new'].includes(op.to) ? settleEdit(state, offer, op.to, origin) : null;
      const item = offer && find(offer.gap);
      if (!offer || !item || !['in', 'aside', 'new'].includes(op.to)) return null;
      const slot = isQuestion(item) ? 'answer' : 'takenBy';
      const holds = (item.spec?.[slot] as { offerId?: string } | undefined)?.offerId === offer.id;
      const offers = (meta.offers ?? []).map((o) =>
        o.id === offer.id
          ? { ...o, status: op.to }
          : // One answer, one pair of hands: the one it replaces is set aside, not lost.
            op.to === 'in' && o.gap === offer.gap && o.status === 'in' && !isEdit(o.kind)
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
    case 'invite': {
      const name = line(op.name, L.offerName);
      const editors = meta.editors ?? [];
      if (!name || !mint) return null;
      return editors.length < L.editors ? withMeta(state, { editors: [...editors, { id: mint(), name, at: now.toISOString() }] }) : 'tooManyItems';
    }
    case 'uninvite':
      return meta.editors?.some((e) => e.id === op.id) ? withMeta(state, { editors: meta.editors.filter((e) => e.id !== op.id) }) : null;
    case 'unsay':
      return meta.talk?.some((m) => m.id === op.id) ? withMeta(state, { talk: meta.talk.filter((m) => m.id !== op.id) }) : null;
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
