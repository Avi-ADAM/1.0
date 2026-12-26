import { redirect } from '@sveltejs/kit';
import { DEFAULT_REDIRECT, safeRedirectTarget } from '$lib/auth/redirectTarget.js';
import { DECLARATION_VERSION } from '$lib/declaration/version.js';
import { joinsWorldwide } from '$lib/declaration/worldwide.js';
import { recordDeclaration, settleDeclaration } from '$lib/server/declaration.js';
import { recordWorldwide, worldwideOf } from '$lib/server/worldwide.js';

/**
 * The declaration, shown once to a member whose account opened before this
 * wording ((reg)/+layout.server.js sends them here with the way back).
 *
 * Two ways on, and both arrive where the member was going. A member already
 * has work, money and partners here, so holding those back until a new text is
 * confirmed would be the very pressure the text speaks against: "later" lets
 * them through and the screen returns on another day.
 */

/** Where they were going: a path of ours, and never this screen again. */
function wayBack(/** @type {URL} */ url) {
  const target = safeRedirectTarget(url.searchParams.get('from'), DEFAULT_REDIRECT);
  return target.startsWith('/') && !/^\/declaration(?:[/?#]|$)/.test(target) ? target : DEFAULT_REDIRECT;
}

/** @param {{ locals: App.Locals, url: URL }} event */
function memberId({ locals, url }) {
  if (!locals.uid) redirect(303, `/login?from=${encodeURIComponent(wayBack(url))}`);
  return String(locals.uid);
}

export async function load({ locals, url, cookies, fetch }) {
  const uid = memberId({ locals, url });
  return {
    name: cookies.get('un') || locals.un || '',
    from: wayBack(url),
    worldwide: await worldwideOf(uid, fetch)
  };
}

export const actions = {
  confirm: async ({ request, locals, url, cookies, fetch }) => {
    const uid = memberId({ locals, url });
    const data = await request.formData();
    // An older tab showing an older wording confirms nothing: show this one.
    if (data.get('version') !== DECLARATION_VERSION) return { stale: true };
    const lang = locals.lang || cookies.get('lang') || 'he';
    settleDeclaration(cookies, url, uid, await recordDeclaration({ uid, lang }, fetch));
    const readIn = String(data.get('worldwideAsked') || '');
    if (joinsWorldwide(data.get('worldwide'), readIn)) await recordWorldwide({ uid, lang: readIn }, fetch);
    redirect(303, wayBack(url));
  },
  later: ({ locals, url, cookies }) => {
    settleDeclaration(cookies, url, memberId({ locals, url }), false);
    redirect(303, wayBack(url));
  }
};
