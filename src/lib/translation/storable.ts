/**
 * What Strapi can *store*, which is not always what the site *renders*.
 *
 * The site renders nine locales (`$lib/translations/routes.js`). Two backend
 * fields hold a locale as a GraphQL enum, and an enum rejects an unknown member
 * for the whole request rather than for one field:
 *
 * - `text-translation.srcLang` / `tgtLang` (the UGC cache, PLAN_UGC_TRANSLATION)
 *   — `Enum_Texttranslation_Srclang` / `Enum_Texttranslation_Tgtlang`;
 * - `User.lang` — `Enum_Userspermissionsuser_Lang`.
 *
 * A locale missing from these lists renders on the site, but reads members'
 * text as the author wrote it (the surface reads as off, exactly as when the
 * feature is disabled), the cache never buys a row it cannot keep, and a
 * profile save leaves `lang` untouched while the `lang` cookie carries it.
 * `zh` was such a locale until both enums gained it (2026-12-07); `fr` was
 * one on the cache side until `text-translation` gained it (2026-12-09).
 * `hi` went into all three enums together with the site (2026-12-18), and so did
 * `ja` (2026-12-31).
 *
 * The lists below are the `cache` / `profile` flags of the registry
 * (`$lib/i18n/locales.js`) and mirror the generated enums; `storable.test.ts`
 * holds them equal. A new site locale goes into the backend enums first, then
 * `npm run types:update`, then its flags turn `true` — the test fails in between.
 */
import type { Locale } from './types.js';
import { LOCALES } from '$lib/translations/routes.js';
import { CODES, LOCALE_INFO } from '$lib/i18n/locales.js';

/** Locales the `text-translation` cache can hold, as source and as target. */
export const CACHE_LOCALES: readonly Locale[] = CODES.filter((c) => LOCALE_INFO[c].cache);

export const isCacheLocale = (v: unknown): v is Locale => CACHE_LOCALES.includes(v as Locale);

/** Site locales `User.lang` accepts. */
export const PROFILE_LANGS: readonly string[] = CODES.filter((c) => LOCALE_INFO[c].profile);

/**
 * The language a member's profile should be read as, given the one this device
 * shows. A device showing a site locale `User.lang` cannot hold chose it
 * here, after anything the profile says — the saved value is the older answer,
 * not a preference to restore. Without this, /me would switch a Chinese reader
 * back to whatever they saved before, on every visit, and /me/settings would
 * show that older language as their choice.
 */
export function profileLangFor(saved: string | null | undefined, shown: string | null | undefined) {
  if (shown && (LOCALES as string[]).includes(shown) && !PROFILE_LANGS.includes(shown)) return shown;
  return saved || null;
}
