/**
 * What rikmas said about their own names, applied to the strings a page or the
 * backfill is about to look up (§21 of docs/inprogress/PLAN_UGC_TRANSLATION.md).
 *
 * It is done here, once, and not in each surface: a name reaches a page through
 * a dozen queries, and one that forgot to select the field would translate a
 * brand its owner asked to keep. A name is unique among rikmas, so the text
 * itself is the key.
 *
 * The list is short (only rikmas that said something), kept for a few minutes,
 * and served while a fresh one is read. A read that fails leaves the names to
 * the engine, as if nobody had said anything.
 */

import { sendToSer } from '$lib/send/sendToSer.js';
import { hashFor, normalizeForHash } from '$lib/translation/normalize.js';
import type { RequestMode, TranslatableString } from '$lib/translation/types.js';

/** A rikma's name, normalized → how its owner wants it asked about. */
export type NameKinds = Map<string, Extract<RequestMode, 'brand' | 'translate'>>;

const QID = '590rikmaNameKinds';
const PAGE_SIZE = 200;
const MAX_PAGES = 10;
const TTL_MS = 5 * 60 * 1000;

const NONE: NameKinds = new Map();
let kept: { at: number; value: NameKinds } | null = null;
let reading: Promise<NameKinds> | null = null;

/** Rows of the qid → the map. A description is prose, so it is asked about as prose. */
export function toNameKinds(rows: unknown[]): NameKinds {
    const out: NameKinds = new Map();
    for (const row of rows) {
        const a = (row as { attributes?: { projectName?: unknown; nameKind?: unknown } } | null)?.attributes;
        const name = typeof a?.projectName === 'string' ? normalizeForHash(a.projectName) : '';
        if (!name) continue;
        if (a?.nameKind === 'brand') out.set(name, 'brand');
        else if (a?.nameKind === 'descriptive') out.set(name, 'translate');
    }
    return out;
}

async function read(fetch: typeof globalThis.fetch): Promise<NameKinds> {
    const rows: unknown[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
        const res = (await sendToSer({ page, pageSize: PAGE_SIZE }, QID, 0, 0, true, fetch)) as any;
        const data = res?.data?.projects?.data;
        if (!Array.isArray(data)) throw new Error('no answer');
        rows.push(...data);
        if (data.length < PAGE_SIZE) break;
    }
    return toNameKinds(rows);
}

/** What rikmas said about their names. Never throws. */
export async function getNameKinds(fetch: typeof globalThis.fetch): Promise<NameKinds> {
    if (kept && Date.now() - kept.at < TTL_MS) return kept.value;
    reading ??= read(fetch)
        .catch((err) => {
            console.warn('[translation] could not read what rikmas said about their names:', err instanceof Error ? err.message : err);
            return kept?.value ?? NONE;
        })
        .then((value) => {
            // A failure is kept too: a page must not wait for it again on every load.
            kept = { at: Date.now(), value };
            return value;
        })
        .finally(() => (reading = null));
    return kept ? kept.value : reading;
}

/** Tests only. */
export function resetNameKinds(): void {
    kept = null;
    reading = null;
}

/** The same strings, with each name its rikma spoke about asked in that way. */
export function applyNameKinds(strings: TranslatableString[], kinds: NameKinds): TranslatableString[] {
    if (kinds.size === 0) return strings;
    const seen = new Map<string, TranslatableString>();
    for (const s of strings) {
        const mode = s.mode === 'name' ? kinds.get(s.source) : undefined;
        const asked = mode ? { ...s, mode, hash: hashFor(s.source, mode) } : s;
        if (!seen.has(asked.hash)) seen.set(asked.hash, asked);
    }
    return [...seen.values()];
}

/** `applyNameKinds` with what is known now; reads nothing when no name is among the strings. */
export async function withNameKinds(strings: TranslatableString[], fetch: typeof globalThis.fetch): Promise<TranslatableString[]> {
    return strings.some((s) => s.mode === 'name') ? applyNameKinds(strings, await getNameKinds(fetch)) : strings;
}
