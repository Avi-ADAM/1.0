/**
 * Strapi side of the per-rikma balance (see $lib/consent/rikmaBalances): reads
 * a rikma's splits over v4 REST with the service token — the same access the
 * genesis export already uses — and turns them into SplitRows.
 *
 * Read-only and advisory, like the export it feeds: the comparison panel and
 * a genesis proposer read it; the signatures are what the Space rests on.
 */

import { splitPhaseAmounts, type SplitRow } from '$lib/consent/rikmaBalances';
import { SPLIT_PHASES, settleEntries } from '$lib/consent/splitSettle';
import type { SettledPhaseRow } from '$lib/consent/specs/settleLazy';

const PAGE_SIZE = 100;
/** A rikma with more splits than this is a different conversation. */
const MAX_PAGES = 50;

type RestRelation<T> = { data?: T | null };
type RestRow<A> = { id: string | number; attributes?: A };

/** A split with what the settlement signer needs to place it in time. */
export type DatedSplitRow = SplitRow & { id: string; createdAt: number | null; updatedAt: number | null };

type TosplitAttrs = {
  createdAt?: string | null;
  updatedAt?: string | null;
  finished?: boolean | null;
  hervachti?: Array<{
    amount?: number | null;
    noten?: boolean | null;
    mekabel?: boolean | null;
    users_permissions_user?: RestRelation<RestRow<unknown>>;
  } | null> | null;
  halukas?: RestRelation<
    Array<
      RestRow<{
        confirmed?: boolean | null;
        updatedAt?: string | null;
        isSiteShare?: boolean | null;
        recive_project?: RestRelation<RestRow<unknown>>;
      }>
    >
  >;
};

const ms = (x: unknown): number | null => {
  const t = typeof x === 'string' ? Date.parse(x) : NaN;
  return Number.isFinite(t) ? t : null;
};

/** A partner rikma's share (PLAN_RIKMA_AS_PARTNER §1.3): it waits for that rikma, and the members' own transfers close without it. */
const toPartnerRikma = (h: { attributes?: { isSiteShare?: boolean | null; recive_project?: RestRelation<RestRow<unknown>> } }) =>
  h.attributes?.isSiteShare !== true && h.attributes?.recive_project?.data?.id != null;

/** The latest write to the split or to any of its transfers. */
const lastWrite = (a: TosplitAttrs): number | null => {
  const times = [a.updatedAt, ...(a.halukas?.data ?? []).map((h) => h.attributes?.updatedAt)].map(ms);
  return times.reduce<number | null>((max, t) => (t !== null && (max === null || t > max) ? t : max), null);
};

/** One page of `/api/tosplits` → SplitRows. Pure. */
export function splitRowsFromRest(body: unknown): DatedSplitRow[] {
  const rows = (body as { data?: Array<RestRow<TosplitAttrs>> })?.data ?? [];
  return rows.map((row) => {
    const a = row.attributes ?? {};
    return {
      id: String(row.id),
      createdAt: ms(a.createdAt),
      updatedAt: lastWrite(a),
      finished: a.finished ?? null,
      entries: (a.hervachti ?? [])
        .filter((e): e is NonNullable<typeof e> => e != null)
        .map((e) => ({
          member: e.users_permissions_user?.data?.id != null ? String(e.users_permissions_user.data.id) : '',
          amount: e.amount ?? null,
          noten: e.noten ?? null,
          mekabel: e.mekabel ?? null
        })),
      halukasConfirmed: (a.halukas?.data ?? []).filter((h) => !toPartnerRikma(h)).map((h) => h.attributes?.confirmed === true)
    };
  });
}

export function tosplitsQuery(projectId: string, page: number): string {
  return (
    `filters[project][id][$eq]=${encodeURIComponent(projectId)}` +
    '&fields[0]=finished&fields[1]=createdAt&fields[2]=updatedAt' +
    '&populate[hervachti][fields][0]=amount' +
    '&populate[hervachti][fields][1]=noten' +
    '&populate[hervachti][fields][2]=mekabel' +
    // a relation needs one real field to populate; only its id is read
    '&populate[hervachti][populate][users_permissions_user][fields][0]=username' +
    '&populate[halukas][fields][0]=confirmed&populate[halukas][fields][1]=updatedAt&populate[halukas][fields][2]=isSiteShare' +
    '&populate[halukas][populate][recive_project][fields][0]=projectName' +
    `&pagination[page]=${page}&pagination[pageSize]=${PAGE_SIZE}`
  );
}

/** Every split of the rikma, page by page. Throws on a Strapi error. */
export async function fetchRikmaSplitRows(
  projectId: string,
  get: (pathAndQuery: string) => Promise<unknown>
): Promise<DatedSplitRow[]> {
  const out: DatedSplitRow[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const body = await get(`/api/tosplits?${tosplitsQuery(projectId, page)}`);
    out.push(...splitRowsFromRest(body));
    const pageCount = (body as { meta?: { pagination?: { pageCount?: number } } })?.meta?.pagination?.pageCount ?? 1;
    if (page >= pageCount) break;
  }
  return out;
}

/** Every phase that moved money, as the row the lazy signer plans from. Pure. */
export function settledPhases(splits: Iterable<DatedSplitRow>): SettledPhaseRow[] {
  const out: SettledPhaseRow[] = [];
  for (const split of splits) {
    const amounts = splitPhaseAmounts(split);
    for (const phase of SPLIT_PHASES) {
      const entries = settleEntries(amounts[phase] ?? new Map());
      if (entries.length === 0) continue;
      out.push({ tosplitId: split.id, phase, entries, createdAt: split.createdAt, updatedAt: split.updatedAt });
    }
  }
  return out;
}
