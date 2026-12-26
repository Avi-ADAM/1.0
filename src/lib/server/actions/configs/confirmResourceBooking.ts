/**
 * Action: confirm a hold, releasing the holds it collides with
 * (docs/inprogress/PLAN_RESOURCE_CALENDAR.md §4, §9.3).
 *
 * This is the decision point the whole ledger exists for. Two rikmot can both
 * hold the same week — deliberately, because "first click wins" would be a
 * silent race rather than a decision. When the holder approves one, every other
 * *hold* that no longer fits is released with `cancelReason: 'conflict'`.
 *
 * Two things it will not do, both enforced in `conflictingHolds`:
 *   - it never cancels a `confirmed` or `active` booking. That is somebody
 *     else's signed agreement, and a collision there is a problem for people,
 *     not something a function resolves quietly;
 *   - a pool with room for both keeps both.
 *
 * The released side is not left with a bare "no": it gets the resource's free
 * windows, which is what a date counter-proposal is built from.
 *
 * The yes is the holder's alone: it is their resource, and the holds it releases
 * are requests made of them. The side that asked cannot confirm its own request.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { ActionError } from '../errors.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import {
  bookingsEnabled,
  confirmBookingAndRelease,
  loadSpLedger
} from '$lib/server/resources/bookingStore.js';
import { ownsBookedResource, readBooking } from '$lib/server/resources/bookingAccess.js';
import { freeWindows, isHolding } from '$lib/resources/availability.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

const HORIZON_DAYS = 180;

const confirmResourceBookingHandler: ActionExecutionHandler = async (params, context) => {
  if (!bookingsEnabled()) {
    return { data: { skipped: true, reason: 'RESOURCE_BOOKINGS=off' }, updateStrategy: { type: 'none' } };
  }

  const exec = execFromContext(context);
  const row = await readBooking(exec, params.bookingId);
  if (!row?.spId) throw new ActionError('NOT_FOUND', 'This booking no longer exists');
  if (row.status !== 'hold') throw new ActionError('ALREADY_RESOLVED', 'This request has already been answered');
  if (!isHolding({ ...row, start: row.start ?? '' })) {
    throw new ActionError('HOLD_EXPIRED', 'This request has lapsed, and its dates may have been given to someone else');
  }
  const spId = row.spId;
  const result = await confirmBookingAndRelease(exec, { bookingId: row.id, spId });

  // What the released claims can be offered instead.
  let windows: { start: string; end: string | null }[] = [];
  if (result.released.length > 0) {
    const { resource, bookings } = await loadSpLedger(exec, spId);
    const now = new Date();
    windows = freeWindows(
      resource,
      bookings,
      { start: now, end: new Date(now.getTime() + HORIZON_DAYS * 24 * 60 * 60 * 1000) },
      1
    ).map((w) => ({ start: w.start.toISOString(), end: w.end ? w.end.toISOString() : null }));
  }

  return {
    data: { ...result, spId, projectId: row.projectId, sheirutId: row.sheirutId, freeWindows: windows },
    updateStrategy: { type: 'fullRefresh' }
  };
};

export const confirmResourceBookingConfig: ActionConfig = {
  key: 'confirmResourceBooking',
  description:
    'Confirm a resource hold. Overlapping holds that no longer fit are released with reason `conflict`, and the free windows they could move to are returned. Never touches a confirmed or active booking.',
  graphqlOperation: confirmResourceBookingHandler,

  paramSchema: {
    bookingId: { type: 'string', required: true, description: 'The hold being confirmed' }
  },

  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated to confirm a resource booking' },
    { type: 'custom', config: { checkFunction: ownsBookedResource } }
  ],

  updateStrategy: { type: 'fullRefresh' },

  realtime: {
    scopes: (_p, r) =>
      scopeList([
        scope('project', r?.data?.projectId),
        scope('resource', r?.data?.spId),
        scope('deal', r?.data?.sheirutId)
      ]),
  },
};
