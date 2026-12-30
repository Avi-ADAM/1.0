/**
 * What counts as *a translation to tell the reader about* (§9.1, §15.3 of
 * docs/inprogress/PLAN_UGC_TRANSLATION.md).
 *
 * The cache deliberately stores **identity rows**: when the detected source
 * language is already the reader's language, a row is written with
 * `engine:'identity'` and `text = source` (§2.2). That row is not decoration —
 * it is what stops the most common render on the site (Hebrew content read in
 * Hebrew) from being a permanent cache miss that re-asks the quota governor
 * forever. So it has to stay in the payload, and `misses` has to keep excluding
 * it.
 *
 * But it is **not a translation**, and the display layer used to treat it as
 * one, because the only test anywhere was `!!hit.text` — and an identity row's
 * `text` *is* the source. A Hebrew reader was told "תורגם מעברית · תרגום מכונה"
 * underneath a sentence nobody translated, and offered to "show the original"
 * of text that already was the original. That is precisely the dishonesty §9.1
 * exists to prevent, in the one direction nobody thinks to check.
 *
 * One predicate, imported by every consumer, because the rule has three call
 * sites now (`<Translated>`, `<TranslatedNote>`, and any surface that swaps a
 * rich-text block for a flat translation) and a rule copied three times is a
 * rule that will be right in two of them.
 */

import { hashFor, hashSource } from './normalize';

/**
 * @typedef {import('./types.js').TranslationHit} TranslationHit
 */

/**
 * The row for a string a page shows. A name's own row comes first: only a
 * string that was looked up as a rikma's name has one, and there it is the
 * better answer than the same words as prose.
 *
 * @param {import('./types.js').TranslationMap | null | undefined} hits
 * @param {string | null | undefined} text
 * @returns {TranslationHit | undefined}
 */
export function hitIn(hits, text) {
    if (!hits || !text) return undefined;
    return hits[hashFor(text, 'brand')] ?? hits[hashFor(text, 'name')] ?? hits[hashSource(text)];
}

/**
 * Is this row a brand — a name the reader should see as its owner wrote it,
 * with the row's text only as a small help to pronounce it?
 *
 * @param {TranslationHit | null | undefined} hit
 * @returns {boolean}
 */
export function isBrand(hit) {
    return !!hit && hit.mode === 'transliterate';
}

/**
 * The small line beside a brand: how it sounds in the reader's script. Empty
 * when there is nothing to add — the reader's script is the brand's own, or the
 * engine kept it as written.
 *
 * @param {string} source
 * @param {TranslationHit | null | undefined} hit
 * @returns {string}
 */
export function brandGloss(source, hit) {
    if (!hit || !isBrand(hit) || !isRealTranslation(hit)) return '';
    const text = hit.text.trim();
    return text.toLowerCase() === source.trim().toLowerCase() ? '' : text;
}

/**
 * Does this cache row carry text the reader could not otherwise read?
 *
 * @param {TranslationHit | null | undefined} hit
 * @returns {boolean} false for a miss, and false for an identity row
 */
export function isRealTranslation(hit) {
    return !!hit && typeof hit.text === 'string' && !!hit.text && hit.engine !== 'identity';
}
