import { intlOf } from '$lib/i18n/locales.js';

/** The reader's locale as Intl wants it. */
export { intlOf as bcp47 };

/** A stored YYYY-MM-DD, as a day (never shifted by a time zone). */
export const day = (iso: string | undefined, code: string | null | undefined): string =>
  iso ? new Intl.DateTimeFormat(intlOf(code), { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`)) : '';

/** A language code as the reader calls that language; the code itself when nobody knows it. */
export const languageName = (lang: string, code: string | null | undefined): string => {
  try {
    return new Intl.DisplayNames(intlOf(code), { type: 'language' }).of(lang) ?? lang;
  } catch {
    return lang;
  }
};
