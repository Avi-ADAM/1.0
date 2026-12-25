/**
 * Where a rikma's value stands on the server, row by row, for the device that
 * keeps the value ledger ($lib/consent/ledger, V2 of PLAN_VALUE_LEDGER).
 *
 * The same three tables and the same owners as `memberShares`, the arithmetic of
 * every split: finished missions, received resources, confirmed stipend payments.
 * One line per row and not one per approval, because a row is the only thing the
 * site keeps whole: hours filed in a rikma of one, credited by an archive or cut
 * by a deal's ceiling have no approval that still says how many they were. The
 * approvals behind a row travel with it (`because`), as the evidence. How a row is
 * read is $lib/consent/ledgerRows, which a member's own copy goes through too.
 *
 * All or nothing: a device corrects the chain towards this list, so a page that
 * failed or was cut must fail the whole read, never look like value that is gone.
 */

import type { Row, ValueRows } from '$lib/consent/ledgerRows';

export type Get = (pathAndQuery: string) => Promise<unknown>;

const PAGE_SIZE = 100;
const MAX_PAGES = 100;

/** Every row of a table that belongs to the rikma. Throws rather than return a part. */
export async function allRows(get: Get, table: string, query: string[]): Promise<Row[]> {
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
