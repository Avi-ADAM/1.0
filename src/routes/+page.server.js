import { redirect } from '@sveltejs/kit';
import { DEFAULT_REDIRECT } from '$lib/auth/redirectTarget.js';
import { signInHome } from '$lib/concierge/regIntent.js';
import { homeRedirectFor } from '$lib/auth/homeRedirect.js';

/* The homepage's live counters, fetched on the server.
 *
 * They used to load in `onMount` only, so the HTML a crawler is served said
 * "loading data..." and the counts that back the discovery links were zero.
 * Both the numbers and the "N open missions" links are content, so they have
 * to exist in the server-rendered markup.
 *
 * `/api/stat` stays the client's path (the panel refreshes without a reload),
 * so this reuses the endpoint through SvelteKit's `fetch` rather than
 * duplicating the Strapi query - handleFetch stamps the gate secret on it the
 * same way it would for any other server-side call.
 *
 * A failure here must never take the homepage down with it: Strapi being
 * unreachable degrades to `stats: null`, and the component falls back to the
 * client fetch it has always done.
 */
export async function load({ fetch, locals, cookies, url }) {
  // A signed-in member opening `/` goes to their own home, the hub — the
  // marketing page is for people who are not inside yet
  // (docs/inprogress/PLAN_DISCOVERY_NETWORK.md §8.3). Crawlers carry no cookie, so
  // what they index is unchanged. The url and cookies are read only for a
  // signed-in visitor: the static build prerenders `/`, where reading
  // `url.search` throws, and there nobody is signed in.
  if (locals.tok && !locals.sessionExpired) {
    const home = homeRedirectFor(
      { loggedIn: true, search: url.search },
      signInHome(cookies, DEFAULT_REDIRECT)
    );
    if (home) redirect(303, home);
  }

  try {
    const res = await fetch('/api/stat');
    if (!res.ok) return { stats: null };
    return { stats: await res.json() };
  } catch (e) {
    console.error('Homepage stats SSR failed, falling back to the client:', e);
    return { stats: null };
  }
}
