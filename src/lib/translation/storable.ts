/**
 * What Strapi can *store*, which is not always what the site *renders*.
 *
 * The site renders six locales (`$lib/translations/routes.js`). Two backend
 * fields hold a locale as a GraphQL enum, and an enum rejects an unknown member
 * for the whole request rather than for one field:
 *
 * - `text-translation.srcLang` / `tgtLang` (the UGC cache, PLAN_UGC_TRANSLATION)
 *   — `Enum_Texttranslation_Srclang` / `Enum_Texttranslation_Tgtlang`;
 * - `User.lang` — `Enum_Userspermissionsuser_Lang`.
 *
 * `zh` is not in either yet. Until it is, a Chinese reader sees members' text
 * as the author wrote it (the surface reads as off, exactly as when the
 * feature is disabled), the cache never buys a row it cannot keep, and a
 * profile save leaves `lang` untouched while the `lang` cookie carries `zh`.
 *
 * The lists below mirror the generated enums; `storable.test.ts` holds them
 * equal. Adding `zh` on the backend and running `npm run types:update` makes
 * that test fail until `zh` is added here — which is the whole switch.
 */
import type { Locale } from './types.js';
import { LOCALES } from '$lib/translations/routes.js';

/** Locales the `text-translation` cache can hold, as source and as target. */
export const CACHE_LOCALES: readonly Locale[] = ['he', 'en', 'ar', 'ru', 'es'];

export const isCacheLocale = (v: unknown): v is Locale => CACHE_LOCALES.includes(v as Locale);

/**
 * Site locales `User.lang` accepts. The enum also has `fr`, which the site has
 * no translations for, so it is not offered.
 */
export const PROFILE_LANGS: readonly string[] = ['ar', 'en', 'es', 'he', 'ru'];

/**
 * The language a member's profile should be read as, given the one this device
 * shows. A device showing a site locale `User.lang` cannot hold (`zh`) chose it
 * here, after anything the profile says — the saved value is the older answer,
 * not a preference to restore. Without this, /me would switch a Chinese reader
 * back to whatever they saved before, on every visit, and /me/settings would
 * show that older language as their choice.
 */
export function profileLangFor(saved: string | null | undefined, shown: string | null | undefined) {
  if (shown && (LOCALES as string[]).includes(shown) && !PROFILE_LANGS.includes(shown)) return shown;
  return saved || null;
}
