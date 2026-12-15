import { TERM_FIELDS, type TermDiff, type TermField, type Terms } from './types';

const NUMERIC: ReadonlySet<TermField> = new Set(['noofhours', 'perhour', 'howMany']);
const DATES: ReadonlySet<TermField> = new Set(['sqadualed', 'dates']);

/** One spelling per value, so `"8"` and `8`, or two ISO forms of a moment, are not a change. */
function normal(field: TermField, raw: unknown): string | number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (NUMERIC.has(field)) {
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }
  const text = String(raw).trim();
  if (!text) return null;
  if (DATES.has(field)) {
    const ms = Date.parse(text);
    return Number.isNaN(ms) ? null : new Date(ms).toISOString();
  }
  return text;
}

/**
 * What this version changed against the one before it — "10h instead of 8".
 *
 * A term the new version leaves empty was not touched: a counter stores only
 * what it proposes. `unknownPrevious: 'skip'` also leaves out a term the
 * previous version does not hold, for stores where that means "not recorded"
 * rather than "there was none".
 */
export function diffRound(
  prev: Terms | null | undefined,
  next: Terms | null | undefined,
  { unknownPrevious = 'show' }: { unknownPrevious?: 'show' | 'skip' } = {}
): TermDiff[] {
  const out: TermDiff[] = [];
  for (const field of TERM_FIELDS) {
    const to = normal(field, next?.[field]);
    if (to === null) continue;
    const from = normal(field, prev?.[field]);
    if (from === to || (from === null && unknownPrevious === 'skip')) continue;
    out.push({ field, from, to });
  }
  return out;
}

/** The whole version after this round: what it proposes over what stood before. */
export function applyRound(prev: Terms | null | undefined, next: Terms | null | undefined): Terms {
  const out: Terms = { ...(prev ?? {}) };
  for (const field of TERM_FIELDS) {
    if (normal(field, next?.[field]) !== null) out[field] = next?.[field];
  }
  return out;
}
