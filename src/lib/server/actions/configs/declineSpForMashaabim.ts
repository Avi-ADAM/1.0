/**
 * Action Configuration: Decline an Sp (resource-share suggestion) for a Mashaabim request
 *
 * Fired from the heart card by the holder of an Sp, when a rikma's open need was
 * suggested for it and they pass. Adds the openMashaabim id to their Sp's
 * `declinedm` list (mirrors qid `126updateSpDeclined`).
 *
 * Auth: the holder of the Sp. Usually not a member of the rikma: the suggestion
 * is what would bring them in.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { dismissSuggestion } from '$lib/server/matching/engine';
import { ownsResource } from '$lib/server/resources/bookingAccess.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

const declineSpForMashaabimHandler: ActionExecutionHandler = async (
  params,
  context,
  { strapi }
) => {
  const { spId, openMashaabimId } = params;

  await strapi.execute(
    '126updateSpDeclined',
    { id: String(spId), openMashaabimId: String(openMashaabimId) },
    context.jwt,
    context.fetch
  );

  // Keep the caller's precomputed resource suggestion in sync with the decline
  // (the lev huca card fires this action with the caller's own sp).
  await dismissSuggestion(
    String(context.userId),
    { openMashaabimId: String(openMashaabimId) },
    { strapi, fetch: context.fetch, lang: context.lang }
  );

  return {
    data: { spId, openMashaabimId },
    updateStrategy: { type: 'none' },
  };
};

export const declineSpForMashaabimConfig: ActionConfig = {
  key: 'declineSpForMashaabim',
  description:
    'Decline an Sp (resource-share) suggestion for a Mashaabim slot: appends the openMashaabim id to Sp.declinedm.',
  graphqlOperation: declineSpForMashaabimHandler,

  paramSchema: {
    spId: { type: 'string', required: true },
    openMashaabimId: { type: 'string', required: true },
    projectId: { type: 'string', required: true },
  },

  authRules: [
    { type: 'jwt' },
    { type: 'custom', config: { checkFunction: ownsResource } },
  ],

  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p) =>
      scopeList([scope('project', p.projectId), scope('resource', p.openMashaabimId)]),
  },
};
