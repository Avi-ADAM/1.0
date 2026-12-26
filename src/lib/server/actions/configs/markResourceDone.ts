/**
 * Action Configuration: Mark a recurring resource as done (close the engine)
 *
 * A recurring expense (mashabetahalich with recurring=true) keeps opening a new
 * monthly cycle until its end date passes or the responsible user marks it done.
 * This action closes the engine: status_mashab → 'closed' and finnished → true,
 * so /api/monthi stops opening new cycles and the card is archived.
 *
 * It is the holder's alone: stopping is a "no" on one's own commitment. Any other
 * member proposes the end instead (`proposeObjectArchive`, which the card opens for
 * them), and the holder answers it.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { bestEffort, releaseEngineBookings } from '$lib/server/resources/bookingStore.js';
import { holdsEngine } from '$lib/server/resources/bookingAccess.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

const markResourceDoneHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const { mashabetahalichId } = params;

  await strapi.execute(
    'mrUpdateMashabetahalich',
    { id: mashabetahalichId, data: { status_mashab: 'closed', finnished: true } },
    context.jwt,
    context.fetch
  );

  // Closing the engine used to be the whole story, and that is the bug: the
  // resource stayed `panui: false` forever, so a projector lent once was never
  // offered to anyone again. Releasing the bookings recomputes availability
  // from the ledger, which is what actually hands the resource back. Which
  // resource it is comes from the engine's own cycles, never from the caller.
  const released = await bestEffort('markResourceDone', () =>
    releaseEngineBookings(execFromContext(context), mashabetahalichId)
  );

  return {
    data: { mashabetahalichId, closed: true, released: released ?? [] },
    updateStrategy: { type: 'fullRefresh' },
  };
};

export const markResourceDoneConfig: ActionConfig = {
  key: 'markResourceDone',
  description: 'The holder ends their own recurring resource (mashabetahalich): stops monthly cycles and archives it',
  graphqlOperation: markResourceDoneHandler,

  paramSchema: {
    mashabetahalichId: { type: 'string', required: true, description: 'ID of the mashabetahalich engine to close' },
    projectId: { type: 'string', required: true, description: 'The rikma the engine belongs to (auth check)' },
  },

  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Must be a project member to close a recurring resource',
    },
    // Membership says nothing about this engine: it has to be this rikma's, and
    // the one ending it has to be the one who carries it.
    { type: 'custom', config: { checkFunction: holdsEngine } },
  ],

  notification: {
    recipients: { type: 'projectMembers', config: { projectIdParam: 'projectId', excludeSender: true } },
    templates: {
      title: { he: 'משאב חודשי הסתיים', en: 'Recurring resource closed', ar: 'تم إغلاق المورد المتكرر' },
      body: { he: 'משאב חודשי סומן כהושלם ונארכב', en: 'A recurring resource was marked done and archived', ar: '' },
    },
    // Activity in the rikma, as today.
    intent: 'ambient',
    metadata: { type: 'resourceDone', url: '/lev?project={{projectId}}' },
  },

  updateStrategy: { type: 'fullRefresh' },

  realtime: {
    scopes: (p) =>
      scopeList([scope('project', p.projectId), scope('resource', p.mashabetahalichId)]),
  },
};
