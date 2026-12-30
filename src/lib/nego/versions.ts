/**
 * Every version of a negotiated thing, whole and under the name of whoever
 * proposed it — pure. The one reading of the rounds that the counter form, the
 * vote cards and the version screens share.
 *
 * The rounds are stored in two opposite ways:
 *
 * - A rikma's own proposal (`pendm` / `pmash`) holds the version on the table, and a
 *   round (`negopendmission` / `nego-mash`) holds what the member who countered
 *   **replaced**: the old value of each field they changed, under *their* name. So a
 *   version is rebuilt by walking back from today, and the old values belong to
 *   whoever spoke before them (`versionsFromSnapshots`).
 * - A candidacy (`ask` / `askm`) leaves the open listing alone, and a round holds the
 *   terms its author **asks for** over that listing (`versionsFromRounds`).
 *
 * A null in a round means "said nothing about it", in both.
 */

import { baseAfterRound, riskPart, storedBase } from '$lib/missions/riskRate';
import { cycleValue, resourceValue, roundTerms } from '$lib/resources/value';
import { voterOf, type RoundVote } from '$lib/decision/rounds';
import { readableText } from './textDiff';

/** The terms of one version, by the field names below. A field nobody set is absent. */
export type Terms = Record<string, any>;

export type FieldKind =
  | 'text'
  | 'long'
  | 'link'
  | 'count'
  | 'money'
  | 'date'
  | 'flag'
  | 'kindOf'
  | 'place'
  | 'names'
  | 'acts'
  /** Already in words: `of` says it. */
  | 'said';

export type TermField = {
  key: string;
  /** i18n key; '' for the only term there is, which needs no name */
  label: string;
  kind: FieldKind;
  /** Read from the terms when it is not a term of its own (a total, the risk inside the rate). */
  of?: (t: Terms) => unknown;
  /** For `names`: the catalog field a row is named by. */
  nameField?: string;
};

export type Side = 'candidate' | 'project';

export type NegoVersion = {
  /** 1 for the first proposal */
  n: number;
  /** Who proposed it: their id, or null when the row does not say. */
  by: string | null;
  /** The author's user attributes, when the round carries them. */
  byUser?: unknown;
  side: Side | null;
  at: string | null;
  terms: Terms;
  /** Keys of the fields that differ from the version before. */
  changed: string[];
  onTable: boolean;
  /** Ids of whoever said yes to this version. */
  signed: string[];
  /** The author's own words about it. */
  why?: string | null;
};

const num = (v: unknown): number => Number(v) || 0;
const unset = (v: unknown): boolean => v == null || v === '' || v === 'undefined' || v === 'null';
const rowsOf = (rel: any): any[] => (Array.isArray(rel) ? rel : Array.isArray(rel?.data) ? rel.data : []);
const placeOf = (loc: any): any => (Array.isArray(loc) ? (loc[0] ?? null) : (loc ?? null));

