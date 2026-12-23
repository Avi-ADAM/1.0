/**
 * Where a rikma's value stands on the server, row by row, for the device that
 * keeps the value ledger ($lib/consent/ledger, V2 of PLAN_VALUE_LEDGER).
 *
 * The same three tables and the same owners as `memberShares`, the arithmetic of
 * every split: finished missions, received resources, confirmed stipend payments.
 * One line per row and not one per approval, because a row is the only thing the
 * site keeps whole: hours filed in a rikma of one, credited by an archive or cut
 * by a deal's ceiling have no approval that still says how many they were. The
 * approvals behind a row travel with it (`because`), as the evidence.
 *
 * All or nothing: a device corrects the chain towards this list, so a page that
 * failed or was cut must fail the whole read, never look like value that is gone.
 */

import { NOBODY, VALUE_BOOK, type LedgerEntry } from '$lib/consent/ledger';
import { pickRateRow, resolveRate } from '$lib/timers/rate';
import { roundHours, workValue } from '$lib/timers/precision';

export type ValueSource = Pick<LedgerEntry, 'account' | 'source' | 'basis' | 'because'> & { amount: string };

type Row = { id: string | number; attributes?: Record<string, any> };
type Get = (pathAndQuery: string) => Promise<unknown>;

const PAGE_SIZE = 100;
const MAX_PAGES = 100;

const relId = (rel: any): string | null => (rel?.data?.id != null ? String(rel.data.id) : null);
const relIds = (rel: any): string[] => (Array.isArray(rel?.data) ? rel.data.map((r: Row) => String(r.id)) : []);
const agorot = (x: unknown): bigint => {
  const n = Math.round((Number(x) || 0) * 100);
  return Number.isSafeInteger(n) ? BigInt(n) : 0n;
};
const num = (x: unknown): number | null => {
  const n = x == null || x === '' ? NaN : Number(x);
  return Number.isFinite(n) ? n : null;
};

/** Every row of a table that belongs to the rikma. Throws rather than return a part. */
async function allRows(get: Get, table: string, query: string[]): Promise<Row[]> {
  const out: Row[] = [];
  for (let page = 1; ; page++) {
    if (page > MAX_PAGES) throw new Error(`value export: ${table} has more than ${MAX_PAGES} pages`);
    const q = [...query, 'sort[0]=id:asc', `pagination[page]=${page}`, `pagination[pageSize]=${PAGE_SIZE}`];
    const body = (await get(`/api/${table}?${q.join('&')}`)) as {
      data?: Row[];
      meta?: { pagination?: { pageCount?: number } };
    };
    const pageCount = body?.meta?.pagination?.pageCount;
    if (!Array.isArray(body?.data) || typeof pageCount !== 'number') throw new Error(`value export: ${table} unreadable`);
    out.push(...body.data);
    if (page >= pageCount) return out;
  }
}

export type ValueRows = { missions: Row[]; resources: Row[]; stipends: Row[]; approvals: Row[] };

export async function fetchValueRows(projectId: string, get: Get): Promise<ValueRows> {
  const ofRikma = `filters[project][id][$eq]=${encodeURIComponent(projectId)}`;
  // a relation needs one real field to populate; only its id is read
  const owner = 'populate[users_permissions_user][fields][0]=username';
  const [missions, resources, stipends, approvals] = await Promise.all([
    allRows(get, 'finnished-missions', [
      ofRikma,
      'locale=all', // the table is localized, and the site sums every row whatever its locale
      'fields[0]=total', 'fields[1]=noofhours', 'fields[2]=perhour',
      owner,
      'populate[mesimabetahalich][fields][0]=perhour',
      'populate[finiapruvals][fields][0]=archived'
    ]),
    allRows(get, 'rikmashes', [
      ofRikma,
      'fields[0]=total',
      owner,
      'populate[owner_project][fields][0]=projectName',
      'populate[maaps][fields][0]=archived'
    ]),
    allRows(get, 'stipend-payments', [
      ofRikma,
      'filters[status][$eq]=confirmed',
      'fields[0]=equityCredit', 'fields[1]=equityDebit',
      'populate[funder][fields][0]=username',
      'populate[recipient][fields][0]=username'
    ]),
    allRows(get, 'finiapruvals', [
      `filters[mesimabetahalich][project][id][$eq]=${encodeURIComponent(projectId)}`,
      'filters[archived][$eq]=true',
      'fields[0]=perhour',
      'populate[mesimabetahalich][fields][0]=perhour',
      'populate[timer][fields][0]=rate'
    ])
  ]);
  return { missions, resources, stipends, approvals };
}

