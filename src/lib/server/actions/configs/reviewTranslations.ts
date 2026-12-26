/**
 * `reviewTranslations` — a person's word goes into the UGC translation cache
 * (PLAN_UGC_TRANSLATION §19). The counterpart of `cacheTranslations`, which
 * only ever writes `machine` rows and never touches one that exists.
 *
 * Service principal only, for the same reason: whoever can write this cache can
 * put words on every page of the site.
 *
 * What happens to a row, by what is already there:
 *
 *   · nothing            → created as `reviewed`;
 *   · a machine row      → becomes this text, `reviewed`;
 *   · a `reviewed` row   → left alone, with one exception: a row that came from
 *     the reviewed list in the repo (`engine: 'glossary'`) follows that list
 *     when the list changes. A row a person wrote or corrected (`human`) is
 *     never replaced from here.
 *
 * The model-output validator does not run: it exists because a machine cannot
 * be trusted, and it refuses good work a person did on purpose (a loan word that
 * reads the same, a spelling fixed in the source's own language).
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { cacheKey, hashSource, normalizeForHash } from '$lib/translation/normalize.js';
import { isCacheLocale } from '$lib/translation/storable.js';
import type { Locale } from '$lib/translation/types.js';

/** One 313 read. */
const MAX_ROWS = 300;
const MAX_LEN = 2000;

export interface ReviewedRowInput {
    source: string;
    srcLang: string;
    tgtLang: string;
    text: string;
    /** `glossary` = the repo's list, `human` = a person's own translation. */
    engine?: string;
}

interface ReviewedRow {
    key: string;
    hash: string;
    srcLang: Locale;
    tgtLang: Locale;
    source: string;
    text: string;
    engine: 'glossary' | 'human';
}

export interface ReviewTranslationsResult {
    created: number;
    /** Existing rows that took this text. */
    updated: number;
    /** Already reviewed, or already this text and reviewed. */
    kept: number;
    rejected: Array<{ key: string; reason: string }>;
}

export function prepareReviewedRow(raw: ReviewedRowInput): { row: ReviewedRow } | { key: string; reason: string } {
    const source = normalizeForHash(typeof raw?.source === 'string' ? raw.source : '');
    const text = normalizeForHash(typeof raw?.text === 'string' ? raw.text : '');
    const { srcLang, tgtLang } = raw ?? {};
    if (!isCacheLocale(srcLang) || !isCacheLocale(tgtLang)) {
        return { key: source.slice(0, 60) || '?', reason: 'unknown language pair' };
    }
    if (!source || !text) return { key: source.slice(0, 60) || '?', reason: 'empty source or text' };
    const hash = hashSource(source);
    const key = cacheKey(srcLang, tgtLang, hash);
    if (text.length > MAX_LEN) return { key, reason: 'too long' };
    if (/<[a-z/!]/i.test(text)) return { key, reason: 'markup' };
    return { row: { key, hash, srcLang, tgtLang, source, text, engine: raw.engine === 'glossary' ? 'glossary' : 'human' } };
}

const handler: ActionExecutionHandler = async (params, context, { strapi }) => {
    const raw = Array.isArray(params.rows) ? (params.rows as ReviewedRowInput[]) : [];
    const result: ReviewTranslationsResult = { created: 0, updated: 0, kept: 0, rejected: [] };
    if (raw.length > MAX_ROWS) throw new Error(`reviewTranslations: ${raw.length} rows exceeds the ${MAX_ROWS} cap`);

    /** First wins: the caller puts the better source first. */
    const rows = new Map<string, ReviewedRow>();
    for (const item of raw) {
        const prepared = prepareReviewedRow(item);
        if ('reason' in prepared) result.rejected.push(prepared);
        else if (!rows.has(prepared.row.key)) rows.set(prepared.row.key, prepared.row);
    }
    if (rows.size === 0) return result;

    // A failed read throws: without knowing what is there, writing would double it.
    const res = await strapi.execute(
        '313translationsByKeys',
        { keys: [...rows.keys()], limit: MAX_ROWS },
        context.jwt,
        context.fetch
    );
    const existing = new Map<string, { id: string; text?: string; quality?: string; engine?: string }>();
    for (const node of res?.data?.textTranslations?.data ?? []) {
        const a = node?.attributes;
        if (typeof a?.key === 'string') existing.set(a.key, { id: String(node.id), ...a });
    }

    for (const row of rows.values()) {
        const have = existing.get(row.key);
        try {
            if (!have) {
                await strapi.execute(
                    '314createTextTranslation',
                    {
                        key: row.key,
                        hash: row.hash,
                        srcLang: row.srcLang,
                        tgtLang: row.tgtLang,
                        source: row.source,
                        text: row.text,
                        mode: 'translate',
                        engine: row.engine,
                        model: null,
                        quality: 'reviewed',
                        hits: 0,
                        firstSeenOn: null
                    },
                    context.jwt,
                    context.fetch
                );
                result.created++;
                continue;
            }
            const reviewed = have.quality === 'reviewed';
            const followsTheList = row.engine === 'glossary' && have.engine === 'glossary';
            if (reviewed && (have.text === row.text || !followsTheList)) {
                result.kept++;
                continue;
            }
            await strapi.execute(
                '501reviewTextTranslation',
                { id: have.id, text: row.text, engine: row.engine, quality: 'reviewed' },
                context.jwt,
                context.fetch
            );
            result.updated++;
        } catch (err) {
            result.rejected.push({ key: row.key, reason: (err instanceof Error ? err.message : String(err)).slice(0, 200) });
        }
    }

    if (result.rejected.length > 0) {
        console.warn(`[translation] ${result.rejected.length} reviewed row(s) not stored:`, result.rejected.slice(0, 5));
    }
    return result;
};

export const reviewTranslationsConfig: ActionConfig = {
    key: 'reviewTranslations',
    description:
        'Store translations a person approved in the text-translation cache, as `reviewed` rows. Service principal only. Replaces machine rows; never replaces a row a person wrote.',
    graphqlOperation: handler,
    paramSchema: {
        rows: {
            type: 'array',
            required: true,
            description: 'Rows to store: { source, srcLang, tgtLang, text, engine? }'
        },
        userId: {
            type: 'string',
            required: false,
            description: 'The calling principal, for the audit trail. Not used for authorization.'
        }
    },
    // The whole authorization, as in `cacheTranslations`: no user and no API key.
    access: ['serviceAdmin'],
    authRules: [],
    // Read when a page loads; no open screen depends on it.
    realtime: { scopes: () => [] }
};