/** Midday-proof: a stored ISO date, or what the form's picker writes (`HH:mm DD/MM/YYYY`). */
export function termTime(v: unknown): number | null {
  if (unset(v)) return null;
  const typed = /^(\d{1,2}):(\d{2}) (\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(String(v));
  const at = typed
    ? new Date(+typed[5], +typed[4] - 1, +typed[3], +typed[1], +typed[2])
    : new Date(v as any);
  return Number.isNaN(at.getTime()) ? null : at.getTime();
}

const samePlace = (a: any, b: any): boolean => {
  const key = (l: any) => {
    const mode = l?.location_mode ?? 'unspecified';
    const point = l?.lat != null && l?.lng != null;
    return JSON.stringify([
      mode,
      point ? [Number(l.lat), Number(l.lng), l.radius ?? 15] : null,
      String(l?.location_hint ?? '').trim()
    ]);
  };
  return key(a) === key(b);
};

const actKey = (a: any): string => {
  const x = a?.attributes ?? a ?? {};
  return JSON.stringify([x.shem ?? '', x.des || '', x.link || '', termTime(x.dateS), termTime(x.dateF)]);
};

export function sameTerm(kind: FieldKind, a: unknown, b: unknown): boolean {
  switch (kind) {
    case 'count':
    case 'money':
      return Math.abs(num(a) - num(b)) < 0.005;
    case 'flag':
      return (a === true) === (b === true);
    case 'date':
      return termTime(a) === termTime(b);
    case 'place':
      return samePlace(placeOf(a), placeOf(b));
    case 'names': {
      const ids = (v: unknown) => rowsOf(v).map((r) => String(r.id)).sort().join();
      return ids(a) === ids(b);
    }
    case 'acts':
      return rowsOf(a).map(actKey).sort().join() === rowsOf(b).map(actKey).sort().join();
    case 'long':
      return readableText(a) === readableText(b);
    default:
      return (unset(a) ? '' : String(a).trim()) === (unset(b) ? '' : String(b).trim());
  }
}

export const termOf = (field: TermField, terms: Terms | null | undefined): unknown =>
  terms ? (field.of ? field.of(terms) : terms[field.key]) : undefined;

/** The fields whose value differs between two versions, in the order they are listed. */
export const changesBetween = (fields: TermField[], a: Terms, b: Terms): string[] =>
  fields.filter((f) => !sameTerm(f.kind, termOf(f, a), termOf(f, b))).map((f) => f.key);

/** Nothing to say about it in this version. */
export function isBlank(kind: FieldKind, v: unknown): boolean {
  if (kind === 'names' || kind === 'acts') return rowsOf(v).length === 0;
  if (kind === 'count' || kind === 'money') return num(v) === 0;
  if (kind === 'date') return termTime(v) == null;
  if (kind === 'long') return readableText(v) === '';
  if (kind === 'place') return samePlace(placeOf(v), null);
  return unset(v);
}

// ── What the two negotiated things are made of ─────────────────────────────

export const MISSION_FIELDS: TermField[] = [
  { key: 'name', label: 'common.name', kind: 'text' },
  { key: 'descrip', label: 'common.description', kind: 'long' },
  { key: 'notes', label: 'common.labels.specialNotes', kind: 'long' },
  { key: 'hours', label: 'nego.f.hours', kind: 'count' },
  { key: 'perhour', label: 'nego.f.perhour', kind: 'money' },
  { key: 'risk', label: 'mission.risk.label', kind: 'money', of: (t) => riskPart(t.perhour, t.baseRate) },
  { key: 'seats', label: 'nego.f.headcount', kind: 'count', of: (t) => Math.max(1, num(t.seats)) },
  { key: 'total', label: 'nego.f.total', kind: 'money', of: (t) => num(t.hours) * num(t.perhour) * Math.max(1, num(t.seats)) },
  { key: 'monthly', label: 'nego.f.monthly', kind: 'flag' },
  { key: 'start', label: 'common.startDate', kind: 'date' },
  { key: 'end', label: 'common.finishDate', kind: 'date' },
  { key: 'place', label: 'common.labels.location', kind: 'place' },
  { key: 'skills', label: 'nego.f.skills', kind: 'names', nameField: 'skillName' },
  { key: 'roles', label: 'nego.f.roles', kind: 'names', nameField: 'roleDescription' },
  { key: 'ways', label: 'nego.f.ways', kind: 'names', nameField: 'workWayName' },
  { key: 'acts', label: 'common.labels.tasks', kind: 'acts' }
];

/** The books' own number for these terms; a recurring expense is one cycle of it. */
export function resourceWorth(t: Terms, each: unknown): number {
  const iso = (v: unknown) => {
    const at = termTime(v);
    return at == null ? null : new Date(at).toISOString();
  };
  const terms = { kindOf: t.kindOf, price: num(each), units: t.units, start: iso(t.start), end: iso(t.end) };
  return t.recurring ? cycleValue(terms) : resourceValue(terms);
}

export const RESOURCE_FIELDS: TermField[] = [
  { key: 'name', label: 'common.name', kind: 'text' },
  { key: 'descrip', label: 'common.description', kind: 'long' },
  { key: 'notes', label: 'common.labels.specialNotes', kind: 'long' },
  { key: 'link', label: 'mash.linkto', kind: 'link' },
  { key: 'kindOf', label: 'mash.kindof', kind: 'kindOf' },
  { key: 'units', label: 'mash.noof', kind: 'count' },
  { key: 'price', label: 'mash.shovi', kind: 'money' },
  { key: 'easy', label: 'mash.shovile', kind: 'money' },
  { key: 'total', label: 'nego.f.total', kind: 'money', of: (t) => resourceWorth(t, num(t.easy) || t.price) },
  { key: 'recurring', label: 'nego.cand.recurringExpense', kind: 'flag' },
  { key: 'cycleSize', label: 'nego.f.cycleSize', kind: 'count', of: (t) => (t.recurring ? num(t.cycleSize) || 1 : 0) },
  { key: 'start', label: 'common.startDate', kind: 'date' },
  { key: 'end', label: 'common.finishDate', kind: 'date' },
  { key: 'place', label: 'common.labels.location', kind: 'place' }
];

/** Only what is said: null, undefined and an unset string are left out. */
function said(from: Terms): Terms {
  return Object.fromEntries(Object.entries(from).filter(([, v]) => v !== null && v !== undefined));
}
/** A relation that came back empty may be "none" or "not said", so it says nothing. */
const named = (rel: any): any[] | null => (rowsOf(rel).length ? rowsOf(rel) : null);

/** A `negopendmission` row, in the names above. */
export const missionRound = (a: any): Terms =>
  said({
    name: a?.name,
    descrip: a?.descrip,
    notes: a?.hearotMeyuchadot,
    hours: a?.noofhours,
    perhour: a?.perhour,
    baseRate: a?.baseRate,
    seats: a?.howMany,
    monthly: a?.isMonth,
    start: a?.date ?? a?.mdate,
    end: a?.dates ?? a?.mdates,
    place: placeOf(a?.location),
    skills: named(a?.skills),
    roles: named(a?.tafkidims),
    ways: named(a?.work_ways),
    acts: a?.acts ? rowsOf(a.acts) : null
  });

/** A `nego-mash` row, in the names above. */
export function resourceRound(a: any): Terms {
  const r = roundTerms(a);
  return said({
    name: r.name,
    descrip: r.descrip,
    notes: r.spnot,
    link: r.linkto,
    kindOf: r.kindOf,
    units: r.hm,
    price: r.price,
    easy: r.easy,
    start: r.sqadualed,
    end: r.sqadualedf,
    recurring: a?.recurring,
    cycleSize: a?.cycleSize,
    place: placeOf(a?.location)
  });
}

/** What a round holds may depend on what stood beside it (the risk inside a rate). */
type Step = (from: Terms, round: Terms, base: Terms) => Terms;

/** Back one version: `round` is what the next one replaced. */
export const missionBefore: Step = (after, round) => {
  const before = { ...after, ...round };
  // A round that moved only the whole rate left the premium as it was, the same sum.
  before.baseRate =
    round.baseRate != null
      ? storedBase(before.perhour, round.baseRate)
      : round.perhour != null && riskPart(after.perhour, after.baseRate) > 0
        ? storedBase(before.perhour, num(before.perhour) - riskPart(after.perhour, after.baseRate))
        : after.baseRate;
  return before;
};

/** A candidacy round: its terms over the open listing, not over the round before it. */
export const missionOver: Step = (previous, round, listing) => ({
  ...listing,
  ...round,
  baseRate: baseAfterRound(listing, round),
  // An empty checklist is "did not say", and the last list anyone wrote still stands
  // (the server's `resolveAcceptedActs`).
  acts: round.acts?.length ? round.acts : previous.acts
});

const overlay: Step = (after, round) => ({ ...after, ...round });
const overListing: Step = (_previous, round, listing) => ({ ...listing, ...round });

export const MISSION_KIND = { fields: MISSION_FIELDS, read: missionRound, before: missionBefore, over: missionOver };
export const RESOURCE_KIND = { fields: RESOURCE_FIELDS, read: resourceRound, before: overlay, over: overListing };
export type NegoKind = typeof MISSION_KIND;

// ── The versions themselves ────────────────────────────────────────────────

type Row = { attributes?: any };
const attrsOf = (r: Row): any => r?.attributes ?? r ?? {};
const at = (a: any): number => termTime(a?.createdAt) ?? 0;
const orderOf = (v: RoundVote): number => num(v?.order);
const yesAt = (votes: RoundVote[], order: number): RoundVote[] =>
  votes.filter((v) => v?.what === true && orderOf(v) === order);
const idsOf = (votes: RoundVote[], by: string | null): string[] =>
  [...new Set([...(by ? [by] : []), ...votes.map(voterOf)])].filter(Boolean);
const idOf = (v: unknown): string | null => (v == null || v === '' ? null : String(v));

type First = { by?: unknown; byUser?: unknown; at?: unknown; side?: Side | null };

/** Numbered from the first, each with what it changed; the last is on the table. */
export const numbered = (fields: TermField[], list: Omit<NegoVersion, 'n' | 'changed' | 'onTable'>[]): NegoVersion[] =>
  list.map((v, i) => ({
    ...v,
    n: i + 1,
    changed: i ? changesBetween(fields, list[i - 1].terms, v.terms) : [],
    onTable: i === list.length - 1
  }));

/** The versions of a rikma's own proposal, oldest first. `terms` is what stands today. */
export function versionsFromSnapshots(
  kind: NegoKind,
  { terms, rounds, first = {}, votes = [] }: { terms: Terms; rounds?: Row[] | null; first?: First; votes?: RoundVote[] | null }
): NegoVersion[] {
  const rows = (rounds ?? []).map(attrsOf).sort((a, b) => at(a) - at(b));
  const vots = votes ?? [];
  const all: Terms[] = [terms];
  for (let i = rows.length - 1; i >= 0; i--) all.unshift(kind.before(all[0], kind.read(rows[i]), terms));

  // A counter opens the next order with its author's yes. The numbers line up with the
  // rows only while every round wrote its own; when two raced, only the last is known.
  const top = vots.reduce((m, v) => Math.max(m, orderOf(v)), 0);
  const last = all.length - 1;
  return numbered(
    kind.fields,
    all.map((t, i) => {
      const author = i ? rows[i - 1].users_permissions_user?.data : null;
      // Whoever proposed it is not on the row; their yes opened the first round.
      const by = i ? idOf(author?.id) : (idOf(first.by) ?? idOf(voterOf(yesAt(vots, 0)[0] ?? {})));
      const votesHere = i === last ? yesAt(vots, top) : top === last ? yesAt(vots, i) : [];
      return {
        by,
        byUser: i ? author?.attributes : first.byUser,
        side: null,
        at: idOf(i ? rows[i - 1].createdAt : first.at),
        terms: t,
        signed: idsOf(votesHere, by)
      };
    })
  );
}

/** The versions of a candidacy, oldest first: the open listing, then every round over it. */
export function versionsFromRounds(
  kind: NegoKind,
  {
    listing,
    rounds,
    first = {},
    candidate = {},
    votes = []
  }: {
    listing: Terms;
    rounds?: Row[] | null;
    /** The open listing's side: the rikma, unless said otherwise. */
    first?: First;
    candidate?: { id?: unknown; user?: unknown };
    votes?: RoundVote[] | null;
  }
): NegoVersion[] {
  const vots = votes ?? [];
  const rows = (rounds ?? []).map(attrsOf).sort((a, b) => num(a.ordern) - num(b.ordern) || at(a) - at(b));
  const taker = idOf(candidate.id);
  const all: Omit<NegoVersion, 'n' | 'changed' | 'onTable'>[] = [
    {
      by: idOf(first.by),
      byUser: first.byUser,
      side: first.side === undefined ? 'project' : first.side,
      at: idOf(first.at),
      terms: listing,
      signed: rows.some((r) => num(r.ordern) === 0) ? [] : idsOf(yesAt(vots, 0), null)
    }
  ];
  for (const r of rows) {
    const yes = yesAt(vots, num(r.ordern));
    // Round 0 is the terms they applied on, also when they are already a member of the rikma.
    const side: Side = r.proposedBy === 'project' && num(r.ordern) > 0 ? 'project' : 'candidate';
    // The round of a candidacy is read without its author: the first yes on it is theirs.
    const opener = yes.map(voterOf).find((id) => id && id !== taker) ?? null;
    const by = idOf(r.users_permissions_user?.data?.id) ?? (side === 'candidate' ? taker : opener);
    all.push({
      by,
      byUser: r.users_permissions_user?.data?.attributes ?? (side === 'candidate' ? candidate.user : undefined),
      side,
      at: idOf(r.createdAt),
      terms: kind.over(all[all.length - 1].terms, kind.read(r), listing),
      signed: idsOf(yes, by)
    });
  }
  return numbered(kind.fields, all);
}

export type Bid = { value: number; by: string | null; byUser?: unknown; side: Side | null; n: number; onTable: boolean };

/** The numbers that were on the table for one field, each once, under whoever last put it there. */
export function bidsOf(field: TermField | undefined, versions: NegoVersion[]): Bid[] {
  if (!field) return [];
  const seen = new Map<number, Bid>();
  let before: number | null = null;
  for (const v of versions) {
    const said = termOf(field, v.terms);
    // Nobody named a number (an open price, no ceiling): that is not a bid of 0.
    if (said == null || said === '') {
      before = null;
      continue;
    }
    const value = num(said);
    // A version that left the number alone did not say it.
    if (value !== before) seen.set(value, { value, by: v.by, byUser: v.byUser, side: v.side, n: v.n, onTable: false });
    if (v.onTable) seen.set(value, { ...seen.get(value)!, onTable: true });
    before = value;
  }
  return [...seen.values()].sort((a, b) => a.value - b.value);
}
