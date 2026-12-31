/**
 * A one-off resource from "agreed" to "arrived" — the rules, in one place for the
 * card, the actions (proposeDelivery, voteOnMaap, withdrawDelivery) and the clock
 * (api/timegrama/maap).
 *
 * The acceptance `Maap` is the one-off resource *in progress*. It opens the moment the
 * rikma and the giver agree, and is on the heart of all of them from then on, with its
 * chat: where it is brought, when, what is needed. Two stages:
 *
 *   waiting — nobody said yet that anything was brought. No clock: silence cannot
 *             testify that something arrived.
 *   open    — a version of what arrived is on the table. Signed by everyone, or by
 *             silence at the end of the restime, it is what the rikma files. Another
 *             version is a new round, and the clock starts again.
 *
 * Nothing new is stored in Strapi:
 *  - `Maap.quantityDelivered` is the amount on the table (null = waiting);
 *  - the round is `vots.order`; the first round of a delivery is 1, so votes from before
 *    this (round 0) stay as history and sign nothing;
 *  - what becomes of the rest, and the words, are in the `why` of the yes that opened
 *    the round (as `$lib/finiapruval/rounds` does);
 *  - a card for a remainder carries the giver's promise the same way, in round 0.
 *
 * Pure: no fetch, no browser.
 */
import { countsUnits, resourcePeriods, resourceUnits, resourceValue, type ResourceTerms } from './value';
import { roundOf, standingOrder, standingVotes, voterId, type RoundVot } from '$lib/finiapruval/rounds';

/**
 * What becomes of the part that did not arrive:
 *  more  — the giver will still bring it;
 *  other — somebody else will: the rikma looks for it again;
 *  none  — it is not needed any more.
 */
export type Rest = 'more' | 'other' | 'none';
export const RESTS: readonly Rest[] = ['more', 'other', 'none'];

/** units — how many; time — units × days/months/years; value — money; whole — all or nothing. */
export type MeasureKind = 'units' | 'time' | 'value' | 'whole';

export interface Measure {
  kind: MeasureKind;
  /** All of what was agreed, in this measure. */
  full: number;
  /** What one of it is worth. */
  price: number;
}

const EPS = 1e-6;
const cents = (n: number) => Math.round(n * 100) / 100;

/** How the arrival of this resource is counted. */
export function measureOf(terms: ResourceTerms): Measure {
  if (countsUnits(terms.kindOf)) {
    const full = resourceUnits(terms) * (resourcePeriods(terms) ?? 1);
    if (full > 0) return { kind: terms.kindOf === 'perUnit' ? 'units' : 'time', full, price: Number(terms.price) || 0 };
  } else if (Number(terms.price) > 0) {
    return { kind: 'value', full: Number(terms.price), price: 1 };
  }
  return { kind: 'whole', full: 1, price: resourceValue(terms) };
}

/** What this much of it is worth. All of it is the agreed value itself, to the last digit. */
export function deliveredValue(terms: ResourceTerms, amount: number): number {
  const m = measureOf(terms);
  return Math.abs(amount - m.full) < EPS ? resourceValue(terms) : cents(amount * m.price);
}

/** What a yes on this much of it stands behind: the server returns it and the voter's device signs the same. */
export function versionTerms(terms: ResourceTerms, amount: number, giverId: string | null | undefined) {
  return {
    holder: giverId ? String(giverId) : '',
    value: deliveredValue(terms, amount),
    ...(measureOf(terms).kind === 'units' ? { units: amount, price: Number(terms.price) || 0 } : {})
  };
}

// ── what a version says ──────────────────────────────────────────────────────

const REST_SIGN: Record<Rest, string> = { more: '+', other: '?', none: '.' };
const num = (n: number) => String(Number(n.toFixed(6)));

export interface Version {
  from: number;
  amount: number;
  rest: Rest;
  note: string;
}

/** The `why` of the yes that opens a round: readable, and parseable for the card. */
export const encodeVersion = (v: Version): string => `📦 ${num(v.from)}→${num(v.amount)} ${REST_SIGN[v.rest]} | ${v.note.trim()}`;

