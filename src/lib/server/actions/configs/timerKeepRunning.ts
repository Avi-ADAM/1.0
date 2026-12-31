/**
 * "Still working" — the member's answer to the question a long-running timer
 * asks before it stops by itself ($lib/timers/forgotten).
 *
 * It closes the timer's clock at this moment; the next question comes
 * ASK_AGAIN_H from now. The timer itself is not touched: same stretch, same
 * hours. Only the member whose timer it is may answer.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { ActionError } from '../errors.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { gqlStr, run } from '$lib/server/archive/gql.js';
import { ASK_AGAIN_H, clockOf, openSince, pendingStop } from '$lib/timers/forgotten.js';

const handler: ActionExecutionHandler = async (params, context) => {
  const exec = execFromContext(context);
  const timerId = String(params.timerId);
  const data = await run(
    exec,
    `{ timer(id: ${gqlStr(timerId)}) { data { id attributes {
      isActive saved timers { start stop }
      users_permissions_user { data { id } }
      timegrama { data { id attributes { date done } } }
    } } } }`,
    'timerKeepRunning:read'
  );
  const a = data?.timer?.data?.attributes;
  if (!a) throw new ActionError('NOT_FOUND', 'This timer no longer exists');
  const ownerId = a.users_permissions_user?.data?.id;
  if (ownerId == null || context.userId == null || String(ownerId) !== String(context.userId)) {
    throw new ActionError('FORBIDDEN', 'Only the member whose timer this is can keep it running');
  }

  // Answered after it stopped: nothing to keep. The tab re-reads and shows it stopped.
  if (a.isActive !== true || a.saved === true || openSince(a.timers) == null) return { running: false };

  const clock = clockOf(a);
  // A second press, or another device already answered.
  if (pendingStop(clock) == null) return { running: true, askAgainHours: ASK_AGAIN_H };

  await run(
    exec,
    `mutation { updateTimegrama(id: ${gqlStr(clock!.id)}, data: { done: true, date: ${gqlStr(new Date().toISOString())} }) { data { id } } }`,
    'timerKeepRunning:answer'
  );
  return { running: true, askAgainHours: ASK_AGAIN_H };
};

export const timerKeepRunningConfig: ActionConfig = {
  key: 'timerKeepRunning',
  description: 'Answer "still working" for a timer that has been running for hours, so it does not stop by itself',
  graphqlOperation: handler,

  paramSchema: {
    timerId: { type: 'string', required: true, description: 'ID of the running timer' }
  },

  authRules: [{ type: 'jwt', errorMessage: 'You must be logged in to keep a timer running' }],

  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (_p, _r, ctx) => scopeList([scope('timer', ctx.userId)]),
    audience: 'self'
  }
};