/**
 * Which closed approvals each finished-mission row rests on. A finish row names its
 * own; an hours approval grew the row of its mission at its rate, by the rule that
 * filed it (`pickRateRow`).
 */
function approvalsByRow(missions: Row[], approvals: Row[]): Map<string, string[]> {
  const byRow = new Map<string, string[]>();
  const add = (rowId: string, approvalId: string) => byRow.set(rowId, [...(byRow.get(rowId) ?? []), approvalId]);
  const named = new Set<string>();
  const open = new Map<string, Array<{ id: string; noofhours: number; perhour: number | null }>>();
  for (const row of missions) {
    const a = row.attributes ?? {};
    const own = relIds(a.finiapruvals);
    for (const id of own) {
      named.add(id);
      add(String(row.id), id);
    }
    const stage = relId(a.mesimabetahalich);
    if (own.length || !stage) continue;
    open.set(stage, [
      ...(open.get(stage) ?? []),
      { id: String(row.id), noofhours: num(a.noofhours) ?? 0, perhour: num(a.perhour) }
    ]);
  }
  for (const row of approvals) {
    const a = row.attributes ?? {};
    const id = String(row.id);
    const stage = relId(a.mesimabetahalich);
    if (named.has(id) || !stage) continue;
    const rate = resolveRate(
      a.perhour,
      a.timer?.data?.attributes?.rate,
      a.mesimabetahalich?.data?.attributes?.perhour
    );
    const target = pickRateRow(open.get(stage), rate);
    if (target) add(target.id, id);
  }
  return byRow;
}

/** The rows as ledger positions. Pure; a row worth nothing is left out. */
export function valueSources(rows: ValueRows): ValueSource[] {
  const out: ValueSource[] = [];
  const put = (holder: string, source: string, amount: bigint, more: Partial<ValueSource> = {}) => {
    if (amount !== 0n) out.push({ account: `${VALUE_BOOK}${holder}`, source, amount: String(amount), ...more });
  };
  const person = (rel: any) => {
    const id = relId(rel);
    return id === null ? NOBODY : `user:${id}`;
  };
  const evidence = (kind: string, ids: string[]): Partial<ValueSource> =>
    ids.length ? { because: ids.map((id) => `${kind}:${id}`) } : {};

  const approved = approvalsByRow(rows.missions, rows.approvals);
  for (const row of rows.missions) {
    const a = row.attributes ?? {};
    const amount = agorot(a.total);
    const hours = num(a.noofhours);
    const rate = num(a.perhour) ?? num(a.mesimabetahalich?.data?.attributes?.perhour);
    // Said only when it is true of this row: an old one may carry a total typed by hand.
    const priced = hours !== null && rate !== null && agorot(workValue(hours, rate)) === amount;
    put(person(a.users_permissions_user), `finnished-mission:${row.id}`, amount, {
      ...(priced ? { basis: { minutes: Math.round(roundHours(hours) * 60), perhour: rate } } : {}),
      ...evidence('finiapruval', approved.get(String(row.id)) ?? [])
    });
  }

  for (const row of rows.resources) {
    const a = row.attributes ?? {};
    // A partner rikma's stake is its own, never also of the member recorded on it.
    const partner = relId(a.owner_project);
    put(
      partner === null ? person(a.users_permissions_user) : `rikma:${partner}`,
      `rikmash:${row.id}`,
      agorot(a.total),
      evidence('maap', relIds(a.maaps))
    );
  }

  for (const row of rows.stipends) {
    const a = row.attributes ?? {};
    const source = `stipend-payment:${row.id}`;
    const [funder, recipient] = [person(a.funder), person(a.recipient)];
    const [credit, debit] = [agorot(a.equityCredit), agorot(a.equityDebit)];
    // The row is its own approval: the two sides say yes on the payment itself.
    const because = evidence('stipend-payment', [String(row.id)]);
    if (funder === recipient) put(funder, source, credit - debit, because);
    else {
      put(funder, source, credit, because);
      put(recipient, source, -debit, because);
    }
  }
  return out;
}
