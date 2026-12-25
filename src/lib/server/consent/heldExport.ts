/**
 * The rikma's money as its rows stand on the server, for the device that keeps the held
 * book ($lib/consent/heldSources, V3 of PLAN_VALUE_LEDGER). It reads the sales that no
 * split has divided yet, and every split with its lines, its transfers and its sales.
 *
 * All or nothing, like the value rows it is served beside ($lib/server/consent/valueExport).
 */

import type { HeldRows } from '$lib/consent/heldSources';
import { saleOf, splitOf } from '$lib/consent/ledgerRows';
import { allRows, type Get } from './valueExport';

const SALE_FIELDS = ['in', 'holderStatus', 'confirmedBy'];

export async function fetchHeldRows(projectId: string, get: Get): Promise<HeldRows> {
  const ofRikma = `filters[project][id][$eq]=${encodeURIComponent(projectId)}`;
  const [sales, splits] = await Promise.all([
    allRows(get, 'sales', [
      ofRikma,
      'filters[$or][0][splited][$eq]=false',
      'filters[$or][1][splited][$null]=true',
      ...SALE_FIELDS.map((f, i) => `fields[${i}]=${f}`),
      // a relation needs one real field to populate; only its id is read
      'populate[users_permissions_user][fields][0]=username'
    ]),
    allRows(get, 'tosplits', [
      ofRikma,
      'locale=all', // localized, and the site reads a split whatever its locale
      'fields[0]=finished',
      ...['amount', 'noten', 'mekabel'].map((f, i) => `populate[hervachti][fields][${i}]=${f}`),
      'populate[hervachti][populate][users_permissions_user][fields][0]=username',
      ...['amount', 'confirmed', 'isSiteShare'].map((f, i) => `populate[halukas][fields][${i}]=${f}`),
      'populate[halukas][populate][usersend][fields][0]=username',
      'populate[halukas][populate][userrecive][fields][0]=username',
      'populate[halukas][populate][recive_project][fields][0]=projectName',
      ...SALE_FIELDS.map((f, i) => `populate[sales][fields][${i}]=${f}`),
      'populate[sales][populate][users_permissions_user][fields][0]=username'
    ])
  ]);
  return { sales: sales.map(saleOf), splits: splits.map(splitOf) };
}
