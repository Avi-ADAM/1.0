import { lang, langUs, doesLang } from '$lib/stores/lang.js';
import { locale } from '$lib/translations';

/**
 * Switch the reader's language everywhere it is kept: the three lang stores,
 * the i18n locale and the `lang` cookie the server reads on the next request.
 * `<html dir/lang>` follow `locale` from the root layout (dirOf).
 *
 * @param {import('$lib/i18n/locales.js').Locale} code
 */
export function pickLang(code) {
  lang.set(code);
  locale.set(code);
  langUs.set(code);
  doesLang.set(true);
  // A year from now - it used to be a fixed 2027-01-01, i.e. a choice that
  // silently expired for everyone on the same night.
  document.cookie = `lang=${code}; path=/; max-age=31536000; samesite=lax`;
}
