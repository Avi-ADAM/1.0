/**
 * The living wish — "what it takes" (docs/inprogress/PLAN_LIVING_WISH.md).
 *
 * A plan is a wish session (`assistant-session`, kind `wish`) that says what is
 * known and what is still missing: work, things, and **questions nobody has
 * answered yet**. It is an estimate, never a quote — nobody committed to it.
 *
 * What lives where in the session's state:
 *   items   the rows (`wishMissions`, `wishResources`) and the questions
 *           (`wishQuestions`); their figures and sources are in `spec`
 *   fields  title, place, currency, dateTo — the fields every wish session has
 *   plan    everything else: the options, the sketch, what people offered
 *
 * `spec` is free JSON that an outside agent wrote, so nothing here is trusted on
 * the way out: `view.ts` reads each value by type and drops the rest.
 */

/** What a figure or an answer rests on. Shown beside it, always. */
export const BASES = ['guess', 'said', 'published', 'confirmed'] as const;
export type Basis = (typeof BASES)[number];

/** Who may do a row. `licensed` = electricity, height, structure, gas. */
export const WHO = ['anyone', 'skilled', 'licensed'] as const;
export type Who = (typeof WHO)[number];

/** What fills a gap. answer = to a question; me = "I'm on it"; someone = "I know someone". */
export const FILL_KINDS = ['answer', 'me', 'someone'] as const;
/** What changes the list itself (C4): a row's name or price, taking it off, or a new one. */
export const EDIT_KINDS = ['change', 'drop', 'add'] as const;
export const OFFER_KINDS = [...FILL_KINDS, ...EDIT_KINDS] as const;
export type OfferKind = (typeof OFFER_KINDS)[number];

export const PLAN_GROUPS = ['wishQuestions', 'wishMissions', 'wishResources'] as const;
export type PlanGroup = (typeof PLAN_GROUPS)[number];

/** What a `change` or an `add` asks for. Only what differs from the row is kept. */
export interface PlanProposal {
  group?: PlanGroup;
  label?: string;
  low?: number;
  high?: number;
}

/**
 * - `new`   — waiting for the owner; counted, never shown to others
 * - `in`    — the owner put it into the plan
 * - `aside` — not now. Reversible, and nobody is told no.
 */
export type OfferStatus = 'new' | 'in' | 'aside';

export interface PlanOffer {
  id: string;
  /** The key of the question or row it answers. Empty for an `add` nobody put in yet. */
  gap: string;
  kind: OfferKind;
  propose?: PlanProposal;
  text: string;
  /** First name, as they wrote it. */
  name: string;
  /** Only the owner ever sees this. */
  contact?: string;
  at: string;
  /** Set when they were signed in. */
  uid?: string;
  status: OfferStatus;
}

/** A message in the conversation beside a row. Everyone with the link reads it. */
export interface PlanTalk {
  id: string;
  gap: string;
  name: string;
  text: string;
  at: string;
  uid?: string;
  /** Written by someone who edits the plan, so the page can say so. */
  by?: 'owner' | 'editor';
}

/** Someone the owner chose to edit beside them. Their link stops working once they are off this list. */
export interface PlanEditor {
  id: string;
  name: string;
  at: string;
}

export interface PlanRange {
  low: number;
  high: number;
}

export interface PlanOption {
  name: string;
  note?: string;
}

/**
 * An answer to a supplier that is outside what everyone who pays signed
 * (docs/inprogress/PLAN_GROUP_BUYERS.md §2.3). It waits here, and the supplier knows nothing
 * of it, until the signatures cover it. One for each proposal: a later answer replaces it.
 */
export interface PlanAsk {
  /** The proposal it answers. */
  id: string;
  do: 'approve' | 'counter';
  amount: number | null;
  price: number | null;
  track?: string;
  note?: string;
  /** The round it answers. Once the supplier moved, it answers nothing. */
  round: number;
  at: string;
}

export interface PlanMeta {
  v: 1;
  summary?: string;
  options?: PlanOption[];
  /** The option the owner settled on. */
  choice?: string;
  sketch?: { svg: string; caption?: string };
  /** The range when the plan was opened, so the page can say how far it narrowed. */
  first?: PlanRange;
  offers?: PlanOffer[];
  talk?: PlanTalk[];
  editors?: PlanEditor[];
  asks?: PlanAsk[];
  /** The range the people who helped were last told of, and when. */
  told?: PlanRange & { at: string };
}

export const PLAN_LIMITS = {
  rows: 60,
  questions: 30,
  options: 4,
  title: 120,
  summary: 1500,
  label: 200,
  note: 300,
  svg: 40_000,
  offers: 150,
  /** Unread offers on one gap: past it, whoever has the link cannot fill the row further. */
  offersPerGap: 20,
  offerText: 600,
  offerName: 40,
  offerContact: 120,
  talk: 300,
  talkPerGap: 60,
  talkText: 500,
  editors: 10
} as const;
