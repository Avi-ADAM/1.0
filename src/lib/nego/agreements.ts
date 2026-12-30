/**
 * The versions of three agreements that keep every round whole — pure:
 *
 * - removing or changing an object of the rikma (`archiveObject` / `editObject`),
 * - a subsistence stipend (`stipendPledge` / `stipendProgram`),
 * - the price of a product request (`sheirutnego` rounds).
 *
 * The rounds arrive already read (`ArchiveDecisionView`, `StipendDecisionView`,
 * `QuoteState`); here they become versions the negotiation screens show.
 */

import type { ArchiveDecisionView, ArchRoundView } from '$lib/archive/decisionView';
import type { QuoteSide, QuoteState } from '$lib/sheirut/quoteState';
import type { StipendDecisionView, StipendRoundView } from '$lib/stipend/decisionView';
import { numbered, type NegoVersion, type TermField, type Terms } from './versions';

type Say = (key: string, vars?: Record<string, unknown>) => string;
type Row = Omit<NegoVersion, 'n' | 'changed' | 'onTable'>;

const num = (v: unknown): number => Number(v) || 0;
/** A ceiling of 0 is no ceiling. */
const orNone = (v: unknown): number | null => (num(v) > 0 ? num(v) : null);

const row = (
  r: { proposedById: string | null; proposedByName: string | null; zman: string | null; why: string | null; signedIds: string[] },
  terms: Terms
): Row => ({
  by: r.proposedById,
  byUser: r.proposedByName ? { username: r.proposedByName } : undefined,
  side: null,
  at: r.zman,
  terms,
  signed: [...new Set([...(r.proposedById ? [r.proposedById] : []), ...r.signedIds])],
  why: r.why
});

// ── Removing or changing an object ─────────────────────────────────────────

/** What becomes of the object, with what is done about its hours: one sentence. */
export function outcomeText(t: Terms, scope: 'archive' | 'release', say: Say, day: (iso: string) => string): string {
  if (t.mode === 'keep') return say('archive.nego.stays');
  return [
    say(scope === 'release' ? 'archive.nego.frees' : 'archive.nego.leaves'),
    t.hoursOutcome === 'credit' && t.hoursToCredit != null
      ? say('archive.hours.creditAmount', { count: t.hoursToCredit })
      : t.hoursOutcome
        ? say(`archive.hours.${t.hoursOutcome}`)
        : '',
    t.hoursOutcome === 'transfer' && t.transferToName ? say('archive.hours.transferTo', { name: t.transferToName }) : '',
    t.hoursOutcome === 'endOfCycle' && t.effectiveFrom
      ? say('archive.hours.effectiveFrom', { date: day(t.effectiveFrom) })
      : ''
  ]
    .filter(Boolean)
    .join(' · ');
}

const isMission = (v: ArchiveDecisionView) => v.targetKind === 'openMission' || v.targetKind === 'missionInProgress';

export function archiveFields(view: ArchiveDecisionView, say: Say, day: (iso: string) => string): TermField[] {
  const mission = isMission(view);
  return [
    { key: 'mode', label: 'archive.nego.outcome', kind: 'said', of: (t) => outcomeText(t, view.scope, say, day) },
    { key: 'name', label: 'archive.nego.name', kind: 'text' },
    { key: 'descrip', label: 'archive.nego.descrip', kind: 'long' },
    { key: 'hm', label: mission ? 'nego.f.hours' : 'archive.nego.hm', kind: 'count' },
    { key: 'price', label: mission ? 'nego.f.perhour' : 'archive.nego.price', kind: 'money' },
    ...(mission
      ? [{ key: 'total', label: 'nego.f.total', kind: 'money' as const, of: (t: Terms) => num(t.hm) * num(t.price) }]
      : []),
    { key: 'kindOf', label: 'archive.nego.kindOf', kind: 'kindOf' },
    { key: 'howMany', label: 'archive.nego.howMany', kind: 'count' },
    { key: 'shiftsMin', label: 'archive.nego.shiftsMin', kind: 'count' },
    { key: 'shiftsMax', label: 'archive.nego.shiftsMax', kind: 'count' },
    { key: 'sqadualed', label: 'archive.nego.startDate', kind: 'date' },
    { key: 'sqadualedf', label: 'archive.nego.endDate', kind: 'date' }
  ];
}

const OBJECT_TERMS = [
  'name', 'descrip', 'hm', 'price', 'kindOf', 'howMany', 'shiftsMin', 'shiftsMax', 'sqadualed', 'sqadualedf'
] as const;

