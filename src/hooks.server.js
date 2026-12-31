
// hooks.server.(js|ts)
import { isRedirect, redirect } from '@sveltejs/kit';
//import * as Sentry from '@sentry/sveltekit';
import { env } from '$env/dynamic/private';
import { getInternalSecret, INTERNAL_HEADER } from '$lib/server/internalSecret.js';
import { ssrApiBase, rewriteToApiBase } from '$lib/server/ssrApiBase.js';
import { clientAddressOf } from '$lib/server/clientAddress';
import { STRAPI_GRAPHQL, STRAPI_URL } from '$lib/server/strapiUrl.js';
import { acting } from '$lib/server/dataLayer/actor';
import { doorMode, withDoor } from '$lib/server/dataLayer/door';
import { shadowOn, withShadow } from '$lib/server/dataLayer/shadow';
import { readsAreOurs, withReads } from '$lib/server/dataLayer/reads';
import { withReadRetry } from '$lib/server/strapiRetry';
import { isExpiredJwt, clearStaleAuthCookies } from '$lib/server/session.js';
import { resolveEventIdentity } from '$lib/server/identity.js';
import { restoreIdCookie } from '$lib/server/sessionCookies.js';
import { guestLoginPath } from '$lib/server/memberRoutes.js';
import { log, requestId } from '$lib/server/log.js';
import { startMailQueue } from '$lib/server/mailer.js';
import { csrfRejection } from '$lib/server/csrf.js';
import { CSP_REPORT_ONLY } from '$lib/server/csp.js';
import { buildSeoFallbacks } from '$lib/server/seoFallback.js';
import { CODES, LOCALE_INFO, ogLocaleOf } from '$lib/i18n/locales.js';
import { dirOf } from '$lib/translations/dir.js';
import { ugcSeo } from '$lib/server/seo/ugcIndex.js';
import { SITE } from '$lib/seo/shareMeta.js';
import { localizeLinks } from '$lib/i18n/href.js';
import { allowedCorsOrigins } from '$lib/server/corsOrigins.js';
import { dev } from '$app/env';
import { guessCurrency } from '$lib/money/guess.js';
import { flashCookieHeader } from '$lib/analytics/flash.js';
import { normalizeCode } from '$lib/money/currencies.js';
import { manifestHref } from '$lib/server/pwa/manifest';
import { contentReportsOpen } from '$lib/server/report/open';
import { refreshHeld } from '$lib/server/discovery/held';
import { withPublishScan } from '$lib/server/report/published';
import {
  SUPPORTED_LANGS,
  LOCALE_PATHS,
  getLanguage
} from '$lib/server/siteLang.js';
import {
  DEFAULT_THEME,
  THEME_COOKIE,
  THEME_COOKIE_MAX_AGE,
  THEME_PARAM,
  normalizeTheme
} from '$lib/theme/themeParam.js';

// The dev server gets a fresh `fetch` from SvelteKit on every reload, so what is
// already wrapped is remembered on the function: a flag on globalThis outlived
// it, and after one edit of a server file Strapi refused everything.
const WRAPPED = Symbol.for('1lev1.fetchWrapped');
const fetchIsBare = !(/** @type {any} */ (globalThis.fetch)[WRAPPED]);

// ── Strapi gate: stamp every server→Strapi request with a shared secret ─────
// tovmeod's nginx blocks requests without x-strapi-gate once the gate is
// closed (`strapi-gate close` on the VPS — see docs/done/PLAN_PROXY_SECURITY.md §10).
// Patching the global fetch here covers every call site (SSR loads, /api
// routes, actions) without touching them. No-op unless STRAPI_GATE_KEY is set.
const STRAPI_GATE_KEY = env.STRAPI_GATE_KEY || '';
if (STRAPI_GATE_KEY && fetchIsBare) {
  // STRAPI_URL covers the runtime address (strapi-green on the api container);
  // env.VITE_URL covers code paths still building URLs off the public tovmeod
  // address. Both get stamped — an extra header is harmless.
  const gateOrigins = new Set(
    [STRAPI_URL, env.VITE_URL]
      .filter(Boolean)
      .map((u) => {
        try { return new URL(u).origin; } catch { return null; }
      })
      .filter(Boolean)
  );
  const baseFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (input, init) => {
    try {
      const raw =
        typeof input === 'string' ? input : input instanceof URL ? input.href : input?.url;
      if (raw && gateOrigins.has(new URL(raw).origin)) {
        if (input instanceof Request && !init) {
          const headers = new Headers(input.headers);
          headers.set('x-strapi-gate', STRAPI_GATE_KEY);
          input = new Request(input, { headers });
        } else {
          init = { ...(init || {}) };
          const headers = new Headers(
            init.headers || (input instanceof Request ? input.headers : undefined)
          );
          headers.set('x-strapi-gate', STRAPI_GATE_KEY);
          init.headers = headers;
        }
      }
    } catch {
      // gating must never break a fetch — fall through with the original args
    }
    return baseFetch(input, init);
  };
}

