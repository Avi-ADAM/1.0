/**
 * Action: setWishGuestView — whether someone without an account may open the wish's
 * page, see its share card and find it on the public map (`$lib/server/wish/guestView`).
 *
 * Owner-only. Opening is for a published wish that is already open to the community: a
 * private wish stays private whatever this says, so saying yes to it would be a promise
 * the page does not keep. Closing is always allowed.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { writeGuestView } from '$lib/server/wish/guestView.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

const handler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const { ratsonId, open } = params as { ratsonId: string; open: boolean };

  const res = await strapi.execute('105queryRatsonWithProposals', { id: String(ratsonId) }, context.jwt, context.fetch);
  const a = res?.data?.ratson?.data?.attributes;
  if (!a) throw new Error(`Ratson ${ratsonId} not found`);
  const owners = (a.users_permissions_users?.data ?? []).map((u: any) => String(u.id));
  if (!owners.includes(String(context.userId))) throw new Error('Only the wish owner may change who can open it');
  if (open && (a.access_mode !== 'free_threshold' || a.status_ratson === 'draft')) {
    throw new Error('Only a published wish that is open to the community can be opened to guests');
  }

  await writeGuestView(strapi, context, String(ratsonId), open);

  return {
    success: true,
    data: { ratsonId: String(ratsonId), open },
    updateStrategy: { type: 'none' as const }
  };
};

export const setWishGuestViewConfig: ActionConfig = {
  key: 'setWishGuestView',
  description:
    "Owner opens their community wish's page to people without an account, or limits it to registered members again.",
  graphqlOperation: handler,
  paramSchema: {
    ratsonId: { type: 'string', required: true },
    open: { type: 'boolean', required: true, description: 'true — anyone may open the page; false — registered members only' }
  },
  authRules: [{ type: 'jwt', errorMessage: 'Must be logged in to change who can open a wish' }],
  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p) => scopeList([scope('wish', p.ratsonId)])
  }
};
