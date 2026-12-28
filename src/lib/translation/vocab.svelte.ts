/**
 * The shared catalog (skills, roles, work-ways, values, resources) in the reader's
 * language — the browser half (PLAN_UGC_TRANSLATION §19).
 *
 * A row is stored the way it was typed, in whatever language that was, and
 * every language comes from one map that `/api/translate/vocab` serves:
 * reviewed rows first, then the machine's, then the name as typed. **A screen
 * shows a catalog name through `vocabLabel` and never reads `localizations`
 * itself** — that is how English readers came to read Hebrew.
 *
 * The map is loaded once per locale and kept in localStorage, so a returning
 * reader has it synchronously on the first render. A public page does not
 * wait for it: its loader sends the names it shows (`vocabFor`) and the page
 * hands them to `primeVocab` before it renders, on the server and again when
 * it hydrates.
 *
 * This is catalog text, not something a member wrote: a skill chip is not
 * marked "machine translation" the way `<Translated>` marks a member's
 * sentence. The catalog is ours, short, and reviewed as a list (§19).
 */

import { browser } from '$app/env';
import { untrack } from 'svelte';
import { writable } from 'svelte/store';
import { isCacheLocale } from './storable.js';
import { normalizeForHash } from './normalize.js';
import type { Locale } from './types.js';

const STORE_KEY = (l: string) => `vocabT:${l}`;

const maps: Partial<Record<Locale, Record<string, string>>> = {};
const loading = new Set<string>();

/** Bumped whenever a map arrives. `vocabName` and `vocabLabel` read it, so whatever renders them re-renders. */
export const vocabState = $state({ version: 0 });
/** The same signal for a `derived` store, which cannot see `$state`. */
export const vocabVersion = writable(0);

function changed(): void {
    // Only the browser re-renders; on the server the map is ready before the page is.
    if (!browser) return;
    untrack(() => vocabState.version++);
    vocabVersion.update((n) => n + 1);
}

function fromStorage(l: Locale): Record<string, string> | null {
    try {
        const raw = localStorage.getItem(STORE_KEY(l));
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

/**
 * Make sure the map for `lang` is loaded (or loading). Cheap to call on every
 * language change; does nothing on the server.
 */
export function ensureVocab(lang: unknown): void {
    if (!browser || !isCacheLocale(lang)) return;
    if (loading.has(lang)) return;
    loading.add(lang);
    const stored = fromStorage(lang);
    if (stored) {
        // What the page's own loader sent is fresher than what this device kept.
        maps[lang] = { ...stored, ...maps[lang] };
        changed();
    }
    fetch(`/api/translate/vocab?locale=${lang}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((body) => {
            const map = body?.map;
            if (!map || typeof map !== 'object' || Object.keys(map).length === 0) return;
            maps[lang] = map;
            changed();
            try {
                localStorage.setItem(STORE_KEY(lang), JSON.stringify(map));
            } catch {
                /* quota / private mode — the in-memory map still serves */
            }
        })
        .catch(() => {
            loading.delete(lang);
        });
}

/**
 * The names a loader sent with its page (`vocabFor`). Call it at the top of
 * the page's script, as `primeVocab(() => data.vocab)`, so the first render
 * and hydration read the same words.
 */
export function primeVocab(payload: (() => { locale?: string; map?: Record<string, string> } | null | undefined)): void {
    const p = payload();
    if (!p?.map || !isCacheLocale(p.locale)) return;
    const have = maps[p.locale];
    if (have && Object.entries(p.map).every(([k, v]) => have[k] === v)) return;
    maps[p.locale] = { ...have, ...p.map };
    changed();
}

/**
 * A catalog name for a reader in `lang`, given the name as it was typed.
 * Returns it unchanged when there is no row, for an unknown language, and
 * before the map has loaded — never an empty string.
 */
export function vocabName(base: unknown, lang: unknown): string {
    void vocabState.version;
    if (typeof base !== 'string') return (base as string) ?? '';
    if (!isCacheLocale(lang)) return base;
    return maps[lang]?.[normalizeForHash(base)] ?? base;
}

type VocabRow = { id?: string | number | null; attributes?: Record<string, any> | null } | null | undefined;

/** Was this row already put in this reader's language? A row that does not say which language it was is taken at its word. */
function namedFor(a: Record<string, any>, lang: unknown): boolean {
    return typeof a.baseName === 'string' && (typeof a.labelLang !== 'string' || a.labelLang === lang);
}

/**
 * What to show for one catalog row. `field` is the row's name field
 * (`skillName`, `roleDescription`, `workWayName`, `valueName`, a resource template's `name`).
 *
 * A row with a `baseName` was already put in the reader's language
 * (`localizeVocabRows` on the server, `localizeVocab` here) and is shown as it
 * is — unless `labelLang` says that was another language: the reader switched
 * while the page was open, and the row is named again from what was typed. Strapi's Hebrew localization, where a query still carries it, only
 * stands in until the map is there.
 *
 * `catalog` is for a chip that a picker must lead back to its row: the list the
 * picker offers. The same row in it, when it is there, decides the label.
 */
export function vocabLabel(row: VocabRow, field: string, lang: unknown, catalog?: VocabRow[] | null): string {
    void vocabState.version;
    if (catalog && row?.id != null) {
        const listed = catalog.find((c) => String(c?.id) === String(row.id));
        if (listed) return vocabLabel(listed, field, lang);
    }
    const a = row?.attributes;
    if (typeof a?.[field] !== 'string') return '';
    if (namedFor(a, lang)) return a[field];
    const base: string = typeof a.baseName === 'string' ? a.baseName : a[field];
    if (isCacheLocale(lang)) {
        const hit = maps[lang]?.[normalizeForHash(base)];
        if (hit) return hit;
    }
    return (lang === 'he' && a?.localizations?.data?.[0]?.attributes?.[field]) || base;
}

/** Does this text name this row — as shown, as typed, or by Strapi's Hebrew? How a picker leads a chip back to its row. */
export function isVocabRow(row: VocabRow, field: string, text: unknown, lang: unknown): boolean {
    const a = row?.attributes;
    if (!a || !text) return false;
    return (
        vocabLabel(row, field, lang) === text ||
        a[field] === text ||
        a.baseName === text ||
        (a.localizations?.data ?? []).some((l: any) => l?.attributes?.[field] === text)
    );
}

/** The row a chip names: the one that shows this text, before one that was only typed that way. */
export function findVocabRow<T extends VocabRow>(rows: T[] | null | undefined, field: string, text: unknown, lang: unknown): T | undefined {
    if (!text) return undefined;
    const list = rows ?? [];
    return list.find((r) => vocabLabel(r, field, lang) === text) ?? list.find((r) => isVocabRow(r, field, text, lang));
}

/** The rows with their names in the reader's language. New objects; the ones handed in are left alone. */
export function localizeVocab<T extends VocabRow>(rows: T[] | null | undefined, field: string, lang: unknown): T[] {
    return (rows ?? []).map((row) => {
        const a = row?.attributes;
        if (typeof a?.[field] !== 'string' || namedFor(a, lang)) return row;
        return {
            ...row,
            attributes: { ...a, [field]: vocabLabel(row, field, lang), baseName: a.baseName ?? a[field], labelLang: lang }
        } as T;
    });
}

/** Test hook. */
export function _setVocabMap(lang: Locale, map: Record<string, string> | undefined) {
    if (map) maps[lang] = map;
    else delete maps[lang];
}