export function parseVersion(why: string | null | undefined): Version | null {
  const m = /^📦 ([\d.]+)→([\d.]+) ([+?.]) \| ([\s\S]*)$/u.exec(String(why ?? ''));
  if (!m) return null;
  const rest = RESTS.find((r) => REST_SIGN[r] === m[3]) as Rest;
  return { from: Number(m[1]), amount: Number(m[2]), rest, note: m[4] };
}

const encodePromise = (amount: number) => `📦… ${num(amount)}`;
function parsePromise(why: string | null | undefined): number | null {
  const m = /^📦… ([\d.]+)$/u.exec(String(why ?? ''));
  return m ? Number(m[1]) : null;
}

/** Free text from a member never passes for one of the lines above. */
export const plainWhy = (why: unknown): string => String(why ?? '').replace(/^[\s📦]+/u, '').trim();

/** The words a member wrote with a vote, without what the version carries for the code. */
export function wordsOf(why: string | null | undefined): string {
  if (parsePromise(why) !== null) return '';
  return parseVersion(why)?.note ?? String(why ?? '');
}

/** The vote a remainder's card opens with: the giver said they will bring this much more. */
export const promiseVote = (giverId: string, amount: number, zman: string) => ({
  what: true,
  users_permissions_user: giverId,
  order: 0,
  ide: Number.parseInt(giverId, 10),
  zman,
  why: encodePromise(amount)
});

// ── where it stands ──────────────────────────────────────────────────────────

export interface DeliveryRound extends Version {
  round: number;
  by: string | null;
}

export interface Delivery {
  stage: 'waiting' | 'open';
  measure: Measure;
  /** What this card waits for: all of what was agreed, or what is left of it. */
  expected: number;
  /** This card is for a remainder: part of it already arrived. */
  partial: boolean;
  /** The standing round. */
  order: number;
  /** The version on the table; null while waiting. */
  amount: number | null;
  rest: Rest;
  note: string;
  by: string | null;
  value: number;
  /** Every version put on the table so far, oldest first. */
  history: DeliveryRound[];
}

export function readDelivery(terms: ResourceTerms, maap: { vots?: RoundVot[] | null; quantityDelivered?: unknown }): Delivery {
  const measure = measureOf(terms);
  const vots = maap.vots ?? [];
  const promised = vots.map((v) => (roundOf(v) === 0 ? parsePromise(v.why) : null)).find((n) => n !== null) ?? null;
  const expected = promised !== null ? Math.min(promised, measure.full) : measure.full;
  const history = vots
    .map((v) => {
      const version = roundOf(v) > 0 ? parseVersion(v.why) : null;
      return version ? { ...version, round: roundOf(v), by: voterId(v) } : null;
    })
    .filter((r): r is DeliveryRound => r !== null)
    .sort((a, b) => a.round - b.round);
  const order = standingOrder(vots);
  const last = history.find((r) => r.round === order) ?? null;
  const q = maap.quantityDelivered;
  const open = q !== null && q !== undefined && q !== '' && last !== null;
  const amount = open ? Math.min(Number(q) || 0, expected) : null;
  return {
    stage: open ? 'open' : 'waiting',
    measure,
    expected,
    partial: promised !== null && promised < measure.full - EPS,
    order,
    amount,
    rest: last?.rest ?? 'none',
    note: last?.note ?? '',
    by: open ? (last?.by ?? null) : null,
    value: deliveredValue(terms, amount ?? expected),
    history
  };
}

export const isAll = (d: Pick<Delivery, 'expected'>, amount: number): boolean => amount >= d.expected - EPS;

/** What is still missing after this much of it arrived. */
export const missing = (d: Pick<Delivery, 'expected'>, amount: number): number =>
  isAll(d, amount) ? 0 : Number((d.expected - amount).toFixed(6));

