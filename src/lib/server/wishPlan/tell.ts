/**
 * `PlanDeps.tell` for the places a plan changes from: the site's endpoint and the MCP
 * tools. Apart from the store for the same reason as `saveWish.ts`.
 */

import { formatMoney } from '$lib/money/format.js';
import type { PlanRange } from '$lib/wishPlan/types.js';
import { adminToken } from '../adminToken.js';
import type { PlanDeps } from './store.js';

export function planTeller(fetchFn: typeof fetch, by?: string | null, lang = 'he'): NonNullable<PlanDeps['tell']> {
  return (news) => {
    const { uids: userIds, path } = news;
    const [key, params] =
      news.kind === 'said'
        ? ['wishPlanSaid', { userIds, path, who: news.who, what: news.what }]
        : news.kind === 'pay'
        ? ['wishPayNews', { userIds, path, what: news.what, title: news.title, who: news.who ?? '', terms: news.terms ?? '' }]
        : ['wishPlanMoved', { userIds, path, title: news.title, from: spoken(news.from, news.currency), now: spoken(news.now, news.currency) }];
    void import('../actions/index.js')
      .then(({ actionService }) => actionService.executeAction(key as string, params as Record<string, unknown>, { userId: by ?? '', jwt: adminToken(), lang, fetch: fetchFn } as any))
      .then((r: any) => !r.success && console.warn('[wishPlan] a notice did not go out:', r.error))
      .catch((e: unknown) => console.warn('[wishPlan] a notice did not go out:', e));
  };
}

/** One notice goes to readers of several languages, so the figure is written one way for all. */
export function spoken(r: PlanRange, currency: string): string {
  const money = (n: number) => formatMoney(n, currency, 'en', { fraction: 'whole' });
  return r.low === r.high ? money(r.low) : `${money(r.low)}–${money(r.high)}`;
}
