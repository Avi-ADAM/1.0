/**
 * What a received resource is worth to the rikma — one arithmetic for the card a
 * member approves it on, for the action that files it (`voteOnMaap`) and for a
 * partner rikma's stake (`stakeValue`). The members sign this number
 * (PLAN_VALUE_LEDGER V2ב), so the card and the books must never compute it apart.
 */

import { isTimed } from './kinds';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export type ResourceTerms = {
  /** total | rent | perUnit | daily | monthly | yearly; anything else counts as a whole price */
  kindOf?: string | null;
  /** for one unit (per day / month / year when it is counted so), or the whole value */
  price: number;
  units?: number | null;
  start?: string | null;
  end?: string | null;
};

/**
 * The nearest UTC midnight. A date picked as local midnight is stored a few hours off it,
 * and differently in summer and in winter; to the day, every device and the server agree.
 */
const wholeDay = (iso: string): Date => new Date(Math.round(new Date(iso).getTime() / MS_PER_DAY) * MS_PER_DAY);

/** `months` later, on the last day of the month when it has no such day. */
function monthsLater(from: Date, months: number): number {
  const [y, m] = [from.getUTCFullYear(), from.getUTCMonth() + months];
  return Date.UTC(y, m, Math.min(from.getUTCDate(), new Date(Date.UTC(y, m + 1, 0)).getUTCDate()));
}

/** Calendar months: 1 January to 1 July is six, and a part of a month is its share of that month. */
function calendarMonths(from: Date, to: Date): number {
  let whole = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth();
  if (monthsLater(from, whole) > to.getTime()) whole -= 1;
  const reached = monthsLater(from, whole);
  return whole + (to.getTime() - reached) / (monthsLater(from, whole + 1) - reached);
}

/**
 * How many days, months or years a time-bound resource is given for; null when it is not,
 * or its dates are missing. Days are counted as nights are, the 5th to the 7th is two, and
 * a day that ends where it began is one.
 */
export function resourcePeriods(t: Pick<ResourceTerms, 'kindOf' | 'start' | 'end'>): number | null {
  if (!isTimed(t.kindOf) || !t.start || !t.end) return null;
  const [from, to] = [wholeDay(t.start), wholeDay(t.end)];
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return null;
  if (t.kindOf === 'daily') return to < from ? 0 : Math.max(1, Math.round((to.getTime() - from.getTime()) / MS_PER_DAY));
  if (to <= from) return 0;
  return calendarMonths(from, to) / (t.kindOf === 'yearly' ? 12 : 1);
}

/** The kinds whose price is for one unit, so how many there are changes the value. */
export const countsUnits = (kindOf: string | null | undefined): boolean =>
  kindOf === 'perUnit' || isTimed(kindOf);

/**
 * How many units the price is multiplied by. By the unit, none is nothing. By the day,
 * the month or the year a missing or zero count is one: most of those rows were never asked.
 */
export function resourceUnits(t: Pick<ResourceTerms, 'kindOf' | 'units'>): number {
  if (!countsUnits(t.kindOf)) return 1;
  const units = Number(t.units);
  return units > 0 ? units : t.kindOf === 'perUnit' ? 0 : 1;
}

/** One day, month or year of all the units; for a resource not counted by time, the whole of it. */
export const cycleValue = (t: Pick<ResourceTerms, 'kindOf' | 'price' | 'units'>): number =>
  (Number(t.price) || 0) * resourceUnits(t);

/** Price × units × days, months or years, each only where the kind counts it. */
export const resourceValue = (t: ResourceTerms): number => cycleValue(t) * (resourcePeriods(t) ?? 1);

type Fields = Record<string, any> | null | undefined;

/** A field as set: null, undefined and '' all mean "not said here". */
const first = (...xs: unknown[]): any => xs.find((x) => x !== null && x !== undefined && x !== '');

/**
 * The number a need, a proposal or a round of it stands at: `easy` is the value for
 * the split (it may carry a risk premium), `price` the plain value behind it.
 */
export const standingPrice = (x: Fields): number => Number(x?.easy) || Number(x?.price) || 0;

/** The terms a negotiation round (`nego-mash`) can set. */
const ROUND_TERMS = ['name', 'descrip', 'spnot', 'easy', 'hm', 'price', 'kindOf', 'sqadualed', 'sqadualedf', 'linkto'] as const;

/**
 * What a round changes in the terms it was opened over: the fields it says. A value of
 * zero is an answer ("nothing for it"), so it does not fall back to the price behind it.
 */
export function roundTerms(round: Fields): Record<string, any> {
  const said: Record<string, any> = {};
  for (const k of ROUND_TERMS) if (round?.[k] !== null && round?.[k] !== undefined) said[k] = round[k];
  if ('easy' in said && Number(said.easy) === 0 && !('price' in said)) said.price = 0;
  return said;
}

/** The last round of a negotiation: what stands on the table. Null when nobody countered. */
export function lastRound(rounds: Array<{ attributes?: Fields }> | null | undefined): Fields {
  return (
    (rounds ?? []).reduce<{ attributes?: Fields } | null>(
      (a, b) => (a === null || Number(b?.attributes?.ordern ?? 0) > Number(a?.attributes?.ordern ?? 0) ? b : a),
      null
    )?.attributes ?? null
  );
}

