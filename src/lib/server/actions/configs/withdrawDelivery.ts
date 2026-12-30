/**
 * Action: withdrawDelivery — "I can't bring it", from whoever promised a one-off resource.
 *
 * A "no" on one's own commitment, so it needs nobody's approval: the resource comes off
 * them, and the need opens again for anyone who can bring it. With `preview` nothing is
 * written, and the answer says whether their membership would end with it, so the dialog
 * can say so first.
 */
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { withdrawGiver } from '$lib/server/resources/delivery';
import { deliveryDeps, tellDelivery, withdrawnNotice } from '$lib/server/resources/deliveryNotices';
import { decisionScope, scope, scopeList } from '$lib/realtime/scopes.js';

const handler: ActionExecutionHandler = async (params, context, { strapi, notifier }) => {
  const me = String(context.userId);
  const preview = params.preview === true;
  const deps = deliveryDeps({ strapi: strapi as any, exec: execFromContext(context), notifier, context });
  const r = await withdrawGiver(deps, { maapId: String(params.askId), projectId: String(params.projectId), me, preview });
  if (preview) {
    return { data: { askId: String(params.askId), preview: true, endsMembership: r.endsMembership }, updateStrategy: { type: 'none' } };
  }
  const note = typeof params.note === 'string' ? params.note.trim().slice(0, 500) : '';
  void tellDelivery(notifier, context, r.loaded, withdrawnNotice(r.loaded, me, note, r.endsMembership));
  return {
    data: { askId: String(params.askId), membershipEnded: r.endsMembership, openMashaabimId: r.openMashaabimId },
    updateStrategy: { type: 'fullRefresh' }
  };
};

export const withdrawDeliveryConfig: ActionConfig = {
  key: 'withdrawDelivery',
  description:
    'Whoever promised a one-off resource cannot bring it: it comes off them and the need opens again for others. preview: true only tells whether their membership in the rikma would end with it.',
  graphqlOperation: handler,
  paramSchema: {
    askId: { type: 'string', required: true, description: 'ID of the acceptance Maap' },
    projectId: { type: 'string', required: true, description: 'The rikma' },
    note: { type: 'string', required: false, description: 'A word to the rikma (optional)' },
    preview: { type: 'boolean', required: false, description: 'Only check what would happen' }
  },
  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Only a member of this rikma can step back from a resource in it'
    }
  ],
  updateStrategy: { type: 'none' },
  realtime: {
    scopes: (p, r) =>
      r?.data?.preview
        ? []
        : scopeList([scope('project', p.projectId), decisionScope('maap', p.askId), scope('resource', r?.data?.openMashaabimId)])
  }
};
