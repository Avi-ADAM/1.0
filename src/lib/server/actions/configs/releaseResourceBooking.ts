/**
 * Action: the resource came back (docs/inprogress/PLAN_RESOURCE_CALENDAR.md §4).
 *
 * This is the missing half of today's behaviour. `voteOnMaap` sets
 * `Sp.panui = false` when a resource goes out, and **nothing anywhere sets it
 * back** — `markResourceDone` closes the engine and leaves the flag alone. So a
 * projector lent once in 2024 is still invisible to every rikma today.
 *
 * Closing the live bookings and recomputing `panui` from the ledger is what
 * finally makes a returned resource available again.
 *
 * It reports a fact (the van is back in its owner's yard), so either of the two
 * who would know can say it: the holder, about any loan of their resource, and
 * the side that had it, about its own. It ends no agreement: a recurring
 * resource keeps opening cycles until its engine is closed.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { bookingsEnabled, releaseBookings } from '$lib/server/resources/bookingStore.js';
import { canReportReturn, returnableRows } from '$lib/server/resources/bookingAccess.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

const releaseResourceBookingHandler: ActionExecutionHandler = async (params, context) => {
  const { spId, projectId } = params;

  if (!bookingsEnabled()) {
    return { data: { skipped: true, reason: 'RESOURCE_BOOKINGS=off' }, updateStrategy: { type: 'none' } };
  }

  const exec = execFromContext(context);
  // `projectId` only narrows the choice. Which rows this person may close at all
  // is decided from the rows themselves.
  const rows = await returnableRows(exec, { uid: context.userId, spId, projectId });
  const released = rows.length
    ? await releaseBookings(exec, { spId, ids: rows.map((r) => r.id) })
    : [];

  return {
    data: {
      spId,
      released,
      projectIds: [...new Set(rows.map((r) => r.projectId).filter((id): id is string => id != null))]
    },
    updateStrategy: { type: 'fullRefresh' }
  };
};

export const releaseResourceBookingConfig: ActionConfig = {
  key: 'releaseResourceBooking',
  description:
    'Mark a resource as returned: close its running loans and recompute the panui cache so it can be offered again. The holder may close any loan of their resource; the side that had it, only its own.',
  graphqlOperation: releaseResourceBookingHandler,

  paramSchema: {
    spId: { type: 'string', required: true, description: 'The resource coming back' },
    projectId: {
      type: 'string',
      required: false,
      description: 'Release only this rikma’s loan. Omit for every loan the caller may close.'
    }
  },

  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated to release a resource' },
    { type: 'custom', config: { checkFunction: canReportReturn } }
  ],

  updateStrategy: { type: 'fullRefresh' },

  realtime: {
    scopes: (p, r) =>
      scopeList([
        ...(r?.data?.projectIds ?? []).map((id: string) => scope('project', id)),
        scope('resource', p.spId)
      ]),
  },
};
