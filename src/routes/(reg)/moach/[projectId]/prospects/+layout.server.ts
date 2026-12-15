import { redirect } from '@sveltejs/kit';
import { strapiClient } from '$lib/server/actions/index.js';
import { growthScope } from '$lib/server/growth/config';
import { checkGrowthAccess } from '$lib/server/growth/operator';
import { growthRepository } from '$lib/server/growth/repo';
import { summarize } from '$lib/growth/prospect';
import type { ProspectSummary } from '$lib/growth/types';
import { rtKey } from '$lib/realtime/scopes.js';
import type { LayoutServerLoad } from './$types';

/**
 * A rikma's possible customers (docs/inprogress/PLAN_GROWTH_AGENT.md §13), in
 * its own moach. The check is the one every growth action runs on this list, so
 * the screen and the writes cannot disagree; the platform's own pipeline keeps
 * its screen at /growth.
 */
export const load: LayoutServerLoad = async ({ params, locals, cookies, fetch, depends }) => {
  const rikmaId = growthScope(params.projectId);
  if (rikmaId === null) redirect(303, '/growth');
  // What a member's Claude saves over MCP appears while the page is open.
  depends(rtKey(`project:${rikmaId}`));

  const none = { prospects: [] as ProspectSummary[] };
  const check = await checkGrowthAccess(rikmaId, locals.uid ? String(locals.uid) : null, cookies.get('jwt'), fetch, strapiClient);
  if (!check.ok) {
    const { reason } = check as Extract<typeof check, { ok: false }>;
    return { access: reason === 'not_configured' ? ('not_configured' as const) : ('unavailable' as const), ...none };
  }
  const repo = growthRepository(rikmaId);
  if (!repo) return { access: 'not_configured' as const, ...none };
  try {
    return { access: 'ok' as const, prospects: (await repo.list()).map(summarize) };
  } catch (e) {
    console.error('[growth] customer list could not be read:', e);
    return { access: 'unavailable' as const, ...none };
  }
};
