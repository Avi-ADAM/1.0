/**
 * The one list of the site's languages (docs/inprogress/PLAN_MULTILINGUAL_SEO.md, L0).
 *
 * Every other list of locales is derived from this file: the loader table
 * (`translations/routes.js`), request language (`server/siteLang.js`), the
 * sitemap and hreflang, `<html dir>`, the language switcher, the money and date
 * formats, what Strapi can store (`translation/storable.ts`) and the
 * recipient-language maps of mails, notices, agents and MCP.
 *
 * Adding a language: add its code to `CODES` and a row to `LOCALE_INFO` — the
 * type of `LOCALE_INFO` refuses one without the other — then follow
 * docs/HOWTO_ADD_LOCALE.md. `npm run check` then points at every recipient map
 * typed `Record<Locale, …>` that lacks the new code, and `npm run
 * check:locales` at a hand-written list that slipped back in.
 *
 * Plain JS with no imports, so node scripts and the Vite build read the same
 * file.
 */

/** Every locale the site renders, in the order the switcher shows them. */
export const CODES = /** @type {const} */ (['he', 'en', 'ar', 'ru', 'es', 'fr', 'zh', 'hi', 'ja']);

/** @typedef {(typeof CODES)[number]} Locale */

/**
 * @typedef {object} LocaleInfo
 * @property {string} native   The language's own name ("Français") — the switcher's menu, /me/settings.
 * @property {string} label    The switcher's short button ("FR", "עב", "中").
 * @property {'rtl'|'ltr'} dir Writing direction. Only `he`/`ar` read right-to-left today.
 * @property {string} bcp47    Region tag: `content-language`, `og:locale` (as `xx_YY`).
 * @property {string} intl     Locale handed to `Intl.NumberFormat` / `DateTimeFormat`.
 * @property {boolean} cache   Strapi's `text-translation.srcLang/tgtLang` enum holds it (the UGC cache).
 * @property {boolean} profile Strapi's `User.lang` enum holds it.
 */

/**
 * `cache` / `profile` mirror GraphQL enums: an enum rejects an unknown member
 * for the whole request, so a new locale stays `false` here until 1.0b's
 * schema has it and `npm run types:update` ran. `storable.test.ts` holds both
 * flags equal to the generated enums.
 *
 * @type {Record<Locale, LocaleInfo>}
 */
export const LOCALE_INFO = {
    he: { native: 'עברית', label: 'עב', dir: 'rtl', bcp47: 'he-IL', intl: 'he-IL', cache: true, profile: true },
    en: { native: 'English', label: 'EN', dir: 'ltr', bcp47: 'en-GB', intl: 'en-US', cache: true, profile: true },
    // Arabic keeps Western digits, as the rest of the site does.
    ar: { native: 'العربية', label: 'عر', dir: 'rtl', bcp47: 'ar-EG', intl: 'ar-u-nu-latn', cache: true, profile: true },
    ru: { native: 'Русский', label: 'RU', dir: 'ltr', bcp47: 'ru-RU', intl: 'ru-RU', cache: true, profile: true },
    es: { native: 'Español', label: 'ES', dir: 'ltr', bcp47: 'es-ES', intl: 'es-ES', cache: true, profile: true },
    fr: { native: 'Français', label: 'FR', dir: 'ltr', bcp47: 'fr-FR', intl: 'fr-FR', cache: true, profile: true },
    zh: { native: '中文', label: '中', dir: 'ltr', bcp47: 'zh-CN', intl: 'zh-CN', cache: true, profile: true },
    // Devanagari script; CLDR's default for hi is Latin digits, which the site keeps.
    hi: { native: 'हिन्दी', label: 'हि', dir: 'ltr', bcp47: 'hi-IN', intl: 'hi-IN', cache: true, profile: true },
    // Kanji and kana; the calendar and digits stay Western (ja-JP's defaults in Intl).
    ja: { native: '日本語', label: '日', dir: 'ltr', bcp47: 'ja-JP', intl: 'ja-JP', cache: true, profile: true }
};

/** The site's default: the bare address, and the answer to a request with no language signal. */
export const DEFAULT_LOCALE = /** @type {Locale} */ ('he');

/** @param {unknown} v @returns {v is Locale} */
export const isLocale = (v) => /** @type {readonly unknown[]} */ (CODES).includes(v);

/** Locales that read right-to-left. */
export const RTL_CODES = CODES.filter((c) => LOCALE_INFO[c].dir === 'rtl');

/** `{ he: 'עברית', … }` — what `lang.json` used to hold. */
export const NATIVE_NAMES = Object.fromEntries(CODES.map((c) => [c, LOCALE_INFO[c].native]));

/** The `Intl` locale of a code, for dates and numbers. */
export const intlOf = (/** @type {string | null | undefined} */ code) =>
    LOCALE_INFO[isLocale(code) ? code : DEFAULT_LOCALE].intl;

/** `og:locale` form of a code: `fr` → `fr_FR`. */
export const ogLocaleOf = (/** @type {string} */ code) =>
    (LOCALE_INFO[/** @type {Locale} */ (code)]?.bcp47 ?? 'he-IL').replace('-', '_');
