/**
 * /exhibit — the fair kiosk (docs/inprogress/PLAN_EXHIBITION_MODE.md).
 *
 * The stand is opened once at `/exhibit?key=<EXHIBIT_KEY>`: the right key sets
 * the kiosk pass cookie (a hash, never the key) and redirects to the same
 * address without it, so the key is not left on screen or in history. With
 * the pass, a visitor's own idea goes to the live assistant and the finished
 * rikma is kept as a draft behind the QR; without it the kiosk answers from
 * its ready ideas and the QR points at /vision.
 */
import { redirect } from '@sveltejs/kit';
import { EXHIBIT_COOKIE, expectedPass, isExhibitPass, keyOpensPass } from '$lib/server/exhibit/pass';

const PASS_DAYS = 30;

/** Clamp `?idle=` to the 60–90 seconds the stand may be set to. */
function idleSeconds(/** @type {string | null} */ raw) {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.min(90, Math.max(60, Math.round(n))) : 75;
}

export const load = async ({ url, cookies }) => {
  const key = url.searchParams.get('key');
  if (key !== null) {
    if (keyOpensPass(key)) {
      // The page is served from www, but the browser's /api calls go to the
      // api subdomain (installApiBasePatch), so a host-only cookie would never
      // reach /api/vision-preview or /api/exhibit/draft — scope it to the site,
      // as the jwt cookie is. Off 1lev1.com (a preview) it stays host-only.
      const host = url.hostname;
      const onOwnDomain = host === '1lev1.com' || host.endsWith('.1lev1.com');
      cookies.set(EXHIBIT_COOKIE, /** @type {string} */ (expectedPass()), {
        path: '/',
        domain: onOwnDomain ? '.1lev1.com' : undefined,
        httpOnly: true,
        sameSite: 'strict',
        secure: url.protocol === 'https:',
        maxAge: PASS_DAYS * 24 * 60 * 60
      });
    } else {
      console.warn(`[exhibit] ?key= did not open the pass (${expectedPass() ? 'key mismatch' : 'EXHIBIT_KEY not set or shorter than 12'})`);
    }
    const clean = new URL(url);
    clean.searchParams.delete('key');
    redirect(303, clean.pathname + clean.search);
  }

  return {
    // The stand's pass: the live assistant for a visitor's own idea, and the
    // draft behind the QR on the last screen.
    pass: isExhibitPass(cookies.get(EXHIBIT_COOKIE)),
    idleSeconds: idleSeconds(url.searchParams.get('idle')),
    fullscreen: url.searchParams.get('fs') !== '0'
  };
};