// ── A read whose connection to Strapi was dropped is asked once more ────────
if (fetchIsBare) {
  globalThis.fetch = withReadRetry(
    globalThis.fetch.bind(globalThis),
    [STRAPI_URL, env.VITE_URL].flatMap((u) => (u && URL.canParse(u) ? [new URL(u).origin] : []))
  );
}

// ── Our own data engine, in shadow ──────────────────────────────────────────
// Strapi still answers everything; after it did, the engine that is to replace
// it is asked the same read and the two are compared (docs/inprogress/
// PLAN_OWN_DATA_LAYER.md §8). After the gate patch, so a re-check passes the gate.
if (shadowOn() && fetchIsBare) {
  globalThis.fetch = withShadow(globalThis.fetch.bind(globalThis), [
    STRAPI_GRAPHQL,
    ...(env.VITE_URL ? [`${env.VITE_URL.replace(/\/+$/, '')}/graphql`] : [])
  ]);
}

// With DATA_ENGINE=own that engine is the one that answers.
if (readsAreOurs() && fetchIsBare) {
  globalThis.fetch = withReads(globalThis.fetch.bind(globalThis), [
    STRAPI_GRAPHQL,
    ...(env.VITE_URL ? [`${env.VITE_URL.replace(/\/+$/, '')}/graphql`] : [])
  ]);
}

// ── Our own write door ──────────────────────────────────────────────────────
// With DATA_WRITES=own the site's mutations are done here, in one transaction with
// a line of who did what; with `shadow` they are tried here and taken back, and
// Strapi still does them (PLAN_OWN_DATA_LAYER §9). Unset: this is not here at all.
if (doorMode() !== 'strapi' && fetchIsBare) {
  globalThis.fetch = withDoor(globalThis.fetch.bind(globalThis), [
    STRAPI_GRAPHQL,
    ...(env.VITE_URL ? [`${env.VITE_URL.replace(/\/+$/, '')}/graphql`] : [])
  ]);
}

// ── What was just published is read by an AI ────────────────────────────────
// After the write and beside it ($lib/server/report/published). The outermost, so
// it hears of a write whichever of the two did it.
if (fetchIsBare) {
  globalThis.fetch = withPublishScan(globalThis.fetch.bind(globalThis), [
    STRAPI_GRAPHQL,
    ...(env.VITE_URL ? [`${env.VITE_URL.replace(/\/+$/, '')}/graphql`] : [])
  ]);
}

/** @type {any} */ (globalThis.fetch)[WRAPPED] = true;

// The frontend origins allowed to call /api/* cross-origin live in
// $lib/server/corsOrigins.js, shared with the GitHub connect flow.

// set() (not append) so a route with its own CORS headers (e.g. /api/chat)
// doesn't end up with duplicate values the browser rejects.
function applyCorsHeaders(headers, origin, request) {
  headers.set('Access-Control-Allow-Origin', origin);
  headers.set('Access-Control-Allow-Credentials', 'true');
  headers.append('Vary', 'Origin');
  // Read by an error report, which names the server's lines of the failed call.
  headers.append('Access-Control-Expose-Headers', 'x-request-id');
  if (request.method === 'OPTIONS') {
    headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    headers.set(
      'Access-Control-Allow-Headers',
      request.headers.get('access-control-request-headers') || 'Content-Type'
    );
    headers.set('Access-Control-Max-Age', '86400');
  }
}

/**
 * Route the server's own `/api/*` calls and prove they are server-originated.
 *
 * Three things happen here, all only for same-origin `/api/*`:
 *
 * 1. **Re-point at the API instance.** When `SSR_API_BASE` is set (the page
 *    replicas), a load's relative `/api/send` is sent to the API instance
 *    instead of being served in-process. That is what keeps Strapi out of
 *    reach of everything except that instance — see $lib/server/ssrApiBase.js.
 *    Going cross-origin means SvelteKit stops forwarding the session cookie,
 *    so it is copied over explicitly; the proxy resolves the caller from it
 *    exactly as it does for a browser request.
 * 2. **Stamp the internal secret.** Browser fetches never reach this hook, so
 *    the header cannot be forged by a client. This is what lets /api/send and
 *    /api/action trust a request's `isSer` flag.
 * 3. **Name the visitor.** The API instance sees this server's address, so the
 *    visitor's goes along in X-Forwarded-For; without it every page render
 *    shares one per-address limit there ($lib/server/clientAddress).
 *
 * @type {import('@sveltejs/kit/hooks').HandleFetch}
 */
