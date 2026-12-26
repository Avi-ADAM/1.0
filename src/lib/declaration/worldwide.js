/**
 * The worldwide agreement as a choice inside the personal declaration
 * (docs/inprogress/PLAN_AMANA_IN_SIGNUP.md): three lines at the end of the scroll, with an
 * empty checkbox. The declaration is what an account on 1💗1 opens with; these
 * lines are about the world outside it, and nothing here depends on them.
 *
 * Their version is their own, so a new wording never asks a member to confirm
 * the declaration again. It is stored beside the choice: whoever joined stays
 * with the wording they joined. The Hebrew is version 1 of the shared base
 * (`$lib/amana/base.ts`); `worldwide.test.ts` holds the two together.
 */
export const WORLDWIDE_VERSION = '2026-12-26';

/**
 * Languages whose three lines were read and approved. The other languages have
 * a draft in their translation file and no checkbox: nobody is asked to agree
 * to a wording that was not checked. Approving one: add its code here and its
 * fingerprint in `worldwide.test.ts`.
 *
 * @type {readonly import('$lib/i18n/locales.js').Locale[]}
 */
export const WORLDWIDE_LANGS = Object.freeze(['he']);

export const hasWorldwideText = (/** @type {string | null | undefined} */ lang) =>
  /** @type {readonly unknown[]} */ (WORLDWIDE_LANGS).includes(lang);

/** Whether a submitted value joins the wording shown today, in a language that has it. */
export const joinsWorldwide = (/** @type {unknown} */ value, /** @type {string | null | undefined} */ lang) =>
  value === WORLDWIDE_VERSION && hasWorldwideText(lang);
