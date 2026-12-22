/**
 * The session cookies a successful sign-in writes, for the password form and
 * the Google callback alike.
 */

/**
 * Scope the cookie to .1lev1.com so socket.1lev1.com receives the JWT during
 * the (same-site) WebSocket handshake — but ONLY when actually served from a
 * 1lev1.com host: on a non-matching origin (a preview) the browser silently
 * rejects a .1lev1.com cookie, so we fall back to a host-only cookie there.
 *
 * Zombie cookies from previous sessions with other domain scopes are cleaned up
 * first.
 *
 * CRITICAL: do NOT add a delete variation whose Domain attribute is
 * canonically equal to the SET's Domain (`.1lev1.com`). Per RFC 6265
 * §5.2.3 the browser strips the leading dot, so `Domain=1lev1.com`
 * and `Domain=.1lev1.com` are the SAME cookie. SvelteKit, however,
 * keys its internal cookie Map by the RAW string (see
 * node_modules/@sveltejs/kit/src/runtime/server/cookie.js
 * `generate_cookie_key`), so both end up as separate Set-Cookie
 * headers in the response. The delete-without-dot is emitted AFTER
 * the set and silently wipes the JWT — the browser ends up with no
 * auth cookies and bounces back to /login. That was the prod bug.
 *
 * We only delete scopes that the SET does not touch:
 *   - host-only (no Domain attribute) — kills old host-only zombies
 *   - Domain=www.1lev1.com — kills old www-pinned zombies
 * The `.1lev1.com` delete is omitted because the SET below already
 * overwrites that exact key inside SvelteKit's cookie Map.
 *
 * @param {import('@sveltejs/kit').Cookies} cookies
 * @param {URL} url  this request's `event.url`
 * @param {{ jwt: string, user: { id: string | number, name?: string | null, username?: string | null }, email: string }} session
 */
export function setSessionCookies(cookies, url, { jwt, user, email }) {
  const options = sessionCookieOptions(url);
  for (const name of ['jwt', 'id', 'un', 'when', 'email']) dropOldScopes(cookies, name);

  cookies.set('jwt', jwt, { ...options, httpOnly: true });
  cookies.set('id', String(user.id), { ...options, httpOnly: false });
  cookies.set('un', String(user.name || user.username || ''), { ...options, httpOnly: false });
  cookies.set('when', Date.now().toString(), { ...options, httpOnly: false });
  cookies.set('email', email, { ...options, httpOnly: false });
}

/**
 * Put back an `id` cookie that is missing or names someone else, from the
 * member the signed token names. The page reads `id` to know whose key signs
 * and whose copy the device keeps, so a session that lost it (the token alone
 * keeps the member signed in on the server) would sign nothing and hold no
 * ledger, with nobody told.
 *
 * @param {import('@sveltejs/kit').Cookies} cookies
 * @param {URL} url
 * @param {string | number} id  the verified member (`resolveEventIdentity`)
 * @returns {boolean} whether it was put back
 */
export function restoreIdCookie(cookies, url, id) {
  if (cookies.get('id') === String(id)) return false;
  dropOldScopes(cookies, 'id');
  cookies.set('id', String(id), { ...sessionCookieOptions(url), httpOnly: false });
  return true;
}

/** @param {URL} url */
function sessionCookieOptions(url) {
  const onOwnDomain = url.hostname === '1lev1.com' || url.hostname.endsWith('.1lev1.com');
  return {
    path: '/',
    expires: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
    secure: import.meta.env.PROD,
    sameSite: /** @type {'lax'} */ ('lax'),
    domain: onOwnDomain ? '.1lev1.com' : undefined
  };
}

/**
 * The scopes the SET does not touch, only (see CRITICAL above).
 * @param {import('@sveltejs/kit').Cookies} cookies
 * @param {string} name
 */
function dropOldScopes(cookies, name) {
  for (const scope of [{ path: '/' }, { path: '/', domain: 'www.1lev1.com' }]) {
    cookies.delete(name, scope);
  }
}