export async function handleFetch({ event, request, fetch }) {
	try {
		const url = new URL(request.url);
		if (url.origin === event.url.origin && url.pathname.startsWith('/api/')) {
			const rewritten = rewriteToApiBase(url, event.url, ssrApiBase());
			if (rewritten) {
				request = new Request(rewritten, request);
				const cookie = event.request.headers.get('cookie');
				if (cookie) request.headers.set('cookie', cookie);
			}
			request.headers.set(INTERNAL_HEADER, getInternalSecret());
			const visitor = clientAddressOf(event);
			if (visitor) request.headers.set('x-forwarded-for', visitor);
			// A sign-in is listed to its member by the browser it was made from.
			const agent = event.request.headers.get('user-agent');
			if (agent) request.headers.set('user-agent', agent);
			// The call shares the id of the request it serves, so both are one search in the log.
			if (event.locals?.reqId) request.headers.set('x-request-id', event.locals.reqId);
		}
	} catch (e) {
		log.error('handleFetch: failed to route the internal API call', { err: e });
	}
	return fetch(request);
}

/*Sentry.init({
  dsn: 'https://880ab60c73ec06407ad3339ce31714a0@o4503949749321728.ingest.sentry.io/4506774069641216',
  tracesSampleRate: 1.0
});*/
//import { handleErrorWithSentry } from '@sentry/sveltekit';
/*
const myErrorHandler = ({ error, event }) => {
  console.error('An error occurred on the server side:', error, event);
};
*/
// export const handleError = handleErrorWithSentry(myErrorHandler);
// or alternatively, if you don't have a custom error handler:
// export const handleError = handleErrorWithSentry();

/* Site-wide <title>/description fallbacks, one per locale.
 *
 * They are the homepage's own title and description (`home.meta` in each
 * locale's home.json), read from the same JSON so the two cannot drift apart:
 * they used to be a second hand-kept copy here that had already diverged. The
 * story they tell is one circle with two ways in - a customer's request or a
 * founder's dream - turning into a rikma that decides by consent, the
 * customer included, and splits profit by contribution. The old copy sold
 * the "worldwide consensus for freedom and security" declaration, which now
 * lives on its own site (agreement.1lev1.com); keep that out of this app's
 * metadata.
 *
 * Only pages that declare no <title> of their own fall back to these - see the
 * placement note in app.html. Titles are kept near 50-70 characters and
 * descriptions near 110-170, which is what search results actually render.
 */
const homeJson = /** @type {Record<string, { meta: { title: string, description: string } }>} */ (
  import.meta.glob('/src/lib/translations/*/home.json', { eager: true, import: 'default' })
);
/** @type {Record<string, { title: string, description: string }>} */
const homeMeta = Object.fromEntries(
  CODES.map((l) => [l, homeJson[`/src/lib/translations/${l}/home.json`].meta])
);
/** @type {Record<string, string>} */
const desc = Object.fromEntries(Object.entries(homeMeta).map(([l, m]) => [l, m.description]));
/** @type {Record<string, string>} */
const title = Object.fromEntries(Object.entries(homeMeta).map(([l, m]) => [l, m.title]));

// Public address of the site, used to build og:url. Not derived from
// event.url.origin: behind the proxy that is an internal host.
const SITE_ORIGIN = SITE;
// The share-card image for pages that declare none of their own: the home
// page's card (1200×630, /api/og/site/home.png) in the response's language.
// It replaced a 512px square logo, which WhatsApp drew as a small thumbnail.
const siteShareImage = (/** @type {string} */ lang) =>
  `${SITE_ORIGIN}/api/og/site/home.png${lang && lang !== 'he' ? `?lang=${lang}` : ''}`;

/** `content-language` per locale — the registry's region tag. */
const cl = Object.fromEntries(CODES.map((l) => [l, LOCALE_INFO[l].bcp47]));
/** schema.org `inLanguage` of the site as a whole: every language it is written in. */
const IN_LANGUAGES = JSON.stringify([...CODES]);

