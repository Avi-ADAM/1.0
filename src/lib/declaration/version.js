/**
 * Which wording of the personal declaration a person confirmed.
 *
 * The declaration (`declaration.*` in the translation files) is what every
 * account on 1💗1 opens with: consent to handle money matters by agreement and
 * without coercion. The version is stored beside the person's confirmation, so
 * it is always possible to tell which wording someone agreed to.
 *
 * It is the date of the wording. Changing what the text says, in any language,
 * means a new date here: `version.test.ts` holds a fingerprint of all eight
 * texts and fails until the version moves with them. A new version is shown
 * once to every member (`/declaration`), so a typo fix that changes no meaning
 * may update the fingerprint and keep the date.
 */
export const DECLARATION_VERSION = '2026-12-24';

/** The keys that make up the text itself, in reading order. */
export const DECLARATION_KEYS = Object.freeze([
  'worldTitle',
  'world',
  'hereTitle',
  'hereIntro',
  'nego.name',
  'nego.text',
  'ai.name',
  'ai.text',
  'split.name',
  'split.text',
  'silence.name',
  'silence.text',
  'hardTitle',
  'hard',
  'mutual',
  'confirm'
]);

/** Whether a submitted value confirms the wording that is shown today. */
export const isCurrentDeclaration = (/** @type {unknown} */ value) => value === DECLARATION_VERSION;