/**
 * May this member say what arrived? The giver first. Once they spoke, everyone counters.
 * Before that a member may only propose to look for somebody else (`other`, nothing
 * arrived): a giver who went silent must not hold the need forever. When the giver is no
 * longer a signer of the rikma, any member may report in their place.
 */
export function mayPropose(
  d: Delivery,
  who: { me: string; giverId: string | null; signers: string[] },
  version: { amount: number; rest: Rest }
): boolean {
  if (!who.signers.includes(who.me)) return false;
  if (d.stage === 'open' || who.me === who.giverId) return true;
  if (!who.giverId || !who.signers.includes(who.giverId)) return true;
  return version.amount === 0 && version.rest === 'other';
}

/** The giver may step back while nothing is claimed to have arrived. */
export const mayWithdraw = (d: Delivery, me: string, giverId: string | null): boolean =>
  me === giverId && (d.stage === 'waiting' || d.amount === 0);

export type VersionRefusal = 'amount' | 'rest' | 'same' | 'note';
export const MIN_NOTE = 3;

/** Why this version cannot be put on the table (null when it can). */
export function refuseVersion(d: Delivery, v: { amount: unknown; rest: unknown; note?: unknown }): VersionRefusal | null {
  const n = typeof v.amount === 'number' ? v.amount : v.amount === '' || v.amount == null ? NaN : Number(v.amount);
  if (!Number.isFinite(n) || n < 0 || n > d.expected + EPS) return 'amount';
  if (d.measure.kind === 'whole' && n !== 0 && !isAll(d, n)) return 'amount';
  if (!isAll(d, n) && !RESTS.includes(v.rest as Rest)) return 'rest';
  if (d.stage === 'open' && Math.abs(n - (d.amount ?? 0)) < EPS && (isAll(d, n) || v.rest === d.rest)) return 'same';
  // All of it, said by the giver, explains itself. Anything else needs a word.
  if (!isAll(d, n) && String(v.note ?? '').trim().length < MIN_NOTE) return 'note';
  return null;
}

/** Everyone signed the version on the table. */
export function allSignedDelivery(vots: RoundVot[], signers: string[]): boolean {
  const yes = new Set(standingVotes(vots).filter((v) => v.what === true).map(voterId));
  return signers.length > 0 && signers.every((id) => yes.has(id));
}

/** What filing the version on the table does. */
export interface Outcome {
  /** Filed for the giver now; 0 = nothing is. */
  file: number;
  value: number;
  /** Still missing. */
  left: number;
  /** back — nothing arrived yet, the card waits again; next — a card for the rest; reopen — the need opens; done. */
  then: 'back' | 'next' | 'reopen' | 'done';
}

export function outcomeOf(terms: ResourceTerms, d: Delivery): Outcome {
  const file = d.amount ?? 0;
  const left = missing(d, file);
  const then = left === 0 ? 'done' : d.rest === 'more' ? (file > 0 ? 'next' : 'back') : d.rest === 'other' ? 'reopen' : 'done';
  return { file, value: file > 0 ? deliveredValue(terms, file) : 0, left, then };
}

/**
 * The terms of a need for what is left. Units: that many. Money: that much. Time: the end
 * stays and the start moves, so that what is left is what is asked for.
 */
export function remainderTerms(terms: ResourceTerms, left: number): { price: number; hm: number; start: string | null; end: string | null } {
  const m = measureOf(terms);
  const same = { price: Number(terms.price) || 0, hm: resourceUnits(terms), start: terms.start ?? null, end: terms.end ?? null };
  if (left >= m.full - EPS) return same;
  if (m.kind === 'units') return { ...same, hm: left };
  if (m.kind === 'value') return { ...same, price: left };
  if (m.kind === 'time') {
    if (!terms.start || !terms.end || resourcePeriods(terms) === null) return { ...same, hm: left };
    const [from, to] = [new Date(terms.start).getTime(), new Date(terms.end).getTime()];
    return { ...same, start: new Date(to - (to - from) * (left / m.full)).toISOString() };
  }
  return same;
}
