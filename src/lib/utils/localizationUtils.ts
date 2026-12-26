/**
 * Localization utility functions.
 *
 * Vocabulary entries (skills, roles, workways, values) are stored the way they
 * were typed, in whatever language that was, and every reader's language comes
 * from the translation cache (PLAN_UGC_TRANSLATION §19,
 * $lib/translation/vocab.svelte.ts).
 */
import { get } from 'svelte/store';
import { lang as langStore } from '$lib/stores/lang.js';
import { localizeVocab } from '$lib/translation/vocab.svelte';

const FIELDS = ['skillName', 'roleDescription', 'workWayName', 'valueName'] as const;

/**
 * Applies localization to a list of entities (skills, roles, workways, values).
 *
 * @param {any} entityContainer - The object containing the 'data' array (e.g. { data: [...] })
 *                                or the array itself if already flattened.
 * @param {string} [lang] - The reader's UI language; defaults to the `lang` store.
 * @returns {any} A new structure with localized attributes, preserving the input shape ({data: ...} or [...]).
 */
export function applyLocalization(entityContainer: any, lang?: string): any {
    // Handle null/undefined
    if (!entityContainer) return { data: [] };

    // Determine if input is the wrapper object or the array itself
    let items: any[] = [];
    let isWrapper = false;

    if (Array.isArray(entityContainer)) {
        items = entityContainer;
    } else if (Array.isArray(entityContainer.data)) {
        items = entityContainer.data;
        isWrapper = true;
    } else {
        // Unknown structure or empty
        return entityContainer;
    }

    const readerLang = lang ?? get(langStore);

    // A row carries one of these fields; the other passes leave it alone.
    const localized = FIELDS.reduce((rows, field) => localizeVocab(rows, field, readerLang), items);
    return isWrapper ? { data: localized } : localized;
}
