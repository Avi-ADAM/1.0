/**
 * Action: withdraw a resource booking (docs/inprogress/PLAN_RESOURCE_CALENDAR.md §4).
 *
 * Withdrawing your own claim is not a rejection of anyone — it is the one
 * "no" the consent model has always allowed, because it is about your own
 * commitment. Cancelling frees the capacity immediately, which is why it also
 * refreshes the `panui` cache.
 *
 * Two things can be withdrawn here, and both are the speaker's own: a request
 * still waiting (by whoever asked, or by the holder, who would be the one
 * lending), and dates the holder blocked for themselves. A loan both sides
 * already agreed to is no longer one person's to undo: it ends when the
 * resource comes back (`releaseResourceBooking`) or through the archive
 * proposal, where the other side answers.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { ActionError } from '../errors.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import {
  bookingsEnabled,
  setBookingStatus,
  syncPanui
} from '$lib/server/resources/bookingStore.js';
import {
  isLive,
  isOwnersAlone,
  isPartyToBooking,
  readBooking,
  sidesOf
} from '$lib/server/resources/bookingAccess.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

const cancelResourceBookingHandler: ActionExecutionHandler = async (params, context) => {
  if (!bookingsEnabled()) {
    return { data: { skipped: true, reason: 'RESOURCE_BOOKINGS=off' }, updateStrategy: { type: 'none' } };
  }

  const exec = execFromContext(context);
  const row = await readBooking(exec, params.bookingId);
  if (!row) throw new ActionError('NOT_FOUND', 'This booking no longer exists');
  if (!isLive(row)) throw new ActionError('ALREADY_RESOLVED', 'This booking has already ended');

  const now = new Date();
  const alone = isOwnersAlone(row);
  if (row.status !== 'hold' && !alone) {
    throw new ActionError(
      'BOOKING_AGREED',
      'Both sides agreed to this loan. It ends when the resource is returned, or through a proposal to end it'
    );
  }

  if (alone && row.status !== 'hold' && row.start && new Date(row.start) <= now) {
    // Blocked dates already under way: they end today, and what passed stays on the calendar.
    await setBookingStatus(exec, row.id, 'done', undefined, now);
  } else {
    // Why it went is worked out here: a holder answering someone else's request
    // is not the same as a request taken back, and the client is not asked.
    const sides = await sidesOf(exec, context.userId, row);
    const reason = !alone && sides.owner && !sides.asking ? 'declined' : 'withdrawn';
    await setBookingStatus(exec, row.id, 'cancelled', reason);
  }
  if (row.spId) await syncPanui(exec, row.spId);

  return {
    data: { bookingId: row.id, spId: row.spId, cancelled: true },
    updateStrategy: { type: 'fullRefresh' }
  };
};

export const cancelResourceBookingConfig: ActionConfig = {
  key: 'cancelResourceBooking',
  description:
    'Withdraw a waiting resource request, or dates the holder blocked for themselves, and free the capacity. Only the two sides of the booking may; an agreed loan is not cancelled here.',
  graphqlOperation: cancelResourceBookingHandler,

  paramSchema: {
    bookingId: { type: 'string', required: true, description: 'The booking to cancel' }
  },

  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated to cancel a resource booking' },
    { type: 'custom', config: { checkFunction: isPartyToBooking } }
  ],

  updateStrategy: { type: 'fullRefresh' },

  realtime: {
    scopes: (_p, r) =>
      scopeList([scope('resource', r?.data?.spId)]),
    audience: 'self',
  },
};
