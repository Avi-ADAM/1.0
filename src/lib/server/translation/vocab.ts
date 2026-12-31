/**
 * The shared catalog — skills, roles, work-ways, values, resources — as a translation
 * surface, in every language of the site (PLAN_UGC_TRANSLATION §19).
 *
 * **A catalog row is stored the way it was typed.** Its name is the source
 * string, whatever language that is, and every reader's language — Hebrew and
 * English included — comes from the translation cache. It used to be two
 * systems: Strapi's `localizations` for Hebrew, the base name for English on
 * the assumption that it *was* English, and the cache for the rest. A skill
 * added from the Hebrew interface broke that assumption, and English readers
 * read Hebrew.
 *
 * What a reader gets for one name, best first (`composeVocabMap`):
 *
 *   1. a `reviewed` row in the cache — a person's word;
 *   2. the reviewed list in the repo (`vocabReviewed.json`);
 *   3. for Hebrew, Strapi's own localization;
 *   4. a machine row;
 *   5. for a Hebrew name with nothing in the reader's language, its English;
 *   6. the name as it was typed.
 *
 * The import (`vocabImport.ts`) writes 2 and 3 as `reviewed` rows. Reading them
 * here too means a name is right from the first page after a deploy, whether or
 * not the import has run.
 *
 * The walker and the reader build their strings with `vocabStrings`, so they
 * hash the same bytes — the one rule the content-addressed cache cannot
 * survive breaking.
 */

import { collect } from '$lib/translation/collect.js';
import { detectScript } from '$lib/translation/detect.js';
import { isRealTranslation } from '$lib/translation/hits.js';
import { normalizeForHash } from '$lib/translation/normalize.js';
import { CACHE_LOCALES, isCacheLocale } from '$lib/translation/storable.js';
import type { Locale, TranslatableString, TranslationMap } from '$lib/translation/types.js';
import reviewed from './vocabReviewed.json';

export interface VocabKind {
    /** Manifest key in `fields.js`. */
    entityKey: 'skill' | 'tafkidim' | 'workWay' | 'vallue' | 'mashaabim';
    /** The field that names the row. */
    field: 'skillName' | 'roleDescription' | 'workWayName' | 'valueName' | 'name';
    /** Paged corpus query (default locale, with Strapi's localizations). */
    qid: string;
    /** Collection key in the qid's response. */
    collection: string;
}

export const VOCAB_KINDS: VocabKind[] = [
    { entityKey: 'skill', field: 'skillName', qid: '482vocabSkills', collection: 'skills' },
    { entityKey: 'tafkidim', field: 'roleDescription', qid: '483vocabRoles', collection: 'tafkidims' },
    { entityKey: 'workWay', field: 'workWayName', qid: '484vocabWorkWays', collection: 'workWays' },
    { entityKey: 'vallue', field: 'valueName', qid: '485vocabValues', collection: 'vallues' },
    // The resource templates. A member's own resource (`Sp`) is tied to one and usually carries its name.
    { entityKey: 'mashaabim', field: 'name', qid: '510vocabResources', collection: 'mashaabims' }
];

/**
 * The reviewed list (`vocabReviewed.json`). `keep` are product and technology
 * names, and one person's own name, that read the same in every language ("Docker", "lovable"); left to
 * the machine they became "folleto" and "encantador". `names` are reviewed
 * renderings, only for the languages where one was missing or wrong. A name
 * may carry its own language too, which corrects how it is spelled on screen
 * without touching the row members' profiles point to.
 */
export const VOCAB_KEEP: ReadonlySet<string> = new Set(reviewed.keep.map(normalizeForHash));
export const VOCAB_REVIEWED: Readonly<Record<string, Partial<Record<Locale, string>>>> = Object.fromEntries(
    Object.entries(reviewed.names).map(([name, texts]) => [normalizeForHash(name), texts])
);

/** The strings one catalog page contributes: each name once, minus the ones kept as they are. */
export function vocabStrings(kind: VocabKind, nodes: unknown[]): TranslatableString[] {
    return collect({ [kind.entityKey]: (Array.isArray(nodes) ? nodes : []) as never }).filter(
        (s) => !VOCAB_KEEP.has(s.source)
    );
}

