/**
 * The input side of `POST /api/translate/lookup` (§20 of
 * docs/inprogress/PLAN_UGC_TRANSLATION.md), split out of the route so it can be
 * tested — a `+server.ts` may export only its handlers.
 */

import { TRANSLATABLE } from '$lib/translation/fields.js';

/** Rows accepted per entity. A lev feed is a few hundred items at most. */
export const MAX_ROWS_PER_ENTITY = 500;

/**
 * Keep only what a builder could have produced: manifest entities, arrays of
 * flat objects whose values are strings or numbers. Anything else is dropped,
 * not rejected — the page simply gets fewer rows.
 */
export function sanitizeGroups(raw: unknown): Record<string, Record<string, string | number>[]> {
    const out: Record<string, Record<string, string | number>[]> = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const [entityKey, rows] of Object.entries(raw as Record<string, unknown>)) {
        if (!Object.prototype.hasOwnProperty.call(TRANSLATABLE, entityKey) || !Array.isArray(rows)) continue;
        const kept: Record<string, string | number>[] = [];
        for (const row of rows.slice(0, MAX_ROWS_PER_ENTITY)) {
            if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
            const flat: Record<string, string | number> = {};
            for (const [k, v] of Object.entries(row as Record<string, unknown>)) {
                if (typeof v === 'string' || typeof v === 'number') flat[k] = v;
            }
            kept.push(flat);
        }
        out[entityKey] = kept;
    }
    return out;
}