// Language resolution lives in its own pure module (PLAN_EN_READINESS stage
// 5.3). The old `accept-language.includes('he')` test matched the "he" in
// `en-US,en;q=0.9,he;q=0.8` and served Hebrew, and gave an `ar`/`ru`/`es`
// browser English instead of its own language. `getLanguage` now parses the
// header by q-order against the six supported locales, and `siteLang.test.js`
// holds that precedence down.
// Appearance is two cookies: `theme` (personal|business) and `mode`
// (light|dark|system). Both are user-writable, so both are validated here
// before they reach the markup. `system` cannot be resolved server-side — the
// OS preference is not in the request — so it renders without `dark` and the
// inline script in app.html corrects it before first paint.
//
// `?theme=` overrides the cookie and is then written to it ("pinned"), which is
// what makes a shared link like `…/?theme=professional` show the clean business
// identity for the whole visit and not just the landing page. The spelling
// table is shared with the client store — see $lib/theme/themeParam.js.

/**
 * @param {import('@sveltejs/kit').RequestEvent} event
 * @returns {{ theme: import('$lib/theme/themeParam.js').ThemeName, pinned: boolean }}
 */
function resolveTheme(event) {
  const fromUrl = normalizeTheme(event.url.searchParams.get(THEME_PARAM));
  return {
    theme: fromUrl ?? normalizeTheme(event.cookies.get(THEME_COOKIE)) ?? DEFAULT_THEME,
    pinned: fromUrl !== undefined
  };
}

/**
 * @param {import('@sveltejs/kit').RequestEvent} event
 * @param {string} theme
 */
function getThemeClass(event, theme) {
  return event.cookies.get('mode') === 'dark' ? `${theme} dark` : theme;
}

