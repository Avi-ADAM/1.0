/**
 * `PlanDeps.saveWish` for the two places a plan is edited from: the site's endpoint and
 * the MCP tools. Apart from the store so that the store knows nothing of the actions,
 * which call it back (`planFollowsWish`).
 */

import { adminToken } from '../adminToken.js';
import type { PlanDeps } from './store.js';

export function wishSaver(fetchFn: typeof fetch, lang = 'he'): NonNullable<PlanDeps['saveWish']> {
  return async (change, ownerId) => {
    const { actionService } = await import('../actions/index.js');
    const context = { userId: ownerId, jwt: adminToken(), lang, fetch: fetchFn } as any;
    const r: any = await actionService.executeAction('saveWishFromPlan', { ...change }, context);
    if (!r.success) {
      console.error('[wishPlan] could not save the wish:', r.error);
      return false;
    }
    // A row that just opened meets the suppliers who can answer it. Not waited for: it
    // takes seconds, and the owner is looking at a button they pressed.
    if (r.data?.opened > 0 && r.data.status !== 'draft') {
      void actionService
        .executeAction('refreshWishMatches', { ratsonId: change.ratsonId, rematch: true }, context)
        .catch((e: unknown) => console.warn('[wishPlan] matching after an edit failed:', e));
    }
    return true;
  };
}
