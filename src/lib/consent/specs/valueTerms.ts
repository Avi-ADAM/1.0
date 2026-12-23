// The number a yes on a resource or on a stipend stands behind — V2ב of
// docs/inprogress/PLAN_VALUE_LEDGER.md, format: SPEC_CONSENT_FORMAT §6.10.
//
// Hours have their own (./workTerms). Here the yes says directly what it moves in
// the value ledger: whose account, by how much. So an approval of one member's
// resource can never be shown as the evidence for another's.
//
// The rule is V1's: a device signs what its member's screen showed, and only when
// the server recorded the same.
//
// Pure: no browser, no fetch.

import type { ConsentSpec } from '$lib/server/actions/types';
import { canonicalize } from '$lib/crypto/canonical';
import { VALUE_BOOK } from '../ledger';
import type { LazySignJob } from './splitLazy';

export type ValueMove = {
  /** a ledger account, `value/user:5` (../ledger) */
  account: string;
  /** agorot in the rikma's currency, a decimal integer string; negative = given up */
  amount: string;
};

export type ValueTerms = {
  /** empty when the yes moves nobody's value: a gift, an opening count, "nothing arrived" */
  moves: ValueMove[];
  /** what the number is made of: units × price, or the money that passed and between whom */
  basis?: { units: number; price: number } | { paid: string; from: string; to: string };
};

/** What a resource brings, as a card shows it or as the server recorded it. */
export type ResourceFigures = { holder?: unknown; value?: unknown; units?: unknown; price?: unknown };
/** One stipend payment, the same way. `credit` and `debit` are computeStipendEquity's. */
export type StipendFigures = { funder?: unknown; recipient?: unknown; paid?: unknown; credit?: unknown; debit?: unknown };

