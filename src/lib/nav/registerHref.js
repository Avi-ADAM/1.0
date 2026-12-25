/**
 * Where "start now" goes: the signup, in every language.
 *
 * The declaration that opens an account is part of that page and is shown in
 * the reader's language, so there is one address. (There used to be three
 * agreement pages, one a language; those addresses still redirect here.)
 *
 * Returned as an href rather than performed as a `goto`, because these are
 * navigations and belong in an `<a>`: crawlable, middle-clickable, and
 * usable with the keyboard without any of the handlers a button would need.
 *
 * @param {string} _locale The active locale. No longer changes the address; every caller passes it.
 * @param {string} [from] Optional destination to return to after signing up.
 * @returns {string}
 */
export function registerHref(_locale, from) {
  return from ? `/signup?from=${encodeURIComponent(from)}` : '/signup';
}
