/**
 * A funnel event the server decides, for a page the browser has not reached
 * yet (docs/inprogress/PLAN_CONVERSION_FUNNEL.md §5.2 M2).
 *
 * /confirm-email confirms the address inside a form action and answers with a
 * redirect, so on success no page of it ever renders and nothing there can
 * call `track()`. The event name rides a short-lived cookie instead, and the
 * next full page load sends it (`src/routes/+layout.js`). It still goes
 * through `track()` and its allow-list, so a cookie someone writes by hand can
 * fire nothing that is not already allowed, and carries no properties at all.
 */

export const FLASH_COOKIE = 'pulse_flash';

/** An event name, and nothing that could be an address or a token. */
const NAME = /^[a-z0-9_]{1,32}$/;

/** Ten minutes: the redirect lands in a second; a cookie left over is noise. */
const MAX_AGE = 600;

/**
 * Server: queue `name` for the next page load.
 * @param {Pick<import('@sveltejs/kit').Cookies, 'set'>} cookies
 * @param {string} name
 * @param {URL} url the request's URL (decides `secure`)
 */
export function flashEvent(cookies, name, url) {
  if (!NAME.test(name)) return;
  cookies.set(FLASH_COOKIE, name, {
    path: '/',
    maxAge: MAX_AGE,
    httpOnly: false,
    sameSite: 'lax',
    secure: url.protocol === 'https:'
  });
}

/**
 * The same cookie as a raw `Set-Cookie` value, for a redirect built by hand
 * (hooks.server.js answers `/hascama?ref=true` before any route runs).
 * @param {string} name
 * @param {URL} url
 * @returns {string | null}
 */
export function flashCookieHeader(name, url) {
  if (!NAME.test(name)) return null;
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return `${FLASH_COOKIE}=${name}; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax${secure}`;
}

/**
 * Client: the queued name, if there is one, and clear it so it is sent once.
 * @param {{ cookie: string } | undefined} [doc]
 * @returns {string | null}
 */
export function takeFlash(doc = globalThis.document) {
  try {
    if (!doc) return null;
    const m = doc.cookie.match(/(?:^|;\s*)pulse_flash=([^;]*)/);
    if (!m) return null;
    doc.cookie = `${FLASH_COOKIE}=; Max-Age=0; path=/`;
    return NAME.test(m[1]) ? m[1] : null;
  } catch {
    return null; // analytics must never break a page load
  }
}
