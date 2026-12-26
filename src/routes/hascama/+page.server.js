import { redirect } from '@sveltejs/kit';

/**
 * The agreement used to be a page of its own, before the signup. It is now the
 * personal declaration inside /signup, and this address stays for every link
 * that points here: invitations, event emails, agents' prepared signups and
 * the sister sites. The whole query goes along (see signupEntry.js for what
 * each parameter means), and it is temporary (302) so that no browser keeps it
 * for good. The agreement site's `?ref=true` is answered in hooks.server.js.
 *
 * It is a page and not an endpoint because the app navigates here with `goto`,
 * which accepts only an address that has a page.
 */
export function load({ url }) {
  redirect(302, `/signup${url.search}`);
}