/** Rows in a paged catalog response. */
export function vocabRows(kind: VocabKind, res: unknown): unknown[] {
    const data = (res as any)?.data?.[kind.collection]?.data;
    return Array.isArray(data) ? data : [];
}

/** Page count in a paged catalog response, or null. */
export function vocabPageCount(kind: VocabKind, res: unknown): number | null {
    const n = (res as any)?.data?.[kind.collection]?.meta?.pagination?.pageCount;
    return Number.isFinite(n) ? Number(n) : null;
}

/** The language a catalog name is written in. Latin script is English here unless the row says otherwise. */
export function vocabSourceLang(name: string): Locale {
    switch (detectScript(name).script) {
        case 'hebrew':
            return 'he';
        case 'arabic':
            return 'ar';
        case 'cyrillic':
            return 'ru';
        case 'han':
            return 'zh';
        case 'kana':
            return 'ja';
        case 'devanagari':
            return 'hi';
        default:
            return 'en';
    }
}

/** `source → Hebrew name`, from Strapi's own localizations. First row wins, as on every screen so far. */
export function strapiHebrew(kind: VocabKind, nodes: unknown[]): Record<string, string> {
    const out: Record<string, string> = {};
    for (const n of Array.isArray(nodes) ? nodes : []) {
        const a = (n as any)?.attributes;
        const source = normalizeForHash(a?.[kind.field]);
        if (!source || out[source]) continue;
        for (const loc of a?.localizations?.data ?? []) {
            const text = normalizeForHash(loc?.attributes?.[kind.field]);
            const locale = loc?.attributes?.locale;
            if (!text || text === source || (locale != null && locale !== 'he')) continue;
            // A localization that is not in Hebrew says nothing a Hebrew reader needs.
            if (vocabSourceLang(text) !== 'he') continue;
            out[source] = text;
            break;
        }
    }
    return out;
}

/** Locales the catalog is served in: everything the cache can hold. */
export const VOCAB_CACHE_LOCALES: readonly Locale[] = CACHE_LOCALES;
export type VocabCacheLocale = Locale;
export const isVocabCacheLocale = isCacheLocale;

export interface ComposeInput {
    strings: TranslatableString[];
    locale: Locale;
    /** Cache rows in the reader's language, by hash. */
    hits: TranslationMap;
    /** Cache rows in English, by hash — the second choice for a name written in Hebrew. */
    english?: TranslationMap;
    /** `strapiHebrew` over the whole catalog. */
    hebrew?: Record<string, string>;
    /** The reviewed list. Handed in only by tests. */
    list?: Readonly<Record<string, Partial<Record<Locale, string>>>>;
}

/** `{ source → text }` for one reader's language. A name that reads as typed is simply absent. */
export function composeVocabMap({ strings, locale, hits, english = {}, hebrew = {}, list = VOCAB_REVIEWED }: ComposeInput): Record<string, string> {
    const map: Record<string, string> = {};
    for (const s of strings) {
        const hit = hits[s.hash];
        const own = vocabSourceLang(s.source) === locale;
        let text: string | undefined;
        if (hit?.quality === 'reviewed') text = hit.text;
        else if (list[s.source]?.[locale]) text = list[s.source]?.[locale];
        else if (locale === 'he' && hebrew[s.source]) text = hebrew[s.source];
        // A machine row must not rewrite a name already in the reader's language.
        else if (!own && isRealTranslation(hit)) text = hit.text;
        else if (!own && vocabSourceLang(s.source) === 'he') {
            const en = english[s.hash];
            if (isRealTranslation(en)) text = en.text;
        }
        if (text && text !== s.source) map[s.source] = text;
    }
    return map;
}

/**
 * Names that must keep their typed form where a label has to lead back to one
 * row (the pickers resolve a chip by its text). Two rows of one collection can
 * read the same in a language — "Svelte" and "סוולט" in English — and picking
 * one would silently attach the other. The first row keeps the label.
 */
export function vocabClashes(kindSources: string[][], map: Record<string, string>): Set<string> {
    const clashes = new Set<string>();
    for (const sources of kindSources) {
        const typed = new Set(sources);
        const taken = new Set<string>();
        for (const source of sources) {
            const label = map[source];
            if (!label) continue;
            if (typed.has(label) || taken.has(label)) clashes.add(source);
            else taken.add(label);
        }
    }
    return clashes;
}
