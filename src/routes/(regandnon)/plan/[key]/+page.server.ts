import { error, redirect } from '@sveltejs/kit';
import type { OpenedPlan } from '$lib/wishPlan/view.js';
import type { PageServerLoad } from './$types';

/**
 * /plan/<key> — a living wish, open to anyone with its link (docs/inprogress/PLAN_LIVING_WISH.md).
 * On www this runs on a page replica, so it only calls /api. `?gap=` names the one
 * question or row this visitor was asked about. The owner of a plan that has a wish
 * works on it in the wish's page.
 */
export const load: PageServerLoad = async ({ params, url, fetch, setHeaders, locals }) => {
  const res = await fetch(`/api/plan?k=${encodeURIComponent(params.key)}`);
  if (res.status === 404) throw error(404, 'Not found');
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.ok) throw error(res.status === 429 ? 429 : 502, 'Plan unavailable');
  const gap = /^[a-z]{1,2}\d{1,4}$/i.exec(url.searchParams.get('gap') ?? '')?.[0] ?? null;
  const { home, ...plan } = body.plan as OpenedPlan;
  if (home) throw redirect(302, `${home}#${gap ? `gap-${gap}` : 'plan'}`);
  setHeaders({ 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'private, no-store' });
  return {
    plan,
    signedIn: !!locals.uid,
    me: locals.un ? String(locals.un) : '',
    gap
  };
};
