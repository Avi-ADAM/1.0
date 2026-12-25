/**
 * A plan as people see it: the rows, what is missing, and the range so far.
 *
 * One projection for everyone who opens the link, and the only door out of the
 * session's state: it copies named, type-checked values, so nothing an agent
 * put in `spec`, no contact detail and no uid can reach a page by accident. The
 * owner gets the same view plus what people offered; someone the owner chose to edit
 * gets it plus the rows that came off, and not the offers.
 */

import type { PayView } from '$lib/wish/payers.js';
import type { AssistantItem, AssistantState } from '$lib/assistant/types.js';
import {
  BASES,
  PLAN_GROUPS,
  WHO,
  type Basis,
  type OfferKind,
  type OfferStatus,
  type PlanMeta,
  type PlanOffer,
  type PlanProposal,
  type PlanRange,
  type PlanTalk,
  type Who
} from './types.js';

export interface OfferView {
  id: string;
  kind: OfferKind;
  text: string;
  name: string;
  contact: string | null;
  at: string;
  status: OfferStatus;
  /** What a proposed change or addition would make of the row. */
  propose: PlanProposal | null;
}

/** One message beside a row, as everyone reads it. */
export interface TalkView {
  id: string;
  name: string;
  text: string;
  at: string;
  by: 'owner' | 'editor' | null;
}

interface GapView {
  key: string;
  name: string;
  /** Why it matters / what it includes. */
  note: string;
  must: boolean;
  /** Offers waiting for the owner. Everyone sees the number, only the owner what they say. */
  waiting: number;
  offers?: OfferView[];
  talk: TalkView[];
}

export interface RowView extends GapView {
  kind: 'work' | 'thing';
  hours: number | null;
  quantity: number | null;
  low: number | null;
  high: number | null;
  basis: Basis | null;
  sourceUrl: string | null;
  who: Who | null;
  option: string | null;
  /** Open questions this row waits for (answered ones are left out). */
  waitsFor: string[];
  takenBy: string | null;
  /** Someone was found for it in the concierge. By whom is between them and the owner. */
  found: boolean;
  /** There is an offer on it there: what it is changes only on the wish's page. */
  answered: boolean;
}

export interface QuestionView extends GapView {
  who: string;
  how: string;
  /** Names of rows that wait for this answer. */
  blocks: string[];
  /** Name of the paid row that will answer it. */
  answeredBy: string | null;
  answer: { text: string; by: string; basis: Basis } | null;
}

export interface OptionView {
  name: string;
  note: string;
  range: PlanRange | null;
  /** Must rows of this option (shared ones included) with no figure yet. */
  unpriced: number;
}

export interface PlanView {
  title: string;
  summary: string;
  place: string;
  currency: string;
  goBy: string | null;
  sketch: { src: string; caption: string } | null;
  options: OptionView[];
  choice: string | null;
  rows: RowView[];
  questions: QuestionView[];
  /** Taken off the plan; listed to whoever may bring it back. */
  aside: { key: string; name: string }[];
  /** Additions people proposed, waiting for the owner. What they are, the owner alone sees. */
  additions: { waiting: number; offers?: OfferView[] };
  /** The range of the whole plan: of the chosen option, or across the options. */
  range: PlanRange | null;
  unpriced: number;
  first: PlanRange | null;
  missing: { answers: number; hands: number; choice: boolean };
  ready: boolean;
}

/** A plan as one visitor gets it from the server. */
export interface OpenedPlan {
  view: PlanView;
  role: 'owner' | 'editor' | 'guest';
  /** The share key: /plan/<key>. */
  key: string;
  version: number;
  /** Until when an unkept plan lives; null once it is in an account. */
  keepBy: string | null;
  /** The wish it was opened as, for its owner. */
  wishPath: string | null;
  /** Where its owner works on it, when that is not this link: the page of its open wish. */
  home?: string;
  /** Who edits beside the owner, each with their own link. For the owner alone. */
  editors?: { id: string; name: string; link: string }[];
  /** The visitor holds an editor's link: their name, and whether it only proposes for now. */
  editor?: { name: string; paused: boolean };
  /** The people who pay for it together (docs/inprogress/PLAN_GROUP_BUYERS.md). Nobody does yet
   *  when its `count` is 0: its owner alone gets it then, to open it. */
  pay?: PayView;
}