/**
 * The terms a resource application (`Askm`, then `Maap`) stands on: the attributes of
 * what it answers, as Strapi returns them. What is filed is only a number one side put
 * on the table and the other approved: the last round, or the rikma's own offer when
 * nobody moved it. Never a number between the two.
 *
 * - An open resource: its terms, with the last round of the candidacy over them. An
 *   accepted round is already written on the open resource, so a `Maap` passes none.
 *   What the giver values it at (`sp.myp`) is not read here: when it differs it is a
 *   round of its own from the moment they apply (`askedOver`).
 * - A member's own proposal answers none. Its terms are the `Pmash` the rikma voted
 *   on, with the last counter of its candidacy over it.
 * - Neither linked (rows from before the link): what the giver's own `Sp` says.
 *
 * Missing the last two counted ten units, or a year, as one.
 */
export function applicationTerms(from: {
  sp: Fields;
  open?: Fields;
  pmash?: Fields;
  round?: Fields;
}): ResourceTerms & { units: number } {
  const sp = from.sp ?? {};
  if (from.open) {
    const o: Record<string, any> = { ...from.open, ...roundTerms(from.round) };
    const kindOf = first(o.kindOf, 'total');
    return {
      kindOf,
      price: standingPrice(o),
      // By the month a need that names no units is for one, as its page says; how many the giver has is not asked.
      units: Number(first(o.hm, kindOf === 'perUnit' ? sp.unit : null, 1)),
      start: first(o.sqadualed),
      end: first(o.sqadualedf)
    };
  }
  const p = from.pmash ?? {};
  const last = roundTerms(from.round ?? lastRound(p.askm?.data?.attributes?.nego_mashes?.data));
  const countered = 'easy' in last || 'price' in last;
  const kindOf = first(last.kindOf, p.kindOf, sp.kindOf, 'total');
  // By the day, the giver's own dates say when it is free, not for how many days it was asked.
  const free = kindOf === 'daily' ? {} : { start: sp.sdate, end: sp.fdate };
  return {
    kindOf,
    price: countered ? standingPrice({ ...p, ...last }) : standingPrice(p) || Number(sp.myp) || Number(sp.price) || 0,
    units: Number(first(last.hm, p.hm, sp.unit, 1)),
    start: first(last.sqadualed, p.sqadualed, free.start),
    end: first(last.sqadualedf, p.sqadualedf, free.end)
  };
}

/**
 * The number the giver asks for: the one they were shown and sent (`value`); without it,
 * their own value for the resource (`sp.myp`), when it is counted the same way as the
 * need; and when they never named one, the terms standing.
 */
export function askedPrice(from: { open: Fields; sp: Fields; round?: Fields; value?: unknown }): number {
  const { open, sp, round, value } = from;
  const given = value === null || value === undefined || value === '' ? NaN : Number(value);
  if (Number.isFinite(given) && given >= 0) return given;
  const standing = applicationTerms({ open: open ?? {}, sp: null, round });
  const sameKind = !sp?.kindOf || sp.kindOf === standing.kindOf;
  return sameKind && Number(sp?.myp) > 0 ? Number(sp?.myp) : standing.price;
}

/**
 * Is this round the giver's? Round 0 is the terms they applied on, also when they are
 * already a member of the rikma (its `proposedBy` then says 'project').
 */
export const byGiver = (round: Fields): boolean =>
  round != null && (round.proposedBy === 'candidate' || Number(round.ordern ?? 0) === 0);

/**
 * The terms the giver applied on, when all they changed is the number or the units: the
 * recorded value beside it already says so, and a round box would have nothing to add.
 */
export const isBareAsk = (round: Fields): boolean =>
  round != null &&
  Number(round.ordern ?? 0) === 0 &&
  round.price == null &&
  !['name', 'descrip', 'spnot', 'sqadualed', 'sqadualedf'].some((k) => round[k]);

/**
 * The last number each side named, so a card can say who offered what beside the one
 * number that is recorded. Null when that side named none.
 */
export function sidesOf(from: {
  open: Fields;
  sp: Fields;
  rounds?: Array<{ attributes?: Fields }> | null;
}): { asked: number | null; offered: number | null } {
  const { open, sp, rounds } = from;
  const said = (givers: boolean): number | null => {
    const last = lastRound(
      (rounds ?? []).filter(
        (r) => byGiver(r?.attributes) === givers && (r?.attributes?.easy != null || r?.attributes?.price != null)
      )
    );
    return last ? standingPrice({ ...open, ...roundTerms(last) }) : null;
  };
  return {
    asked: said(true) ?? (Number(sp?.myp) > 0 ? Number(sp?.myp) : null),
    offered: said(false) ?? (standingPrice(open) || null)
  };
}

/**
 * What the giver puts on the table by applying: the round that says how their offer
 * differs from the terms standing, or null when they ask for exactly that. A gap is not
 * an agreement yet, so it is written down for the other side to approve or counter.
 *
 * A pool that holds fewer units than were asked for offers the units it has.
 */
export function askedOver(from: { open: Fields; sp: Fields; round?: Fields; value?: unknown }): { easy?: number; hm?: number } | null {
  const { open, sp, round } = from;
  const standing = applicationTerms({ open: open ?? {}, sp: null, round });
  const asked = askedPrice(from);
  const has = Number(sp?.unit);
  const ask = {
    ...(asked !== standing.price ? { easy: asked } : {}),
    ...(standing.kindOf === 'perUnit' && has > 0 && has < standing.units ? { hm: has } : {})
  };
  return Object.keys(ask).length ? ask : null;
}
