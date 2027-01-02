import { redirect } from '@sveltejs/kit';
import { sendViaProxy } from '$lib/server/sendViaProxy.js';
import { buildIncomeSeries } from '$lib/income/buildIncomeSeries.js';
import { toPayout } from '$lib/income/payout.js';
import { readResourceValue, readWork } from '$lib/me/activity.js';
import { bookingsFromLegacy, resourcesFromSps, withOwnResources } from '$lib/resources/bookingsFromLegacy.js';
import { ledgerNodes, withLedger } from '$lib/resources/ledgerView.js';
import { bookingsEnabled } from '$lib/server/resources/bookingStore.js';
import { loadMyShifts } from '$lib/server/shifts/mine.js';
import { shiftsMode } from '$lib/server/shifts/mode.js';
import { rtKey } from '$lib/realtime/scopes.js';

/**
 * /me/calendar — "my month": the member's hours, resources and what they are
 * worth, on one calendar (docs/inprogress/PLAN_MY_MONTH.md), and the shifts ahead.
 *
 * The rows leave here as instants. Which day or month one belongs to depends on
 * the member's timezone, which only the browser knows, so the page works that
 * out ($lib/me/activity.ts).
 *
 * Each read stands alone: one that fails is named in `failed`, and the page says
 * so where its figures would have been. It never shows a zero nobody counted.
 */
export async function load({ locals, fetch, depends }) {
  depends(rtKey('user:*'));
  depends(rtKey('timer:*'));
  depends(rtKey('resource:*'));
  depends(rtKey('shift:*'));
  depends('app:meProfile');

  const uid = locals.uid;
  if (!locals.tok || !uid) throw redirect(303, '/login?from=/me/calendar');

  /** @type {string[]} */
  const failed = [];
  /**
   * @param {'work' | 'resources' | 'mine' | 'received' | 'ledger'} part
   * @param {string} queId
   * @param {Record<string, string>} vars
   */
  const read = async (part, queId, vars) => {
    try {
      const data = await sendViaProxy(fetch, queId, vars);
      const attributes = data?.usersPermissionsUser?.data?.attributes;
      if (!attributes) throw new Error(`${queId} did not answer`);
      return attributes;
    } catch (e) {
      console.warn(`[me/calendar] ${part} did not load:`, e);
      failed.push(part);
      return null;
    }
  };

  const id = String(uid);
  const ledgerOn = bookingsEnabled();
  const mode = shiftsMode();
  const [timers, occupancy, mine, income, ledger, shifts] = await Promise.all([
    read('work', '37getUserTimers', { id }),
    read('resources', '309myResourceOccupancy', { uid: id }),
    read('mine', '308myResourcesViaUser', { uid: id }),
    read('received', '307myIncomeHistory', { uid: id }),
    ledgerOn ? read('ledger', '501myResourceBookings', { uid: id }) : null,
    mode === 'on'
      ? loadMyShifts(id, locals.tok, fetch).catch((e) => {
          console.warn('[me/calendar] shifts did not load:', e);
          failed.push('shifts');
          return [];
        })
      : []
  ]);

  const resources = resourcesFromSps({ usersPermissionsUser: { data: { attributes: mine } } });
  return {
    failed,
    work: readWork(timers),
    entries: readResourceValue(occupancy),
    bookings: withLedger(withOwnResources(bookingsFromLegacy(occupancy ?? {}), resources), ledgerNodes(ledger), occupancy),
    /** Dates can be blocked only where they would be written down. */
    canBlock: ledgerOn,
    uid: id,
    resources,
    shifts: { mode, rows: shifts },
    /** Money that arrived, per currency and month: the income page's own figures. */
    received: buildIncomeSeries((income?.halukasres?.data ?? []).map(toPayout), []).series.map((s) => ({
      currency: s.currency,
      months: Object.fromEntries(s.months.map((m) => [m.month, m.total]))
    }))
  };
}
