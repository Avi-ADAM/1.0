/**
 * The weekly precision report of the opportunity fit (PLAN_DISCOVERY_NETWORK
 * §5.3): of the items members rated in the last week, how many they said fit
 * — per score band, and per signal (a matched skill, brief words only, the
 * payment shape). It changes nothing. The weights in
 * src/lib/opportunities/fit.ts are edited by hand, in a PR, when a band or a
 * signal lies; nothing learns on its own, so nothing can be poisoned.
 *
 * Counts only: no member, no item text leaves the server in the report.
 */
import { fitPrecision, type PrecisionBand } from '../../opportunities/fit';
import type { Exec } from './ingest';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const PAGE = 100;
const MAX_PAGES = 20;

export interface Rated {
  fitScore: number | null;
  feedback: string | null;
  reasons: { skills?: unknown[]; words?: unknown[]; compensation?: unknown } | null;
}

export interface SignalPrecision {
  rated: number;
  relevant: number;
  precision: number | null;
}

export interface PrecisionReport {
  since: string;
  rated: number;
  /** The plan's bar: under 40% "doesn't fit" overall. */
  notRelevantShare: number | null;
  bands: PrecisionBand[];
  signals: Record<'skill' | 'wordsOnly' | 'nothing' | 'compensationMatch' | 'compensationMismatch', SignalPrecision>;
  truncated: boolean;
}

function tally(rows: Rated[]): SignalPrecision {
  const relevant = rows.filter((r) => r.feedback === 'relevant').length;
  return { rated: rows.length, relevant, precision: rows.length ? Math.round((relevant / rows.length) * 100) / 100 : null };
}

export function buildPrecisionReport(rows: Rated[], since: string, truncated = false): PrecisionReport {
  const rated = rows.filter((r) => r.feedback === 'relevant' || r.feedback === 'notRelevant');
  const has = (r: Rated, k: 'skills' | 'words') => Array.isArray(r.reasons?.[k]) && (r.reasons![k] as unknown[]).length > 0;
  const notRel = rated.filter((r) => r.feedback === 'notRelevant').length;
  return {
    since,
    rated: rated.length,
    notRelevantShare: rated.length ? Math.round((notRel / rated.length) * 100) / 100 : null,
    bands: fitPrecision(rated),
    signals: {
      skill: tally(rated.filter((r) => has(r, 'skills'))),
      wordsOnly: tally(rated.filter((r) => !has(r, 'skills') && has(r, 'words'))),
      nothing: tally(rated.filter((r) => !has(r, 'skills') && !has(r, 'words'))),
      compensationMatch: tally(rated.filter((r) => r.reasons?.compensation === 'match')),
      compensationMismatch: tally(rated.filter((r) => r.reasons?.compensation === 'mismatch'))
    },
    truncated
  };
}

export async function runPrecisionReport(exec: Exec, now: number = Date.now()): Promise<PrecisionReport> {
  const since = new Date(now - WEEK_MS).toISOString();
  const rows: Rated[] = [];
  let truncated = false;
  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await exec('opportunityRatedSince', { since, start: page * PAGE });
    const data: any[] = res?.data?.opportunities?.data ?? [];
    for (const d of data) {
      const a = d?.attributes ?? {};
      rows.push({
        fitScore: typeof a.fitScore === 'number' ? a.fitScore : null,
        feedback: typeof a.feedback === 'string' ? a.feedback : null,
        reasons: a.fitReasons && typeof a.fitReasons === 'object' ? a.fitReasons : null
      });
    }
    const total = Number(res?.data?.opportunities?.meta?.pagination?.total ?? 0);
    if (data.length < PAGE || rows.length >= total) break;
    if (page === MAX_PAGES - 1) truncated = true;
  }
  return buildPrecisionReport(rows, since, truncated);
}
