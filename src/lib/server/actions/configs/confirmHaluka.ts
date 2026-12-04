/**
 * Action Configuration: Confirm Haluka (money transfer)
 *
 * Handles the agree() function in didiget.svelte for both transfer parties:
 *
 *  • SENDER mode  (kind === 'send'): sets senderconf: true on the Haluka.
 *    Server verifies the caller is the usersend of this Haluka.
 *
 *  • RECEIVER mode (kind === 'receive'): sets confirmed: true.
 *    Server also performs a spCheck — verifies all other Haluka entries in the
 *    same Tosplit are already confirmed. If they are, distributes hervachti
 *    (earnings) to each participant in the Tosplit.hervachti component array
 *    before confirming this Haluka.
 *
 * Client sends: { halukaId, projectId, kind }
 *   kind = 'send' | 'receive'
 *
 * Both kinds go through the transfer state machine (transferAct):
 * "send" starts the receiver's clock, "receive" settles in full. The receipt itself
 * (spCheck, hervachti, deal parts) lives in $lib/server/haluka/finishReceipt and is
 * idempotent — a second "received" no longer distributes the split twice.
 *
 * Returns: { consensus: boolean } — true when the receiver confirmed and all
 *   sibling Halukas were already confirmed (hervachti was distributed).
 *
 * A split that carries a wish deal's payment is how that deal's providers get their part
 * when one member received all of it. Receiving such a transfer IS receiving the part: once
 * every split transfer to a provider on that deal has arrived, their part of the deal is
 * marked received (`Sheirut.iGotMoney`) and the deal page never asks them again
 * (`$lib/sheirut/splitCarriage`). Returned as `dealParts`.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { transferActHandler } from './transferAct.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

const confirmHalukaHandler: ActionExecutionHandler = async (params, context, deps) => {
  const { halukaId, projectId, kind } = params;
  if (kind !== 'send' && kind !== 'receive') throw new Error('Invalid kind: must be "send" or "receive"');

  // The two old buttons are two acts of the transfer state machine:
  // "sent" starts the receiver's clock, "received" settles in full (docs/inprogress/PLAN_MONEY_TRANSFER_CONSENT.md).
  // The side is checked there, against usersend / userrecive.
  const res = await transferActHandler(
    { halukaId, projectId, act: kind === 'send' ? 'sent' : 'receivedFull' },
    context,
    deps
  );
  return {
    data: { consensus: !!res?.data?.consensus, halukaId, dealParts: res?.data?.dealParts ?? [] },
    updateStrategy: { type: 'none' },
  };
};

export const confirmHalukaConfig: ActionConfig = {
  key: 'confirmHaluka',
  description:
    'Confirm a Haluka money transfer. Sender sets senderconf; receiver sets confirmed (with optional hervachti distribution when all siblings in the same Tosplit are confirmed).',
  graphqlOperation: confirmHalukaHandler,

  paramSchema: {
    halukaId: { type: 'string', required: true, description: 'Haluka record ID' },
    projectId: { type: 'string', required: true, description: 'Project ID (for auth)' },
    kind: {
      type: 'string',
      required: true,
      description: '"send" - sender confirms; "receive" - receiver confirms',
    },
  },

  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Must be a project member to confirm a money transfer',
    },
  ],

  notification: {
    recipients: {
      type: 'projectMembers',
      config: { projectIdParam: 'projectId', excludeSender: true },
    },
    templates: {
      title: { he: 'אישור העברת כסף', en: 'Money transfer confirmed' },
      body: { he: 'העברת כסף אושרה', en: 'A money transfer was confirmed' },
    },
    // Activity in the rikma: one side of a transfer said it went through.
    intent: 'ambient',
    metadata: { type: 'halukaConfirm', url: 'lev' },
  },

  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p, r) =>
      scopeList([
        scope('project', p.projectId),
        scope('split', p.halukaId),
        ...((r?.data?.dealParts ?? []) as Array<{ sheirutId?: string }>).map((d) => scope('deal', d.sheirutId)),
      ]),
  },
};
