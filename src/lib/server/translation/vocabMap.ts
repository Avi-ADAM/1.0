/**
 * The catalog in one reader's language, on the server — the one read every
 * screen's names come from (PLAN_UGC_TRANSLATION §19).
 *
 * · `/api/translate/vocab` serves the whole map to the browser;
 * · a public page's loader sends the few names it shows (`vocabFor`), so the
 *   first render — a guest's, a crawler's — is already in the right language;
 * · an endpoint or action whose rows a picker resolves by name answers in the
 *   reader's language (`localizeVocabRows`).
 *
 * It reads and never buys. A page never waits long for it either: a map that
 * expired is served while a fresh one is built, and a cold one is given
 * `PAGE_WAIT_MS` before the page renders with the names as typed.
 */

import { sendToSer } from '$lib/send/sendToSer.js';
import { readsCache } from './config.js';
import { readTranslationCache } from './store.js';
import {
    VOCAB_CACHE_LOCALES,
    VOCAB_KINDS,
    composeVocabMap,
    isVocabCacheLocale,
    strapiHebrew,
    vocabClashes,
    vocabPageCount,
    vocabRows,
    vocabStrings,
    type VocabKind
} from './vocab.js';
import { normalizeForHash } from '$lib/translation/normalize.js';
import type { Locale, TranslatableString, TranslationMap } from '$lib/translation/types.js';

/** Catalog pages read per kind, at most. 200 × 10 is far past today's catalog. */
const MAX_PAGES = 10;
const PAGE_SIZE = 200;
/** A hash can have two rows (two detected source languages), and one read returns 300 rows. */
const HASHES_PER_READ = 140;
/** The catalog changes rarely and the backfill fills it once a day. */
const TTL_MS = 30 * 60 * 1000;
const PAGE_WAIT_MS = 1200;
/** A picker's list loads on its own, so it can wait for the names to be right. */
export const PICKER_WAIT_MS = 8000;

export interface VocabMap {
    map: Record<string, string>;
    clashes: Set<string>;
}

type Fetch = typeof globalThis.fetch;
const EMPTY: VocabMap = { map: {}, clashes: new Set() };
const memo = new Map<Locale, { at: number; value: VocabMap }>();
const building = new Map<Locale, Promise<VocabMap>>();

/** After an import or a new translation: the next reader gets a fresh map. */
export function clearVocabMaps(): void {
    memo.clear();
    catalogKept = null;
    index = null;
}

/** Every row of one catalog collection, with its localizations. */
export async function readCatalog(kind: VocabKind, fetch: Fetch): Promise<unknown[]> {
    const rows: unknown[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
        const res = await sendToSer({ page, pageSize: PAGE_SIZE }, kind.qid, 0, 0, true, fetch);
        rows.push(...vocabRows(kind, res));
        const pages = vocabPageCount(kind, res);
        if (!pages || page >= pages) break;
    }
    return rows;
}

async function readHits(strings: TranslatableString[], locale: Locale, fetch: Fetch): Promise<TranslationMap> {
    const hits: TranslationMap = {};
    for (let i = 0; i < strings.length; i += HASHES_PER_READ) {
        const read = await readTranslationCache(strings.slice(i, i + HASHES_PER_READ), locale, { fetch, pref: 'always' });
        Object.assign(hits, read.hits);
    }
    return hits;
}

type Catalog = Array<{ kind: VocabKind; rows: unknown[] }>;
let catalogKept: { at: number; value: Promise<Catalog> } | null = null;

/** All the collections. One read serves every language built around the same time. */
function wholeCatalog(fetch: Fetch): Promise<Catalog> {
    if (catalogKept && Date.now() - catalogKept.at < TTL_MS) return catalogKept.value;
    const value = Promise.all(VOCAB_KINDS.map(async (kind) => ({ kind, rows: await readCatalog(kind, fetch) })));
    const kept = { at: Date.now(), value };
    catalogKept = kept;
    value.catch(() => {
        if (catalogKept === kept) catalogKept = null;
    });
    return value;
}

