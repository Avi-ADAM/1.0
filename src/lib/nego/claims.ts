/**
 * The versions of the two things a `Decision` negotiates — pure. Both keep each
 * version whole, under its own round, so unlike `./versions` nothing is rebuilt:
 *
 * - a sale report whose money someone else holds (`saleClaim`): what was reported,
 *   then one `negom` row for each counter;
 * - a change to the rikma itself (its name, description, license…): the versions
 *   already replaced (`negodes`), then the one on the table.
 */

import { inRound, voterOf, type RoundVote } from '$lib/decision/rounds';
import type { RoundRecord } from '$lib/decision/terms';
import { numbered, type NegoVersion, type TermField, type Terms } from './versions';

const num = (v: unknown): number => Number(v) || 0;
const idOf = (v: unknown): string | null => (v == null || v === '' ? null : String(v));

/** Everyone who said yes in this round, the first one first. */
function yesIn(votes: RoundVote[] | null | undefined, mine: (v: RoundVote) => boolean): RoundVote[] {
  return (votes ?? [])
    .filter((v) => v?.what === true && mine(v) && voterOf(v))
    .sort((a, b) => String(a.zman ?? '').localeCompare(String(b.zman ?? '')));
}
const signers = (by: string | null, yes: RoundVote[]): string[] => [...new Set([...(by ? [by] : []), ...yes.map(voterOf)])];

// ── A sale someone else holds the money of ─────────────────────────────────

export const SALE_FIELDS: TermField[] = [
  { key: 'units', label: 'lev.hachlata.qty', kind: 'count' },
  { key: 'price', label: 'lev.hachlata.unitPrice', kind: 'money' },
  { key: 'total', label: 'lev.hachlata.total', kind: 'money', of: (t) => num(t.units) * num(t.price) },
  { key: 'start', label: 'common.startDate', kind: 'date' },
  { key: 'end', label: 'common.finishDate', kind: 'date' },
  { key: 'notes', label: 'common.notes', kind: 'long' }
];

export type SaleClaim = {
  reporterId?: unknown;
  reporterName?: string;
  holderId?: unknown;
  holderName?: string;
  vots?: RoundVote[] | null;
  /** What was reported. */
  current?: { unit?: unknown; in?: unknown; startDate?: unknown; finishDate?: unknown; note?: unknown } | null;
  negom?: any[] | null;
};

export function saleVersions(claim: SaleClaim | null | undefined): NegoVersion[] {
  if (!claim) return [];
  const { current: cur, negom } = claim;
  const units = num(cur?.unit) || 1;
  const terms: Terms[] = [
    { units, price: num(cur?.in) / units, start: cur?.startDate, end: cur?.finishDate, notes: cur?.note }
  ];
  for (const n of negom ?? []) {
    const before = terms[terms.length - 1];
    terms.push({
      units: n?.hm ?? before.units,
      price: n?.price ?? before.price,
      // A counter sends every term, so an empty one was cleared.
      start: n?.sqadualed,
      end: n?.sqadualedf,
      notes: n?.notes
    });
  }
  const parties = [
    { id: idOf(claim.reporterId), name: claim.reporterName },
    { id: idOf(claim.holderId), name: claim.holderName }
  ];
  return numbered(
    SALE_FIELDS,
    terms.map((t, i) => {
      const yes = yesIn(claim.vots, (v) => num(v.order) === i + 1);
      // The report is the reporter's; after it the sides take turns.
      const known = i ? parties.find((p) => p.id && p.id === voterOf(yes[0] ?? {})) : null;
      const who = known ?? parties[i % 2];
      return {
        by: who.id,
        byUser: who.name ? { username: who.name } : undefined,
        side: null,
        at: idOf(yes[0]?.zman),
        terms: t,
        signed: signers(who.id, yes)
      };
    })
  );
}

// ── A change to the rikma itself ───────────────────────────────────────────

export type DecisionRounds = {
  shape: string;
  standingOrder: number;
  terms: any;
  keep: any;
  history: RoundRecord[];
  valueNames: Record<string, string>;
};

export type DecisionWords = {
  /** A version in words, for what is chosen and not written. `keep` is what the rikma has today. */
  say: (terms: any, keep: any) => string;
  /** One step of a change to the rikma's tools. */
  step: (change: any) => string;
};

/** A decision is about one thing, so its one field needs no name beside it. */
export function decisionFields(rounds: DecisionRounds | null | undefined, { say, step }: DecisionWords): TermField[] {
  const one = (f: Omit<TermField, 'key' | 'label'>): TermField[] => [{ key: 'it', label: '', ...f }];
  const text = (t: Terms) => t.text;
  switch (rounds?.shape) {
    case 'text':
      return one({ kind: 'text', of: text });
    case 'url':
    case 'slug':
      return one({ kind: 'link', of: text });
    case 'longText':
    case 'plainLong':
      return one({ kind: 'long', of: text });
    case 'ids':
      return one({
        kind: 'names',
        nameField: 'valueName',
        of: (t) => (t.ids ?? []).map((id: any) => ({ id, attributes: { valueName: rounds.valueNames?.[String(id)] ?? `#${id}` } }))
      });
    case 'plugins':
      return one({ kind: 'acts', of: (t) => (t.changes ?? []).map((c: any) => ({ id: c.key, attributes: { shem: step(c) } })) });
    default:
      return one({ kind: 'said', of: (t) => say(t, rounds?.keep) });
  }
}

export function decisionVersions(
  fields: TermField[],
  rounds: DecisionRounds | null | undefined,
  votes?: RoundVote[] | null
): NegoVersion[] {
  if (!rounds) return [];
  const standing = yesIn(votes, (v) => inRound(v, rounds.standingOrder))[0];
  const all: RoundRecord[] = [
    ...(rounds.history ?? []),
    {
      order: rounds.standingOrder,
      by: standing ? voterOf(standing) : null,
      at: standing?.zman ?? null,
      terms: rounds.terms ?? {},
      why: standing?.why
    }
  ];
  return numbered(
    fields,
    all.map((r) => {
      const yes = yesIn(votes, (v) => inRound(v, r.order));
      const by = idOf(r.by);
      return {
        by,
        side: null,
        at: r.at,
        terms: r.terms as Terms,
        signed: signers(by, yes),
        // Why it was countered is on its author's yes.
        why: r.why || yes.find((v) => voterOf(v) === by)?.why || null
      };
    })
  );
}