// Baseline security headers applied to every response. Pages also carry a
// Content-Security-Policy in report-only ($lib/server/csp.js): it blocks nothing,
// and its reports are what the enforced one will be written from.
function applySecurityHeaders(response, isSecure) {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  // microphone: this site's own pages only — dictation in the concierge and
  // talking on the rikma's page. With `()` the browser refuses before it even
  // asks the member. A framed plugin still gets none.
  response.headers.set('Permissions-Policy', 'geolocation=(self), microphone=(self), camera=()');
  if (isSecure) {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  return response;
}

// Requests we deliberately never log: the Docker HEALTHCHECK hits /api/health
// every 30s (≈2.9k lines/day of nothing) and the immutable build assets are
// served by the same node process on the VPS.
const LOG_SKIP = /^\/(api\/health|_app\/immutable|favicon|robots\.txt|sw\.js)/;

/**
 * Request logging + correlation id, wrapped around the real hook below.
 *
 * One JSON line per request — method, path, status, duration, uid — which is
 * what makes the VPS containers queryable in Axiom (`vector.toml` parses these
 * lines into fields). `x-request-id` is taken from the incoming request when
 * present, so a call that starts on a page replica and lands on
 * the API instance is one id end to end; it is echoed back on the response so a
 * user can quote it from devtools.
 *
 * @type {import('@sveltejs/kit/hooks').Handle}
 */
export async function handle({ event, resolve }) {
  // Kit's built-in CSRF check is off (kit.config.js) so this one can exempt
  // /oauth/token. Like kit's, it does not run under vite dev.
  if (!dev) {
    const forbidden = csrfRejection(event.request, event.url);
    if (forbidden) return forbidden;
  }

  const reqId = requestId(event.request);
  event.locals.reqId = reqId;
  event.locals.log = log.child({ reqId });

  const quiet = LOG_SKIP.test(event.url.pathname);
  const started = Date.now();
  try {
    // Whom a write of this request is recorded for ($lib/dataLayer/audit).
    const from = { via: event.route?.id ?? null, request: reqId, fetch: event.fetch, user: () => event.locals.uid || null };
    const response = await acting(from, () => handleRequest({ event, resolve }));
    try {
      response.headers.set('x-request-id', reqId);
    } catch {
      // immutable headers (rare, e.g. a cached Response) — not worth failing
    }
    if (!quiet) {
      const status = response.status;
      const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
      event.locals.log[level]('request', {
        method: event.request.method,
        path: event.url.pathname,
        route: event.route?.id ?? null,
        status,
        dur: Date.now() - started,
        uid: event.locals.uid || null,
        lang: event.locals.lang,
        ip: clientIp(event),
        ua: event.request.headers.get('user-agent')?.slice(0, 160) ?? null
      });
    }
    return response;
  } catch (err) {
    // A redirect thrown before the page ran is an answer, not a failure.
    if (isRedirect(err)) throw err;
    // handleError() reports the error itself; this line is what ties it to a
    // request that produced no response at all.
    event.locals.log.error('request failed', {
      method: event.request.method,
      path: event.url.pathname,
      dur: Date.now() - started,
      uid: event.locals.uid || null,
      err
    });
    throw err;
  }
}

/** @param {import('@sveltejs/kit').RequestEvent} event */
function clientIp(event) {
  // An unknown address is null in the log line, never an error.
  return clientAddressOf(event) || null;
}

/**
 * What was held back after a report is asked about in the middle of listings, so the list is
 * brought up to date here, before the page is made (PLAN_REPORTS §6.2). Not asked for at all
 * while content reports are switched off.
 * @param {number} start
 */
async function heldRows(start) {
  const { strapiClient } = await import('$lib/server/actions/index.js');
  return (await strapiClient.execute('contentReportsHeld', { start }))?.data?.contentReports?.data ?? [];
}

/** @type {import('@sveltejs/kit/hooks').Handle} */
async function handleRequest({ event, resolve }) {
  if (contentReportsOpen() && !LOG_SKIP.test(event.url.pathname)) await refreshHeld(heldRows);

  // Per request, never module state: the page's own loaders make internal
  // `/api/send` requests through this same hook while it renders, and a shared
  // `lang` was overwritten by theirs before transformPageChunk read it - the
  // text came out English under `<html lang="he" dir="rtl">` (PLAN_LTR_LAYOUT §0).
  const lang = getLanguage(event);

  event.locals.lang = /** @type {import('$lib/i18n/locales.js').Locale} */ (lang);
  // `?lang=` is a choice, so it outlives the page it was made on: a reader who
  // lands on `/why?lang=fr` from a search result and clicks any link used to
  // fall back to Hebrew, because no internal link carries the parameter and
  // nothing remembered it (PLAN_MULTILINGUAL_SEO S0.1). Same cookie, path and
  // readability as `pickLang` writes, so the two cannot disagree.
  const chosenLang = event.url.searchParams.get('lang');
  if (
    chosenLang &&
    SUPPORTED_LANGS.includes(chosenLang) &&
    event.request.method === 'GET' &&
    !event.url.pathname.startsWith('/api/') &&
    event.cookies.get('lang') !== chosenLang
  ) {
    event.cookies.set('lang', chosenLang, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      httpOnly: false,
      sameSite: 'lax'
    });
  }
  event.locals.userAgent = event.request.headers.get('accept-language');
  // The reader's display currency (PLAN_MULTI_CURRENCY D-C9): their own choice
  // from the cookie, else a guess from the region in Accept-Language.
  const chosenCurrency = normalizeCode(event.cookies.get('currency'));
  event.locals.currency = chosenCurrency ?? guessCurrency(event.locals.userAgent);
  event.locals.currencyChosen = chosenCurrency !== null;
  event.locals.isDesktop = event.request.headers.get('sec-ch-ua-mobile') === '?0';
  // An expired cookie is worse than no cookie: it makes every layer below
  // believe there is a session and then fail. Downgrade to guest and wipe it.
  const rawTok = event.cookies.get('jwt') || false;
  const sessionExpired = rawTok !== false && isExpiredJwt(rawTok);
  if (sessionExpired) clearStaleAuthCookies(event);

  event.locals.sessionExpired = sessionExpired;
  event.locals.tok = sessionExpired ? false : rawTok;
  // The `id` and `un` cookies are written httpOnly:false for the UI and are
  // therefore attacker-controlled — the gate is public, so `curl` can assert
  // any pair it likes. The identity below comes from the signed token instead;
  // see src/lib/server/identity.js. Everything downstream (45 reads of
  // locals.uid, /api/send, /api/action) inherits the fix from this one line.
  const identity = sessionExpired ? null : await resolveEventIdentity(event);
  event.locals.uid = identity?.id || false;
  event.locals.un = identity?.username || false;
  if (identity?.id && event.request.method === 'GET' && !event.url.pathname.startsWith('/api/')) {
    restoreIdCookie(event.cookies, event.url, identity.id);
  }
  event.locals.email = event.cookies.get('email') || false;
  const isSecure = event.url.protocol === 'https:';

  // Resolved before the redirects below, because several of them (a member
  // landing on `/?theme=business`, a logged-out visitor bounced off /lev) drop
  // the query string — without pinning here the shared link would be forgotten
  // at the very first hop.
  const appearance = resolveTheme(event);
  event.locals.theme = appearance.theme;
  if (appearance.pinned) {
    // httpOnly:false — the appearance menu and the anti-flash script in
    // app.html both read this through document.cookie. `secure` follows the
    // protocol rather than SvelteKit's default, which would mark the cookie
    // Secure on the http dev host and have the browser drop it.
    event.cookies.set(THEME_COOKIE, appearance.theme, {
      path: '/',
      maxAge: THEME_COOKIE_MAX_AGE,
      httpOnly: false,
      sameSite: 'lax',
      secure: isSecure
    });
  }
  /* SvelteKit only flushes `cookies.set()` onto responses that came out of
     `resolve()`, so every hand-built Response below goes through this. */
  const pinTheme = (/** @type {Response} */ response) => {
    if (appearance.pinned) {
      response.headers.append(
        'set-cookie',
        `${THEME_COOKIE}=${appearance.theme}; Path=/; Max-Age=${THEME_COOKIE_MAX_AGE}; SameSite=Lax${
          isSecure ? '; Secure' : ''
        }`
      );
    }
    return response;
  };
  // /he, /en and /ar rendered a byte-identical copy of the homepage, and /ru
  // and /es 404'd. They are not part of the locale scheme the rest of the site
  // agrees on - app.html's hreflang table and the sitemap both say a locale is
  // `?lang=`, and the bare path is Hebrew - so they were three more addresses
  // serving "/" and two dead ends. 301 (not 303) so the redirect is permanent
  // and whatever links point at them consolidate onto the canonical address.
  if (LOCALE_PATHS.has(event.url.pathname)) {
    event.cookies.set('lang', lang, { path: '/' });
    return pinTheme(new Response('Redirect', {
      status: 301,
      headers: { Location: lang === 'he' ? '/' : `/?lang=${lang}` }
    }));
  }

  // Redirect logic based on authentication
  if (event.url.pathname === '/convention' || event.url.pathname === '/aitifaqia') {
    // Old addresses of the signup. Keep the query: `?intent=concierge` /
    // `?invite=` have to reach its load.
    return pinTheme(new Response('Redirect', {
      status: 303,
      headers: { Location: `/signup${event.url.search}` }
    }));
  }

  // /hascama?ref=true&id=...&con=...&un=...&em=...&lang=...  ← sister-site referral
  if (event.url.pathname === '/hascama' && event.url.searchParams.get('ref') === 'true') {
    const p = event.url.searchParams;
    const oneYear = new Date();
    oneYear.setFullYear(oneYear.getFullYear() + 1);
    const exp = oneYear.toUTCString();

    const headers = new Headers({ Location: '/signup' });
    // Shared with the sister sub-domains (consensus.1lev1.com recognizes an
    // agreement signatory by `fpval`), but only when really on 1lev1.com — on
    // a preview host that domain would void the cookie. Same rule as
    // signupCookieOptions.
    const host = event.url.hostname;
    const domainAttr = host === '1lev1.com' || host.endsWith('.1lev1.com') ? '; Domain=.1lev1.com' : '';
    const secureAttr = event.url.protocol === 'https:' ? '; Secure' : '';
    const setCookie = (name, value) => {
      if (value == null || value === '') return;
      headers.append('Set-Cookie', `${name}=${encodeURIComponent(value)}; Path=/; Expires=${exp}; SameSite=Lax${domainAttr}${secureAttr}`);
    };

    const em = p.get('em');
    const un = p.get('un');
    const id = p.get('id');
    const con = p.get('con');
    const refLang = p.get('lang');

    if (refLang && SUPPORTED_LANGS.includes(refLang)) setCookie('lang', refLang);
    if (em) setCookie('email', em);
    if (un) setCookie('un', un);
    if (id) setCookie('fpval', id);
    if (con) {
      setCookie('contriesi', con);
      // The name /signup's load and action read the countries from.
      setCookie('country', con);
    }

    // The same values in the URL, for a browser that drops these cookies:
    // /signup's load seats them again.
    if (id && /^\d{1,12}$/.test(id)) {
      const handoff = new URLSearchParams({ fp: id });
      if (un) handoff.set('un', un);
      if (con) handoff.set('con', con);
      headers.set('Location', `/signup?${handoff}`);
    }

    // The funnel's count of "signed there, came back" (PLAN_CONVERSION_FUNNEL
    // M1). No page renders on the way, so /signup's load sends it (flash.js).
    const flash = flashCookieHeader('agreement_back_signed', event.url);
    if (flash) headers.append('Set-Cookie', flash);

    return pinTheme(new Response('Redirect', { status: 303, headers }));
  }
  // A signed-in member on `/` is sent to their home by its own load
  // (routes/+page.server.js, PLAN_ONE_HOME stage 1).
  if (event.url.pathname.startsWith('/lev') && !event.locals.tok) {
    // A member whose session just expired is not an anonymous visitor: send
    // them to /login with a way back, instead of dumping them on the homepage.
    const back = event.url.pathname.replace(/^\//, '') + event.url.search;
    return pinTheme(new Response('Redirect', {
      status: 303,
      headers: {
        Location: sessionExpired ? `/login?from=${encodeURIComponent(back)}&expired=1` : '/'
      }
    }));
  } else if (event.url.pathname.startsWith('/api')) {
    const origin = event.request.headers.get('origin');
    // /api/webmcp acts with the session cookie for the page's own agent; a
    // credentialed CORS answer would hand it to every allowed origin (PLAN_WEBMCP §3.3).
    const corsAllowed =
      origin &&
      !event.url.pathname.startsWith('/api/webmcp') &&
      allowedCorsOrigins().includes(origin.replace(/\/+$/, ''));

    // Answer preflights here — API routes don't declare OPTIONS handlers.
    if (corsAllowed && event.request.method === 'OPTIONS') {
      const preflight = new Response(null, { status: 204 });
      applyCorsHeaders(preflight.headers, origin, event.request);
      return applySecurityHeaders(preflight, isSecure);
    }

    const response = applySecurityHeaders(await resolve(event), isSecure);
    if (corsAllowed) applyCorsHeaders(response.headers, origin, event.request);
    return response;
  }

  // Thrown, not built by hand: kit then answers a client-side navigation in its
  // own format, and keeps the cookies set above.
  const signIn = guestLoginPath({
    routeId: event.route?.id,
    tok: event.locals.tok,
    pathname: event.url.pathname,
    search: event.url.search
  });
  if (signIn) redirect(303, signIn);

  const themeClass = getThemeClass(event, appearance.theme);
  // og:url used to be the hardcoded homepage on every page, so every share of
  // an inner page resolved back to "/" . Build it from the request instead —
  // pathname only (percent-encoded, so it cannot break out of the attribute)
  // plus the locale marker, matching the hreflang table in app.html.
  // Built from the URL that was ASKED FOR, not from the language that was
  // resolved. Those differ whenever the language came from a header or a
  // cookie rather than from `?lang=`, and using the resolved one meant the
  // bare address never pointed at itself: `/no-boss` fetched with an English
  // header declared its canonical to be `/no-boss?lang=en`, while the
  // hreflang table on the same page named the bare address as both `he` and
  // `x-default`. A URL that disowns itself is dropped as a duplicate of the
  // variant it names - and the bare address is the one every link points at.
  const askedLang = event.url.searchParams.get('lang');
  const canonicalLang =
    askedLang && SUPPORTED_LANGS.includes(askedLang) ? askedLang : 'he';
  const canonical =
    `${SITE_ORIGIN}${event.url.pathname}` +
    (canonicalLang === 'he' ? '' : `?lang=${canonicalLang}`);
  // The alternates for THIS path, not for the homepage. app.html used to carry
  // them as six literal tags naming "/", so every inner page claimed its
  // translations lived at the homepage - the one signal that tells Google the
  // pages are the same page in another language. Same shape as the sitemap:
  // Hebrew is the bare address and doubles as x-default, the rest are `?lang=`.
  const hreflangTable = [...SUPPORTED_LANGS, 'x-default']
    .map((code) => {
      const l = code === 'x-default' ? 'he' : code;
      const href = `${SITE_ORIGIN}${event.url.pathname}` + (l === 'he' ? '' : `?lang=${l}`);
      return `    <link rel="alternate" hreflang="${code}" href="${href}" />`;
    })
    .join('\n');
  const validAskedLang = askedLang && SUPPORTED_LANGS.includes(askedLang) ? askedLang : null;
  // A member-written page (a wish, a mission, a rikma) gets no alternates and
  // its untranslated `?lang=` variants are noindex - see ugcIndex.js. Decided
  // inside transformPageChunk, because the loader that knows whether the
  // cache held a translation has run by then and not before.
  const seoHead = () => {
    const ugc = ugcSeo({
      routeId: event.route?.id,
      askedLang: validAskedLang,
      translated: event.locals.ugcTranslated === true
    });
    return (
      (ugc.hreflang ? hreflangTable : '') +
      (ugc.noindex ? '\n    <meta name="robots" content="noindex, follow" />' : '')
    );
  };
  // og:locale is the language of this response; the alternates are the
  // others, so a share card knows which language it is in.
  const ogLocale =
    `<meta property="og:locale" content="${ogLocaleOf(lang)}" />\n` +
    CODES.filter((l) => l !== lang)
      .map((l) => `    <meta property="og:locale:alternate" content="${ogLocaleOf(l)}" />`)
      .join('\n');
  const response = await resolve(event, {
    // replaceAll, not replace: app.html reuses `%xtitle%` for both og:title and
    // twitter:title, and `replace` would have left the second one rendering the
    // literal placeholder into the share card.
    transformPageChunk: ({ html }) =>
      // Internal links keep `?lang=` on a language variant, so a crawler
      // that follows them stays in that language (href.js). The bare
      // address is left alone: Hebrew needs no marker.
      localizeLinks(html, validAskedLang)
        // Only over https. As a literal tag in app.html it also fired on the
        // http dev origin, where it upgraded every module/asset request to
        // https://dev.1lev1.com:5173 — a port that speaks plain http — so the
        // page shipped its SSR markup and then never hydrated
        // (ERR_BLOCKED_BY_CLIENT on entry.js). localhost is exempt from the
        // upgrade by spec, which is why only the dev.1lev1.com alias used for
        // cross-subdomain cookie testing (PLAN_PROXY_SECURITY §9) ever hit it.
        .replaceAll(
          '%upgradeInsecure%',
          isSecure
            ? '<meta http-equiv="Content-Security-Policy" content="upgrade-insecure-requests">'
            : ''
        )
        // Before the others: it reads the page's own head (everything above
        // the slot) to emit only what the page left undeclared.
        .replace('%seoFallback%', (_m, offset, whole) =>
          buildSeoFallbacks(whole.slice(0, offset), {
            title: title[lang],
            desc: desc[lang],
            canonical,
            image: siteShareImage(lang)
          })
        )
        .replaceAll('%themeclass%', themeClass)
        .replaceAll('%lang%', lang)
        // The page's direction comes from here and nowhere else — `body` used
        // to carry `direction: rtl` for every locale, so English forms that
        // never declared `dir` laid out right-to-left (PLAN_LTR_LAYOUT §0).
        .replaceAll('%dir%', dirOf(lang))
        .replaceAll('%canonical%', canonical)
        .replaceAll('%hreflang%', seoHead)
        .replaceAll('%ogLocale%', ogLocale)
        .replaceAll('%inLanguages%', IN_LANGUAGES)
        .replaceAll('%xtitle%', title[lang])
        .replaceAll('%title%', title[lang])
        .replaceAll('%desc%', desc[lang])
        .replaceAll('%xdes%', desc[lang])
        .replaceAll('%desci%', desc[lang])
        .replaceAll('%cl%', cl[lang])
        .replaceAll('%manifest%', manifestHref(lang))
  });
  // Without `?lang=` the same address answers in the reader's language, picked
  // from the cookie or Accept-Language. Say so, or a shared cache hands the
  // first reader's language to everyone after them.
  const isPage = (response.headers.get('content-type') ?? '').includes('text/html');
  if (!validAskedLang && isPage) {
    response.headers.append('Vary', 'Cookie, Accept-Language');
  }
  if (isPage && !dev) response.headers.set('Content-Security-Policy-Report-Only', CSP_REPORT_ONLY);
  return applySecurityHeaders(response, isSecure);
}

/**
 * Every uncaught server error used to reach the browser as a bare
 * `500 · Internal Error` — no cause, no way out. Classify it instead: an
 * auth-shaped failure (expired/misaligned token, 401/403 from the proxy) is
 * labelled `code:'auth'` so the error screen can offer sign-in/sign-up, and the
 * failing address rides along so the visitor can be returned to it afterwards.
 *
 * The raw message is logged, never localized here — the screen renders text
 * with `$t()` from the `auth` namespace.
 *
 * An error our own code threw with `error(…)` (`kind: 'app'`) is an answer, not a
 * failure: it already says what the screen needs, so it passes through unlogged.
 *
 * @type {import('@sveltejs/kit/hooks').HandleServerError}
 */
export function handleError({ kind, error, event }) {
  if (kind === 'app') return error;

  // Kit's own errors (a 404, a 405) carry a status; anything else that got here is a 500.
  const status = kind === 'unknown' ? 500 : error.status;
  const raw = kind === 'unknown' ? (error instanceof Error ? error.message : String(error ?? '')) : error.message;
  const isAuth =
    status === 401 ||
    status === 403 ||
    /unauthorized|invalid token|forbidden|jwt|\b401\b|\b403\b/i.test(raw);

  (event.locals?.log ?? log).error('server error', {
    status,
    method: event.request.method,
    path: event.url.pathname,
    code: isAuth ? 'auth' : 'server',
    uid: event.locals?.uid || null,
    err: error instanceof Error ? error : raw
  });

  // `status` and `message` are left out: kit fills in its own safe ones.
  return {
    code: isAuth ? 'auth' : 'server',
    // Where the visitor was trying to go, for the "sign in and come back" link.
    from: event.url.pathname.replace(/^\//, '') + event.url.search,
    // A session that expired mid-request is the likeliest cause of an auth error.
    sessionExpired: event.locals?.sessionExpired === true
  };
}

/** Once, when the server starts. */
export function init() {
  startMailQueue();
}

// Uncomment if using Sentry
// export const handle = sequence(Sentry.sentryHandle(), handle);