/** A round says only what it moves; the rest is the object as it is today. */
export function archiveVersions(view: ArchiveDecisionView | null | undefined, fields: TermField[]): NegoVersion[] {
  if (!view) return [];
  const today = { ...view.current, name: view.current?.name ?? view.targetName, price: view.current?.price ?? view.perhour };
  const rounds: ArchRoundView[] = view.rounds?.length ? view.rounds : [view.standing];
  return numbered(
    fields,
    rounds.map((r, i) =>
      row(
        // The first round's reason may be written on the decision itself.
        { ...r, why: r.why ?? (i === 0 ? view.why : null) },
        {
          mode: r.mode,
          hoursOutcome: r.hoursOutcome,
          hoursToCredit: r.hoursToCredit,
          transferToName: r.transferToName,
          effectiveFrom: r.effectiveFrom,
          ...Object.fromEntries(OBJECT_TERMS.map((k) => [k, r[k] ?? today[k] ?? null]))
        }
      )
    )
  );
}

// ── A stipend ──────────────────────────────────────────────────────────────

export const stipendFields = (say: Say): TermField[] => [
  { key: 'mode', label: 'stipend.terms.mode', kind: 'said', of: (t) => say(`stipend.mode.${t.mode}`) },
  { key: 'stipendRate', label: 'stipend.terms.rate', kind: 'money' },
  {
    key: 'costShare',
    label: 'stipend.nego.share',
    kind: 'said',
    // A gift buys no part of the rikma, so nobody carries its cost there.
    of: (t) => (t.mode === 'gift' ? '' : `${Math.round(num(t.costShare) * 100)}%`)
  },
  { key: 'totalCap', label: 'stipend.terms.totalCap', kind: 'money', of: (t) => orNone(t.totalCap) },
  { key: 'monthlyCap', label: 'stipend.terms.monthlyCap', kind: 'money', of: (t) => orNone(t.monthlyCap) },
  { key: 'noticeCycles', label: 'stipend.terms.noticeCycles', kind: 'count' },
  { key: 'revenueTrigger', label: 'stipend.terms.revenueTrigger', kind: 'money', of: (t) => orNone(t.revenueTrigger) }
];

const stipendTerms = (r: StipendRoundView): Terms => ({
  mode: r.mode,
  costShare: r.costShare,
  equityMultiplier: r.equityMultiplier,
  stipendRate: r.stipendRate,
  monthlyCap: orNone(r.monthlyCap),
  totalCap: orNone(r.totalCap),
  noticeCycles: r.noticeCycles ?? 1,
  revenueTrigger: orNone(r.revenueTrigger),
  recourse: r.recourse
});

export function stipendVersions(view: StipendDecisionView | null | undefined, fields: TermField[]): NegoVersion[] {
  if (!view) return [];
  return numbered(
    fields,
    view.rounds.map((r, i) => row({ ...r, why: r.why ?? (i === 0 ? view.why : null) }, stipendTerms(r)))
  );
}

// ── The price of a request ─────────────────────────────────────────────────

/** Null while the price is open: nobody said a number yet. */
const quoteTotal = (t: Terms): number | null =>
  t.price == null ? null : Math.round(num(t.price) * (num(t.quant) || 1) * 100) / 100;

export const QUOTE_FIELDS: TermField[] = [
  { key: 'price', label: 'deals.quote.unitPrice', kind: 'money' },
  { key: 'quant', label: 'deals.quote.quantity', kind: 'count' },
  { key: 'total', label: 'deals.quote.total', kind: 'money', of: quoteTotal },
  { key: 'start', label: 'deals.quote.startDate', kind: 'date' },
  { key: 'end', label: 'deals.quote.finnishDate', kind: 'date' }
];

/**
 * A request's dates are days, stored as midnight UTC. The screens read local time, so
 * a day travels as that same day's local midnight and goes back the way it came.
 */
export function dayIn(iso: string | null | undefined): string | null {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).toISOString();
}
export function dayOut(at: number | null): string | null {
  if (at == null) return null;
  const d = new Date(at);
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString();
}

/**
 * `who` names a side to the reader ("me", "the shop"). Until the first round the one
 * version is the request itself; after it the request's own numbers are not kept
 * (every round is written over them), so the versions begin with the first round.
 */
export function quoteVersions(quote: QuoteState, who: (side: QuoteSide) => string): NegoVersion[] {
  const version = (side: QuoteSide, by: string, at: string | null, terms: Terms): Row => ({
    by,
    byUser: { username: who(side) },
    side: null,
    at,
    terms,
    signed: [by]
  });
  const standing: Terms = {
    price: quote.price,
    quant: quote.quant,
    start: dayIn(quote.startDate),
    end: dayIn(quote.finnishDate)
  };
  if (!quote.rounds.length) return numbered(QUOTE_FIELDS, [version('customer', 'customer', null, standing)]);
  const last = quote.rounds.length - 1;
  return numbered(
    QUOTE_FIELDS,
    quote.rounds.map((r, i) =>
      version(
        r.side,
        r.byUserId || r.side,
        r.createdAt,
        i === last
          ? standing
          : { price: r.price, quant: r.quant ?? 1, start: dayIn(r.startDate), end: dayIn(r.finnishDate) }
      )
    )
  );
}
