/**
 * The two ways a catalog name gets its translations written
 * (PLAN_UGC_TRANSLATION §19), besides the daily backfill:
 *
 * · `importReviewedVocab` — the good translations that already exist go into
 *   the cache as `reviewed`, so no machine run replaces them: the reviewed list
 *   in the repo, and Strapi's own Hebrew localizations. It runs at the start of
 *   every backfill and writes only what is missing or was a machine's.
 * · `warmVocab` — a name somebody just added is translated once, right away,
 *   out of the same daily budget a reader's page uses.
 */

import { limits, apiKey, readsCache, stateDir, writeEnabled } from './config.js';
import { fillTranslations, isStorableSource } from './fill.js';
import { geminiChain } from './gemini.js';
import { serverGovernor } from './governor.js';
import { fileGovernorStore } from './governorStore.js';
import { isWorthTranslating, normalizeForHash } from '$lib/translation/normalize.js';
import { CACHE_LOCALES, isCacheLocale } from '$lib/translation/storable.js';
import type { ReviewedRowInput, ReviewTranslationsResult } from '$lib/server/actions/configs/reviewTranslations.js';
import { VOCAB_KEEP, VOCAB_KINDS, VOCAB_REVIEWED, strapiHebrew, vocabSourceLang } from './vocab.js';
import { clearVocabMaps, readCatalog } from './vocabMap.js';

type Fetch = typeof globalThis.fetch;

/** Rows per action call: small enough that one call never runs long. */
const CHUNK = 100;

/**
 * Every reviewed row there is to write. The list comes first and wins: where it
 * has a Hebrew name, Strapi's is the one it corrects.
 */
export function reviewedVocabRows(
    hebrew: Record<string, string>,
    list: Readonly<Record<string, Partial<Record<string, string>>>> = VOCAB_REVIEWED
): ReviewedRowInput[] {
    const rows: ReviewedRowInput[] = [];
    for (const [source, texts] of Object.entries(list)) {
        for (const [tgtLang, text] of Object.entries(texts)) {
            if (text && isCacheLocale(tgtLang)) {
                rows.push({ source, srcLang: vocabSourceLang(source), tgtLang, text, engine: 'glossary' });
            }
        }
    }
    for (const [source, text] of Object.entries(hebrew)) {
        if (VOCAB_KEEP.has(source) || list[source]?.he) continue;
        rows.push({ source, srcLang: vocabSourceLang(source), tgtLang: 'he', text, engine: 'human' });
    }
    return rows;
}

/** A write through the Action System as the service principal; `handleFetch` adds the internal secret. */
async function serviceAction<T>(actionKey: string, params: Record<string, unknown>, fetch: Fetch): Promise<T> {
    const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionKey, params: { ...params, userId: 'system' }, isSer: true })
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body || body.success === false) {
        throw new Error(body?.error?.message || `${actionKey} failed (${res.status})`);
    }
    return (body.data ?? {}) as T;
}

export interface VocabImportReport {
    rows: number;
    created: number;
    updated: number;
    kept: number;
    rejected: number;
    /** Why it stopped early, when it did. What was written stays written. */
    error?: string;
}

/** Never throws: a failed import must not cost the site its nightly backfill. */
export async function importReviewedVocab(fetch: Fetch, { dry = false } = {}): Promise<VocabImportReport> {
    const report: VocabImportReport = { rows: 0, created: 0, updated: 0, kept: 0, rejected: 0 };
    try {
        const hebrew: Record<string, string> = {};
        for (const kind of VOCAB_KINDS) {
            const names = strapiHebrew(kind, await readCatalog(kind, fetch));
            for (const [source, text] of Object.entries(names)) hebrew[source] ??= text;
        }
        const rows = reviewedVocabRows(hebrew);
        report.rows = rows.length;
        if (dry) return report;
        for (let i = 0; i < rows.length; i += CHUNK) {
            const done = await serviceAction<ReviewTranslationsResult>(
                'reviewTranslations',
                { rows: rows.slice(i, i + CHUNK) },
                fetch
            );
            report.created += done.created ?? 0;
            report.updated += done.updated ?? 0;
            report.kept += done.kept ?? 0;
            report.rejected += done.rejected?.length ?? 0;
        }
    } catch (err) {
        report.error = err instanceof Error ? err.message : String(err);
        console.warn('[vocab] reviewed import stopped:', report.error);
    }
    if (report.created + report.updated > 0) clearVocabMaps();
    return report;
}

/**
 * Translate names that were just added to the catalog, in one request for all
 * languages. Never throws and is not awaited by whoever adds the name: when it
 * does nothing (no key, no budget left), the next backfill picks the name up.
 */
export async function warmVocab(names: string[], fetch: Fetch): Promise<number> {
    try {
        if (!writeEnabled() || !readsCache('vocabulary')) return 0;
        const sources = [...new Set(names.map(normalizeForHash))].filter(
            (s) => s && isWorthTranslating(s) && !VOCAB_KEEP.has(s) && isStorableSource(s)
        );
        if (sources.length === 0) return 0;
        const cfg = limits();
        if (!serverGovernor(cfg, fileGovernorStore(stateDir())).spend('onDemand', 1).ok) return 0;
        const { rows } = await fillTranslations(
            sources.slice(0, cfg.batch).map((source) => ({ source, mode: 'translate' as const, firstSeenOn: 'vocab.name' })),
            {
                engine: geminiChain({ apiKey: apiKey(), models: [cfg.model, ...cfg.fallbackModels] }),
                targets: [...CACHE_LOCALES],
                model: cfg.model
            }
        );
        if (rows.length === 0) return 0;
        await serviceAction('cacheTranslations', { rows }, fetch);
        clearVocabMaps();
        return rows.length;
    } catch (err) {
        console.warn('[vocab] could not translate a new name:', err instanceof Error ? err.message : err);
        return 0;
    }
}
