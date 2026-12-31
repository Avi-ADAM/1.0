/**
 * How a forgotten timer reaches its member: the notice, and their open tabs.
 * Apart from the rules in `forgotten.ts` because the action barrel builds the
 * service singletons, which a unit test of the rules does without.
 */
import { realtimeBroadcaster } from '$lib/server/actions/index.js';
import { tellMatured } from '$lib/server/notifications/matured';
import { scope, scopeList } from '$lib/realtime/scopes';
import type { ForgottenDeps } from './forgotten';

export function forgottenTimerReach(fetch: typeof globalThis.fetch): Pick<ForgottenDeps, 'tell' | 'refresh'> {
  return {
    tell: (notice) => tellMatured(notice, fetch),
    // Same scope and audience as the member's own Stop. Never fails the clock.
    refresh: async (ownerId) => {
      try {
        await realtimeBroadcaster.publish(
          'forgottenTimer',
          { scopes: () => scopeList([scope('timer', ownerId)]), audience: 'self' },
          {},
          null,
          { userId: ownerId, jwt: '', lang: 'he', fetch }
        );
      } catch (e) {
        console.warn('[forgottenTimer] realtime publish failed (non-fatal):', e);
      }
    }
  };
}