const num = (x: unknown): number | null => {
  if (x === null || x === undefined || x === '') return null;
  const n = Number(x);
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const agorot = (x: unknown): number | null => {
  const n = num(x);
  const a = n === null ? NaN : Math.round(n * 100);
  return Number.isSafeInteger(a) ? a : null;
};
const person = (x: unknown): string | null => {
  const id = x === null || x === undefined ? '' : String(x);
  return /^[A-Za-z0-9_-]{1,64}$/.test(id) ? `user:${id}` : null;
};
const move = (who: string, amount: number): ValueMove[] =>
  amount === 0 ? [] : [{ account: `${VALUE_BOOK}${who}`, amount: String(amount) }];

/** null when a number or a person is missing: a partial claim is not a claim. */
export function resourceTerms(f: ResourceFigures | null | undefined): ValueTerms | null {
  const who = person(f?.holder);
  const value = agorot(f?.value);
  if (who === null || value === null) return null;
  const units = num(f?.units);
  const price = num(f?.price);
  return { moves: move(who, value), ...(units !== null && price !== null ? { basis: { units, price } } : {}) };
}

export function stipendTerms(f: StipendFigures | null | undefined): ValueTerms | null {
  const [from, to] = [person(f?.funder), person(f?.recipient)];
  const [paid, credit, debit] = [agorot(f?.paid), agorot(f?.credit), agorot(f?.debit)];
  if (from === null || to === null || from === to || paid === null || credit === null || debit === null) return null;
  return { moves: [...move(from, credit), ...move(to, -debit)], basis: { paid: String(paid), from, to } };
}

const ACCOUNT_RE = /^value\/user:[A-Za-z0-9_-]{1,64}$/;
const PERSON_RE = /^user:[A-Za-z0-9_-]{1,64}$/;
const MOVE_RE = /^-?[1-9]\d{0,15}$/;

/** Terms as a reader of the chain takes them: whole, or null. */
export function parseValueTerms(x: unknown): ValueTerms | null {
  const t = x as Partial<ValueTerms> | null | undefined;
  if (!t || typeof t !== 'object' || !Array.isArray(t.moves)) return null;
  const seen = new Set<string>();
  for (const m of t.moves as Array<Partial<ValueMove> | null>) {
    if (typeof m?.account !== 'string' || !ACCOUNT_RE.test(m.account) || seen.has(m.account)) return null;
    if (typeof m.amount !== 'string' || !MOVE_RE.test(m.amount)) return null;
    seen.add(m.account);
  }
  const b = t.basis as { from?: unknown; to?: unknown } | undefined;
  if (b && 'from' in b && !(PERSON_RE.test(String(b.from)) && PERSON_RE.test(String(b.to)))) return null;
  return t as ValueTerms;
}

/** The terms to sign: what was shown, when the server recorded the same. */
export function agreedValue(shown: ValueTerms | null, recorded: ValueTerms | null): ValueTerms | undefined {
  if (!shown || !recorded) return undefined;
  return canonicalize(shown) === canonicalize(recorded) ? shown : undefined;
}

// ── the two events ──────────────────────────────────────────────────────────
// Neither has a reducer, on purpose: they are evidence that ../ledgerAudit reads
// from the log, so no state and no root moves, for a reader of any age.

export type ValueSubject = 'maap' | 'stipend-payment';

/** A yes (or an objection) on a resource application or a stipend payment. */
export const valueVoteConsentSpec: ConsentSpec = {
  action: 'value.vote',
  subjectType: (params) => String(params.subjectType),
  subjectIdParam: 'subjectId',
  requireConsensus: false, // a vote is evidence, not a ratification
  restimeFrom: 'project',
  predicateFromParams: (params) => ({
    what: params.what === true,
    // Deletable free text (HANDOFF T4 deletion policy) — payload.redact target.
    why: params.why != null && params.why !== '' ? String(params.why) : undefined,
    order: typeof params.order === 'number' ? params.order : 0,
    terms: params.what === true ? (params.terms as ValueTerms | undefined) : undefined
  })
};

/**
 * The clock ran out on the standing round — silence is consent. Not
 * `consensus.timeout`: its reducer finds sale claims by the bare subject id, and a
 * resource application may carry the number of a decision.
 */
export const valueTimeoutConsentSpec: ConsentSpec = {
  action: 'value.timeout',
  subjectType: (params) => String(params.subjectType),
  subjectIdParam: 'subjectId',
  requireConsensus: false,
  restimeFrom: 'project',
  predicateFromParams: (params) => ({
    order: typeof params.closingRound === 'number' ? params.closingRound : 0,
    expectedEnd: params.expectedEnd,
    attestedNow: params.attestedNow
  })
};

/** One row of /api/consent/value/[projectId]?matured=1 ($lib/server/consent/valueMatured). */
export type SilentValueRow = { subjectType: ValueSubject; subjectId: string; order: number; expectedEnd: number };

/**
 * What a member's device signs for the resources and stipends the clock closed: only
 * where the chain holds a yes on the round that closed. With none there is no number
 * for the silence to agree to.
 */
export function planSilentValueSigns(
  rows: SilentValueRow[],
  events: Iterable<{ action: string; subject: { type: string; id: string }; predicate?: unknown }>,
  projectId: string,
  now: number
): LazySignJob[] {
  const voted = new Set<string>();
  const done = new Set<string>();
  for (const e of events) {
    if (e.action !== 'value.vote' && e.action !== 'value.timeout') continue;
    const p = (e.predicate ?? {}) as { order?: unknown; what?: unknown; terms?: unknown };
    const key = `${e.subject.type}:${e.subject.id}|${Number(p.order ?? 0)}`;
    if (e.action === 'value.timeout') done.add(key);
    else if (p.what === true && p.terms) voted.add(key);
  }
  return rows
    .filter((r) => {
      const key = `${r?.subjectType}:${r?.subjectId}|${r?.order}`;
      return voted.has(key) && !done.has(key) && r.expectedEnd <= now;
    })
    .map((r) => ({
      spec: valueTimeoutConsentSpec,
      params: {
        projectId,
        subjectType: r.subjectType,
        subjectId: r.subjectId,
        closingRound: r.order,
        expectedEnd: r.expectedEnd,
        attestedNow: now
      }
    }));
}