async function build(locale: Locale, fetch: Fetch): Promise<VocabMap> {
    const strings = new Map<string, TranslatableString>();
    const hebrew: Record<string, string> = {};
    const kindSources: string[][] = [];
    for (const { kind, rows } of await wholeCatalog(fetch)) {
        for (const s of vocabStrings(kind, rows)) if (!strings.has(s.hash)) strings.set(s.hash, s);
        for (const [source, he] of Object.entries(strapiHebrew(kind, rows))) hebrew[source] ??= he;
        kindSources.push([
            ...new Set(rows.map((r) => normalizeForHash((r as any)?.attributes?.[kind.field])).filter(Boolean))
        ]);
    }
    const list = [...strings.values()];
    const hits = await readHits(list, locale, fetch);
    const english = locale === 'en' || locale === 'he' ? {} : await readHits(list, 'en', fetch);
    const map = composeVocabMap({ strings: list, locale, hits, english, hebrew });
    return { map, clashes: vocabClashes(kindSources, map) };
}

/** The map for `locale`, or an empty one when the surface is off or the catalog could not be read. */
export async function getVocabMap(locale: unknown, fetch: Fetch): Promise<VocabMap> {
    if (!isVocabCacheLocale(locale) || !readsCache('vocabulary')) return EMPTY;
    const kept = memo.get(locale);
    if (kept && Date.now() - kept.at < TTL_MS) return kept.value;

    let run = building.get(locale);
    if (!run) {
        run = build(locale, fetch)
            .then((value) => {
                memo.set(locale, { at: Date.now(), value });
                return value;
            })
            .catch((err) => {
                // Not kept: the next reader tries again.
                console.warn('[vocab] could not build the map:', err instanceof Error ? err.message : err);
                return kept?.value ?? EMPTY;
            })
            .finally(() => building.delete(locale));
        building.set(locale, run);
    }
    return kept ? kept.value : run;
}

/** `getVocabMap` for something a person is waiting on. */
async function soon(locale: unknown, fetch: Fetch, ms = PAGE_WAIT_MS): Promise<VocabMap> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<VocabMap>((resolve) => {
        timer = setTimeout(() => resolve(EMPTY), ms);
    });
    try {
        return await Promise.race([getVocabMap(locale, fetch), late]);
    } finally {
        clearTimeout(timer);
    }
}

/** How long "is there already one like this?" waits for the index before it goes on without it. */
const INDEX_WAIT_MS = 2500;
const looksLike = (s: unknown) => normalizeForHash(s as string).toLowerCase();

type VocabIndex = Map<string, Map<string, { id: string; label: string }>>;
let index: { at: number; value: Promise<VocabIndex> } | null = null;

async function buildIndex(fetch: Fetch): Promise<VocabIndex> {
    const maps = await Promise.all(VOCAB_CACHE_LOCALES.map((l) => getVocabMap(l, fetch)));
    const out: VocabIndex = new Map();
    for (const { kind, rows } of await wholeCatalog(fetch)) {
        const names = new Map<string, { id: string; label: string }>();
        const nodes = rows
            .map((r: any) => ({ id: String(r?.id ?? ''), label: normalizeForHash(r?.attributes?.[kind.field]) }))
            .filter((n) => n.id && n.label);
        const add = (text: string | undefined, node: { id: string; label: string }) => {
            const key = looksLike(text);
            if (key && !names.has(key)) names.set(key, node);
        };
        // What was typed names a row more surely than a translation of another one does.
        for (const n of nodes) add(n.label, n);
        for (const n of nodes) for (const { map } of maps) add(map[n.label], n);
        out.set(kind.field, names);
    }
    return out;
}

/**
 * The catalog row that already has this name, in any of the languages: typed in
 * French, it finds the one typed in Hebrew. It runs before the semantic search
 * (Pinecone), which goes on finding the names that are only close. Null when
 * there is none, when the surface is off, or when it would take too long.
 */
