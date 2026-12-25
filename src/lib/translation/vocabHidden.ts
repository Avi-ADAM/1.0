/**
 * Catalog names a page does not show until somebody asks for them
 * (PLAN_UGC_TRANSLATION §19): jokes, tries, and one member's own name typed as
 * a value. The rows stay, and so does whoever chose them. A profile shows them
 * behind "hidden details", a short list of a person's skills leaves them out,
 * and a picker does not offer them.
 *
 * Names as they were typed, in the row's own language.
 */

import { normalizeForHash } from './normalize.js';

export const VOCAB_HIDDEN: ReadonlySet<string> = new Set(
    [
        'bore',
        'Intense madness',
        'Completely lacking in talent',
        'here and there',
        'סמים',
        'סבתא שלי',
        'דניאל טוהר הויזר'
    ].map(normalizeForHash)
);

/** Is this name, as it was typed, one of the hidden ones? */
export function isHiddenVocab(name: unknown): boolean {
    return typeof name === 'string' && VOCAB_HIDDEN.has(normalizeForHash(name));
}

/** The same for a catalog row; `field` is its name field. */
export function isHiddenRow(row: { attributes?: Record<string, any> | null } | null | undefined, field: string): boolean {
    return isHiddenVocab(row?.attributes?.baseName ?? row?.attributes?.[field]);
}
