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

/** answer = to a question; me = "I'm on it"; someone = "I know someone". */
export const OFFER_KINDS = ['answer', 'me', 'someone'] as const;
export type OfferKind = (typeof OFFER_KINDS)[number];

/**
 * - `new`   — waiting for the owner; counted, never shown to others
 * - `in`    — the owner put it into the plan
 * - `aside` — not now. Reversible, and nobody is told no.
 */
export type OfferStatus = 'new' | 'in' | 'aside';

export interface PlanOffer {
  id: string;
  /** The key of the question or row it answers. */
  gap: string;
  kind: OfferKind;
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

export interface PlanRange {
  low: number;
  high: number;
}

export interface PlanOption {
  name: string;
  note?: string;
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
  offerContact: 120
} as const;
