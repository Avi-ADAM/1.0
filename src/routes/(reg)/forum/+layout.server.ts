import { redirect } from '@sveltejs/kit';
import { actionViaProxy } from '$lib/server/actionViaProxy.js';
import type { LayoutServerLoad } from './$types';
import { rtKey } from '$lib/realtime/scopes.js';

export const load: LayoutServerLoad = async ({ locals, fetch, depends, url }) => {
  depends(rtKey('forum:*'));
  depends('app:forums');

  if (!locals.uid || !locals.tok) {
    throw redirect(302, `/login?from=${encodeURIComponent(url.pathname)}`);
  }

  return {
    // Not awaited: the inbox is the slow half, and a member who tapped one
    // conversation should not wait for the list of all of them.
    inbox: loadInbox(fetch),
    uid: String(locals.uid),
    un: String(locals.un || '')
  };
};

// Through /api/action: the identity comes from the cookie the proxy reads,
// so this load never handles the JWT or addresses Strapi. Never rejects.
async function loadInbox(fetch: typeof globalThis.fetch): Promise<{ forums: any[]; loadError: string | null }> {
  const result = await actionViaProxy(fetch, 'getUserForums', {});
  if (!result.success) {
    console.error('[forum] Failed to load user forums', result.error);
    return { forums: [], loadError: result.error?.message || 'Failed to load forums' };
  }
  return { forums: result.data?.forums || [], loadError: null };
}