const str = (v: unknown, max = 2000): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
const pick = <T extends string>(v: unknown, of: readonly T[]): T | null => (of.includes(v as T) ? (v as T) : null);
const url = (v: unknown): string | null => (typeof v === 'string' && /^https?:\/\/[^\s"'<>]+$/i.test(v) ? v.slice(0, 600) : null);

export const planMeta = (state: AssistantState): PlanMeta => state.plan ?? { v: 1 };
export const isQuestion = (it: AssistantItem): boolean => it.group === 'wishQuestions';
const isRow = (it: AssistantItem): boolean => it.group === 'wishMissions' || it.group === 'wishResources';
const live = (it: AssistantItem): boolean => it.status !== 'dropped';
const must = (it: AssistantItem): boolean => it.spec?.importance !== 'nice';

/** The row's own range: one figure is both ends, and a reversed pair is turned around. */
export function rowRange(it: AssistantItem): PlanRange | null {
  const a = num(it.spec?.low);
  const b = num(it.spec?.high);
  if (a === null && b === null) return null;
  const x = a ?? b!;
  const y = b ?? a!;
  return { low: Math.min(x, y), high: Math.max(x, y) };
}

/** Town or area: the link goes to many people, and a wish may know the house. */
const area = (v: unknown): string =>
  str(v, 200)
    .split(',')
    .filter((part) => !/\d/.test(part))
    .join(',')
    .trim()
    .slice(0, 80);

const optionOf = (it: AssistantItem, names: Set<string>): string | null => {
  const o = str(it.spec?.option, 80);
  return o && names.has(o) ? o : null;
};

/** What the must rows of one option add up to, with the rows every option needs. */
function sumFor(rows: AssistantItem[], option: string | null, names: Set<string>): { range: PlanRange | null; unpriced: number } {
  let low = 0;
  let high = 0;
  let priced = 0;
  let unpriced = 0;
  for (const it of rows) {
    if (!must(it)) continue;
    const o = optionOf(it, names);
    if (o && o !== option) continue;
    const r = rowRange(it);
    if (!r) {
      unpriced++;
      continue;
    }
    priced++;
    low += r.low;
    high += r.high;
  }
  return { range: priced ? { low, high } : null, unpriced };
}

function totals(state: AssistantState) {
  const meta = planMeta(state);
  const rows = state.items.filter((it) => isRow(it) && live(it));
  const options = (meta.options ?? []).map((o) => ({ name: str(o?.name, 80), note: str(o?.note, 300) })).filter((o) => o.name);
  const names = new Set(options.map((o) => o.name));
  const choice = meta.choice && names.has(meta.choice) ? meta.choice : null;
  const perOption: OptionView[] = options.map((o) => ({ ...o, ...sumFor(rows, o.name, names) }));

  let range: PlanRange | null;
  let unpriced: number;
  const chosen = perOption.find((o) => o.name === choice);
  if (chosen) ({ range, unpriced } = chosen);
  else if (perOption.length) {
    // Nobody chose yet, so the honest range runs from the cheapest option to the dearest.
    const known = perOption.flatMap((o) => (o.range ? [o.range] : []));
    range = known.length ? { low: Math.min(...known.map((r) => r.low)), high: Math.max(...known.map((r) => r.high)) } : null;
    unpriced = Math.max(...perOption.map((o) => o.unpriced));
  } else ({ range, unpriced } = sumFor(rows, null, names));

  return { rows, names, choice, perOption, range, unpriced };
}

export const headlineRange = (state: AssistantState): PlanRange | null => totals(state).range;
/** The headline, and how many must rows it leaves out for having no price. */
export function estimate(state: AssistantState): { range: PlanRange | null; unpriced: number } {
  const { range, unpriced } = totals(state);
  return { range, unpriced };
}

/** What a row adds to the high end of the headline: nothing when it is optional, off, or of a way nobody chose. */
export const addsToHigh = (state: AssistantState, it: AssistantItem): number =>
  live(it) && must(it) && !outsideWay(state, it) ? (rowRange(it)?.high ?? 0) : 0;

const answerOf = (it: AssistantItem): QuestionView['answer'] => {
  const a = it.spec?.answer as Record<string, unknown> | undefined;
  const text = str(a?.text, 600);
  return text ? { text, by: str(a?.by, 40), basis: pick(a?.basis, BASES) ?? 'said' } : null;
};

export const takenOf = (it: AssistantItem): string | null => {
  const t = it.spec?.takenBy as Record<string, unknown> | undefined;
  return t ? str(t.name, 40) || null : null;
};

/** A row of a way the owner did not choose. It stays in the plan and never reaches the wish. */
export function outsideWay(state: AssistantState, it: AssistantItem): boolean {
  if (!state.plan) return false;
  const o = optionOf(it, new Set((state.plan.options ?? []).map((x) => x.name)));
  return !!o && o !== state.plan.choice;
}

function svgSrc(svg: unknown): string | null {
  const s = str(svg, 40_000);
  return s.startsWith('<svg') ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}` : null;
}

const offerView = (o: PlanOffer): OfferView => ({
  id: String(o.id),
  kind: o.kind,
  text: str(o.text, 600),
  name: str(o.name, 40),
  contact: str(o.contact, 120) || null,
  at: str(o.at, 40),
  status: o.status,
  propose: proposal(o.propose)
});

function proposal(p: PlanProposal | undefined): PlanProposal | null {
  if (!p) return null;
  const group = pick(p.group, PLAN_GROUPS);
  const label = str(p.label, 200);
  const low = num(p.low);
  const high = num(p.high);
  return { ...(group ? { group } : {}), ...(label ? { label } : {}), ...(low !== null ? { low } : {}), ...(high !== null ? { high } : {}) };
}

const talkView = (m: PlanTalk): TalkView => ({
  id: String(m.id),
  name: str(m.name, 40),
  text: str(m.text, 500),
  at: str(m.at, 40),
  by: pick(m.by, ['owner', 'editor'] as const)
});

export function planView(state: AssistantState, opts: { owner?: boolean; editor?: boolean } = {}): PlanView {
  const meta = planMeta(state);
  const fields = state.fields ?? {};
  const { rows, names, choice, perOption, range, unpriced } = totals(state);
  const questions = state.items.filter((it) => isQuestion(it) && live(it));
  const open = new Set(questions.filter((q) => !answerOf(q)).map((q) => q.key));
  const nameOf = new Map(rows.map((r) => [r.key, r.label]));
  const offers = Array.isArray(meta.offers) ? meta.offers : [];
  const talk = Array.isArray(meta.talk) ? meta.talk : [];
  const additions = offers.filter((o) => o.kind === 'add' && o.status !== 'in');

  const gap = (it: AssistantItem): GapView => {
    const mine = offers.filter((o) => o.gap === it.key);
    return {
      key: it.key,
      name: str(it.label, 200),
      note: str(it.why, 300),
      must: must(it),
      waiting: mine.filter((o) => o.status === 'new').length,
      ...(opts.owner ? { offers: mine.map(offerView) } : {}),
      talk: talk.filter((m) => m.gap === it.key).map(talkView)
    };
  };
  const waits = (it: AssistantItem): string[] =>
    Array.isArray(it.spec?.waitsFor) ? (it.spec!.waitsFor as unknown[]).filter((k): k is string => typeof k === 'string') : [];

  const rowViews = rows.map((it): RowView => {
    const r = rowRange(it);
    return {
      ...gap(it),
      kind: it.group === 'wishMissions' ? 'work' : 'thing',
      hours: num(it.spec?.hoursEst),
      quantity: num(it.spec?.quantityEst),
      low: r?.low ?? null,
      high: r?.high ?? null,
      basis: r ? (pick(it.spec?.basis, BASES) ?? 'guess') : null,
      sourceUrl: url(it.spec?.sourceUrl),
      who: pick(it.spec?.who, WHO),
      option: optionOf(it, names),
      waitsFor: waits(it).filter((k) => open.has(k)),
      takenBy: takenOf(it),
      found: !!it.committed?.accepted,
      answered: !!it.committed
    };
  });

  const questionViews = questions.map(
    (it): QuestionView => ({
      ...gap(it),
      who: str(it.spec?.who, 80),
      how: str(it.spec?.how, 300),
      blocks: rows.filter((r) => waits(r).includes(it.key)).map((r) => str(r.label, 200)),
      answeredBy: nameOf.get(str(it.spec?.answeredBy, 40)) ?? null,
      answer: answerOf(it)
    })
  );

  const answers = questionViews.filter((q) => q.must && !q.answer).length;
  // Until an option is chosen only the rows every option needs are missing hands.
  const hands = rowViews.filter((r) => r.must && !r.takenBy && !r.found && (!r.option || r.option === choice)).length;
  const needsChoice = perOption.length > 1 && !choice;
  const src = svgSrc(meta.sketch?.svg);

  return {
    title: str(fields.title, 120),
    summary: str(meta.summary, 1500),
    place: area(fields.place),
    currency: /^[A-Z]{3}$/.test(str(fields.currency)) ? str(fields.currency) : 'ILS',
    goBy: /^\d{4}-\d{2}-\d{2}$/.test(str(fields.dateTo)) ? str(fields.dateTo) : null,
    sketch: src ? { src, caption: str(meta.sketch?.caption, 300) } : null,
    options: perOption,
    choice,
    rows: rowViews,
    questions: questionViews,
    aside:
      opts.owner || opts.editor
        ? state.items.filter((it) => !live(it) && (isRow(it) || isQuestion(it))).map((it) => ({ key: it.key, name: str(it.label, 200) }))
        : [],
    additions: { waiting: additions.filter((o) => o.status === 'new').length, ...(opts.owner ? { offers: additions.map(offerView) } : {}) },
    range,
    unpriced,
    first: meta.first && num(meta.first.low) !== null && num(meta.first.high) !== null ? { low: meta.first.low, high: meta.first.high } : null,
    missing: { answers, hands, choice: needsChoice },
    ready: rowViews.length > 0 && !answers && !hands && !needsChoice
  };
}

/** What is missing, in one line for a list, a share card or a chat preview. */
export function missingLine(v: Pick<PlanView, 'missing' | 'ready'>, t: (key: string, params?: Record<string, unknown>) => string): string {
  if (v.ready) return t('wishPlan.missing.none');
  const parts = missingParts(v, t);
  return parts.length ? `${t('wishPlan.missing.title')}: ${parts.join(' · ')}` : '';
}

export function missingParts(v: Pick<PlanView, 'missing'>, t: (key: string, params?: Record<string, unknown>) => string): string[] {
  const n = (count: number, one: string, many: string) => (!count ? '' : count === 1 ? t(`wishPlan.missing.${one}`) : t(`wishPlan.missing.${many}`, { count }));
  return [
    n(v.missing.answers, 'answer1', 'answers'),
    v.missing.choice ? t('wishPlan.missing.choice') : '',
    n(v.missing.hands, 'hand1', 'hands')
  ].filter(Boolean);
}

/** Did the range get tighter since the plan was opened? (Lower alone is not narrower.) */
export function narrowed(view: Pick<PlanView, 'range' | 'first'>): boolean {
  if (!view.range || !view.first) return false;
  return view.range.high - view.range.low < view.first.high - view.first.low;
}