export async function findVocabByName(field: string, name: unknown, fetch: Fetch): Promise<{ id: string; label: string } | null> {
    const key = looksLike(name);
    if (!key || !readsCache('vocabulary')) return null;
    if (!index || Date.now() - index.at >= TTL_MS) {
        const kept = { at: Date.now(), value: buildIndex(fetch) };
        index = kept;
        kept.value.catch(() => {
            if (index === kept) index = null;
        });
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), INDEX_WAIT_MS);
    });
    try {
        return (await Promise.race([index.value, late]))?.get(field)?.get(key) ?? null;
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

// `name` is what almost every entity calls its title, so inside a payload it says
// nothing: a page hands its resource names to `vocabFor` as `names`.
const FIELDS = VOCAB_KINDS.map((k) => k.field).filter((f) => f !== 'name') as string[];

/**
 * Every catalog name inside a payload, however deep, as `name → Strapi's Hebrew
 * for it` (an empty string when the row carries none).
 */
function namesIn(value: unknown, out: Map<string, string>, depth = 0): void {
    if (!value || typeof value !== 'object' || depth > 14) return;
    if (Array.isArray(value)) {
        for (const v of value) namesIn(v, out, depth + 1);
        return;
    }
    const node = value as Record<string, any>;
    for (const [k, v] of Object.entries(node)) {
        if (typeof v === 'string') {
            if (!FIELDS.includes(k)) continue;
            const name = normalizeForHash(v);
            if (!out.get(name)) out.set(name, normalizeForHash(node.localizations?.data?.[0]?.attributes?.[k]));
        } else if (k !== 'localizations') namesIn(v, out, depth + 1);
    }
}

export interface VocabPayload {
    locale: string;
    map: Record<string, string>;
}

/**
 * The part of the map a page needs for its first render. `source` is the
 * page's own payload (nodes at any depth); `names` are names it already
 * flattened. The page hands the result to `primeVocab`. For a Hebrew reader
 * the localizations the payload itself carries fill what the map did not
 * have, so the page never depends on the map being there.
 */
export async function vocabFor(
    { source, names = [] }: { source?: unknown; names?: Iterable<string> },
    locale: unknown,
    fetch: Fetch
): Promise<VocabPayload> {
    const wanted = new Map<string, string>([...names].map((n) => [normalizeForHash(n), '']));
    namesIn(source, wanted);
    const map: Record<string, string> = {};
    if (wanted.size > 0) {
        const all = (await soon(locale, fetch)).map;
        for (const [name, hebrew] of wanted) {
            const text = all[name] ?? (locale === 'he' ? hebrew : '');
            if (text && text !== name) map[name] = text;
        }
    }
    return { locale: String(locale ?? ''), map };
}

/** The names of catalog rows, for text the server writes itself: a share card, a bot message. */
export async function vocabNames(rows: unknown[] | null | undefined, field: string, locale: unknown, fetch: Fetch): Promise<string[]> {
    const { map } = await vocabFor({ source: rows }, locale, fetch);
    const names = (rows ?? [])
        .map((r) => (r as any)?.attributes?.[field])
        .filter((n): n is string => typeof n === 'string' && n !== '')
        .map((n) => map[normalizeForHash(n)] ?? n);
    return [...new Set(names)];
}

/**
 * Catalog rows in the reader's language: the name field holds the label,
 * `baseName` what was typed, `labelLang` the language of the label (so a page that
 * stays open when the reader switches can name the row again), and the
 * localizations are gone, so whoever reads the row has one name to show and to match by. A row whose label another row
 * already has keeps its typed name (`vocabClashes`).
 *
 * With no map to go by, the rows come back as they are, for the browser to name
 * when it has one. A Hebrew reader still gets Strapi's Hebrew.
 */
export async function localizeVocabRows<T extends object>(
    rows: T[] | null | undefined,
    field: string,
    locale: unknown,
    fetch: Fetch,
    waitMs = PAGE_WAIT_MS
): Promise<T[]> {
    const list = Array.isArray(rows) ? rows : [];
    if (list.length === 0) return list;
    const { map, clashes } = await soon(locale, fetch, waitMs);
    if (locale !== 'he' && Object.keys(map).length === 0) return list;
    return list.map((row) => {
        const a = (row as any)?.attributes;
        const base = a?.[field];
        if (typeof base !== 'string') return row;
        const source = normalizeForHash(base);
        const strapi = locale === 'he' ? a.localizations?.data?.[0]?.attributes?.[field] : null;
        const label = clashes.has(source) ? base : (map[source] ?? (strapi || base));
        return { ...row, attributes: { ...a, [field]: label, baseName: base, labelLang: String(locale), localizations: { data: [] } } } as T;
    });
}
