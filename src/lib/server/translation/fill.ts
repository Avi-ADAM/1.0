/**
 * Turning one engine answer into cache rows (§5.1 of
 * docs/inprogress/PLAN_UGC_TRANSLATION.md).
 *
 * Sits between `gemini.ts` (which asks) and `cacheTranslations` (which stores),
 * and owns the two decisions neither of them should:
 *
 * 1. **Identity rows.** When the detected source language *is* a target, the
 *    row is written with `engine:'identity'` and `text = source`. Skipping it
 *    would be the expensive mistake: an English project description shown to an
 *    English reader is the most common string on this site, and without the row
 *    every such render is a permanent miss that keeps re-asking the governor
 *    forever.
 * 2. **What the caller gets back.** The reader who triggered the miss is still
 *    on the page, so the fill returns the hits for *their* locale and the
 *    component swaps them in without a navigation.
 *
 * Engine-agnostic: it is handed a `TranslateEngine`, so a second free-quota
 * provider is a constructor argument, not an edit here.
 */

import { CODES } from '$lib/i18n/locales.js';
import { hashFor } from '$lib/translation/normalize.js';
import { detectLang } from '$lib/translation/detect.js';
import type { Locale, RequestMode, TranslationHit, TranslationMap, TranslationMode } from '$lib/translation/types.js';
import type { TranslateEngine, TranslateItem, TranslateResult } from './gemini.js';
import type { CacheRowInput } from '$lib/server/actions/configs/cacheTranslations.js';
import { CACHE_LOCALES, isCacheLocale } from '$lib/translation/storable.js';

const LOCALES: Locale[] = [...CODES];
const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);

/**
 * Whether a row in this source's language could be stored at all. A source the
 * local detector reads as a locale the cache cannot hold (`$lib/translation/storable`)
 * is not worth a request: every row it produced would be refused.
 */
export function isStorableSource(source: string): boolean {
    const lang = detectLang(source).lang;
    return lang === 'unknown' || isCacheLocale(lang);
}

/** The mode a row is stored with, or null when a name came back unjudged. */
function storedMode(asked: RequestMode, kind: TranslateResult['kind']): TranslationMode | null {
    if (asked === 'brand') return 'transliterate';
    if (asked !== 'name') return asked;
    if (!kind) return null;
    return kind === 'brand' ? 'transliterate' : 'translate';
}

export interface FillInput {
    /** The normalized source string, as the collector produced it. */
    source: string;
    mode: RequestMode;
    /** `openMission.descrip` — telemetry only, never part of a key. */
    firstSeenOn?: string;
}

export interface FillOutput {
    /** Rows to hand to `cacheTranslations`. */
    rows: CacheRowInput[];
    /** `hash → hit` for `forLocale`, so the waiting reader can be served now. */
    hits: TranslationMap;
    /** Sources the engine returned nothing usable for. They stay misses. */
    unfilled: string[];
}

export interface FillOptions {
    engine: TranslateEngine;
    targets?: Locale[];
    /** The locale of the reader who is waiting, if any. */
    forLocale?: Locale;
    model?: string;
    /**
     * `hits` on the created rows. 1 for the on-demand path (a reader asked and
     * got source text), 0 for the backfill worker. It is the only demand signal
     * the priority queue has (§8.2).
     */
    hits?: number;
}

/**
 * Ask the engine about `inputs` and turn the answer into rows.
 *
 * One request, every locale (§5.1): when a Spanish reader triggers a miss we
 * buy Arabic, Russian, English and Hebrew in the same breath, because the
 * request — the scarce resource — has already been spent.
 *
 * Never throws on a bad answer for one string; it simply does not produce a row
 * for it, and the reader keeps seeing the author's own words. Engine transport
 * failures *do* propagate, so the caller can log and back off.
 */
export async function fillTranslations(
    inputs: FillInput[],
    { engine, targets: wanted = [...CACHE_LOCALES], forLocale, model, hits = 0 }: FillOptions
): Promise<FillOutput> {
    const out: FillOutput = { rows: [], hits: {}, unfilled: [] };
    const targets = wanted.filter(isCacheLocale);
    if (inputs.length === 0 || targets.length === 0) return out;

    // Deduplicate by hash before spending anything: a list page routinely shows
    // the same rikma name on thirty cards, and the cache is content-addressed,
    // so those thirty are one string and one row.
    const byHash = new Map<string, FillInput>();
    for (const input of inputs) {
        const hash = hashFor(input.source, input.mode);
        if (!isStorableSource(input.source)) {
            if (!out.unfilled.includes(hash)) out.unfilled.push(hash);
            continue;
        }
        if (!byHash.has(hash)) byHash.set(hash, input);
    }
    if (byHash.size === 0) return out;

    const items: TranslateItem[] = [...byHash].map(([hash, input]) => ({
        id: hash,
        mode: input.mode,
        text: input.source
    }));

    const results = await engine(items, targets);
    const answered = new Map(results.map((r) => [r.id, r]));

    for (const [hash, input] of byHash) {
        const result = answered.get(hash);
        if (!result) {
            out.unfilled.push(hash);
            continue;
        }

        // The engine's `detected` is authoritative — it read the sentence. The
        // local guess is the fallback for a model that omitted it, and
        // `unknown` means no rows: a row whose `srcLang` is a guess would put a
        // confident "translated from Hebrew" label on text that was not Hebrew.
        const declared = isLocale(result.detected) ? result.detected : detectLang(input.source).lang;
        if (!isLocale(declared) || !isCacheLocale(declared)) {
            out.unfilled.push(hash);
            continue;
        }

        // A name is stored as what the engine found it to be. No verdict, no
        // row: guessing would either translate a brand or leave a description
        // unread, and the source is right to show meanwhile.
        const mode = storedMode(input.mode, result.kind);
        if (!mode) {
            out.unfilled.push(hash);
            continue;
        }

        let produced = 0;
        for (const target of targets) {
            if (target === declared) {
                out.rows.push({
                    hash,
                    srcLang: declared,
                    tgtLang: target,
                    source: input.source,
                    text: input.source,
                    mode,
                    engine: 'identity',
                    model: null,
                    hits,
                    firstSeenOn: input.firstSeenOn ?? null
                });
                produced++;
                continue;
            }

            const text = result.out[target];
            if (typeof text !== 'string' || !text.trim()) continue;

            out.rows.push({
                hash,
                srcLang: declared,
                tgtLang: target,
                source: input.source,
                text: text.trim(),
                mode,
                engine: 'gemini',
                model: model ?? null,
                hits,
                firstSeenOn: input.firstSeenOn ?? null
            });
            produced++;
        }

        if (produced === 0) out.unfilled.push(hash);
    }

    if (forLocale && isLocale(forLocale)) {
        for (const row of out.rows) {
            if (row.tgtLang !== forLocale) continue;
            const hit: TranslationHit = {
                text: row.text,
                srcLang: row.srcLang as Locale,
                mode: (row.mode as TranslationMode) ?? 'translate',
                engine: row.engine === 'identity' ? 'identity' : 'gemini',
                quality: 'machine'
            };
            out.hits[row.hash] = hit;
        }
    }

    return out;
}
