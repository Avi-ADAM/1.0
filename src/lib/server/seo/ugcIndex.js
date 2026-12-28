/**
 * Which language variants of a member-written page may be indexed
 * (docs/inprogress/PLAN_MULTILINGUAL_SEO.md, S0.3).
 *
 * Every page answers at `/x` (Hebrew chrome) and `/x?lang=fr` (French chrome).
 * For the site's own pages that is a real translation. For a page whose body is
 * what a member wrote — a wish, a mission, a rikma — the `?lang=fr` variant is
 * the same Hebrew (or English…) text inside French buttons unless the UGC cache
 * actually holds a French translation of it. Declaring that variant as "the
 * French page" in hreflang, at scale, is a duplicate-content signal, and Google
 * drops hreflang pairs it does not believe.
 *
 * So on these routes:
 * - no hreflang table at all — which variants are real differs per entity and
 *   per locale, and the honest table cannot be known without asking the cache
 *   for every locale on every render;
 * - the bare address is indexed as before;
 * - a `?lang=xx` variant is indexed only when its loader found a real
 *   translation (`markTranslated`), otherwise `noindex, follow` — the address
 *   still works for people, it just does not compete with the original.
 *
 * Pure apart from writing one flag onto `locals`, so it is unit-tested.
 */

import { isRealTranslation } from '$lib/translation/hits.js';

/** Route ids whose body is member-written. Checked against `event.route.id`. */
export const UGC_ROUTES = [
    /^\/\(regandnon\)\/wish\/\[id\]/,
    /^\/\(regandnon\)\/maagad\/\[id\]/,
    /^\/\(regandnon\)\/availableMission\/\[id\]/,
    /^\/\(regandnon\)\/availiableResorce\/\[id\]/,
    /^\/\(regandnon\)\/gift\/\[id\]/,
    /^\/\(regandnon\)\/project\/\[id\]/,
    /^\/\(regandnon\)\/user\/\[id\]/,
    /^\/\(regandnon\)\/r\/\[slug\]/
];

/**
 * Documents written in one language on purpose, with no translation at all:
 * the agent guide (its audience is integrators, see its header), the terms of
 * service, and the Hebrew draft on what stays with the partners. A `?lang=fr`
 * variant of these is the same text in French chrome, so they get the same
 * treatment as untranslated member text: no alternates, and a language variant
 * is `noindex`.
 */
export const SINGLE_LANGUAGE_ROUTES = ['/guid/ai', '/terms', '/what-stays-with-you'];

/** @param {string | null | undefined} routeId */
export const isSingleLanguageRoute = (routeId) => !!routeId && SINGLE_LANGUAGE_ROUTES.includes(routeId);

/** @param {string | null | undefined} routeId */
export const isUgcRoute = (routeId) => !!routeId && UGC_ROUTES.some((re) => re.test(routeId));

/**
 * Record that this render shows the reader a real translation of the page's
 * member-written text. Call it from the loader with what `translateSurface`
 * returned.
 *
 * @param {Record<string, any>} locals
 * @param {{ hits?: Record<string, any> } | null | undefined} payload
 */
export function markTranslated(locals, payload) {
    const hits = payload?.hits ? Object.values(payload.hits) : [];
    if (hits.some((h) => isRealTranslation(h))) locals.ugcTranslated = true;
}

/**
 * @param {{ routeId: string | null | undefined, askedLang: string | null, translated: boolean }} p
 *   `askedLang` is the validated `?lang=` of the URL, or null for the bare address.
 * @returns {{ hreflang: boolean, noindex: boolean }}
 */
export function ugcSeo({ routeId, askedLang, translated }) {
    const variant = !!askedLang && askedLang !== 'he';
    if (isSingleLanguageRoute(routeId)) return { hreflang: false, noindex: variant };
    if (!isUgcRoute(routeId)) return { hreflang: true, noindex: false };
    return { hreflang: false, noindex: variant && !translated };
}
