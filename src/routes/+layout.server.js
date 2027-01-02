
import { loadTranslations } from '$lib/translations';
import { clientRates } from '$lib/server/fx/index.js';
import { dev } from '$app/env';
import { env } from '$env/dynamic/private';
import { spaceSyncIsOff } from '$lib/space/syncFlag';
import { contentReportsOpen } from '$lib/server/report/open';
import { publishScanOpen, reviewOpen } from '$lib/server/report/review';

export const load = async ({ url, locals, cookies }) => {
  const { pathname } = url;
  const { lang, uid, un, email, isDesktop, userAgent, tok, sessionExpired, currency, currencyChosen } = locals;
  // `locale` (from sveltekit-i18n) is a single module-level store shared by
  // every concurrent request this server process handles — it is NOT
  // per-request state. Reading `locale.get()` here used to let one user's
  // resolved language leak into another user's response (whoever's request
  // set it last "wins"). The only per-request source of truth is `locals.lang`,
  // which hooks.server.js derives fresh from this request's own cookie/URL.
  const initLocale = lang || 'he';

  // Today's rates for <Money> (PLAN_MULTI_CURRENCY D-C6). Memory-cached, so a
  // warm process answers at once; a cold one gives up after a moment and the
  // browser fetches /api/fx instead of the page waiting on a provider.
  const fx = await clientRates([], { maxWaitMs: 800 });

  await loadTranslations(initLocale, pathname); // keep this just before the `return`

  return {
    email,
    isDesktop,
    userAgent,
    lang: initLocale,
    uid,
    un,
    id: uid,  // Alias for socket client
    // SECURITY: never send the raw JWT to the client. The token lives only in the
    // HttpOnly cookie; the socket authenticates from that cookie (withCredentials)
    // and all reads/mutations go through /api/send + /api/action which read it
    // server-side. Expose only a boolean login flag.
    loggedIn: !!tok,
    // The reader's display currency and whether they chose it (PLAN_MULTI_CURRENCY D-C9).
    currency,
    currencyChosen,
    fx,
    // The signed ledger runs for every rikma; SPACE_SYNC=off stops it here, on
    // every page at once ($lib/space/syncFlag).
    spaceSyncOff: spaceSyncIsOff(env.SPACE_SYNC, dev),
    // Whether "this content is not right" is offered (PLAN_REPORTS stage 3).
    contentReports: contentReportsOpen(),
    // Whether an AI looks at what was reported: /privacy and /terms say so while it does.
    contentReview: reviewOpen(),
    // The same for what is published (PLAN_PUBLISH_SCAN).
    publishScan: publishScanOpen(),
    // The menu of two sides (docs/inprogress/PLAN_TWO_SIDES.md). TWO_SIDES=off brings the previous bar back.
    twoSides: env.TWO_SIDES !== 'off',
    // On a wide screen: the member folded the menu's column down to the bar.
    navFolded: cookies.get('navfold') === '1',
    // Set once, on the request where the dead cookie was found and cleared, so
    // the layout can show "your session expired — sign in again" instead of
    // letting a long-absent member think they were never logged in.
    sessionExpired: sessionExpired === true
  };
}
