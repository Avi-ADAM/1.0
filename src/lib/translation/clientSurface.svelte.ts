/**
 * The read path for a page with no loader to do it (§20 of
 * docs/inprogress/PLAN_UGC_TRANSLATION.md).
 *
 * The directories build their data on the server, so `translateSurface` runs
 * in their loader and the page gets `{ translations, pending }` with its data.
 * The heart page, the moach screens and the chat assemble theirs in the
 * browser, so the same one batched cache read has to be asked for from here —
 * `POST /api/translate/lookup`, which runs that very `translateSurface` on the
 * server. Everything after the payload arrives is `pageTranslations`, the same
 * code every SSR surface uses: identity rows, the `off` preference, "show
 * originals" and warming for an `always` reader all behave identically.
 *
 * Never on the render path (§4.1): the page renders source first, and a lookup
 * that fails, is refused, or never returns leaves it that way. A lookup is
 * sent only when the *set* of strings changes — a realtime feed that re-emits
 * the same items costs nothing — and is debounced, so a feed loading in
 * slices sends one request, not one per slice.
 *
 * Call once, during component initialisation — it creates two `$effect`s.
 */

import { collect } from './collect.js';
import { pageTranslations, type PageTranslations, type SurfaceData } from './pageTranslations.svelte';

/** How long the string set must hold still before it is looked up. */
export const LOOKUP_DEBOUNCE_MS = 400;

/**
 * One lookup. Resolves to the payload, or null on any failure — a refused or
 * failed lookup is a page that keeps showing source, never an error.
 */
export async function lookupTranslations(
    surface: string,
    groups: Record<string, unknown[]>,
    locale: string,
    fetcher: typeof fetch = fetch
): Promise<SurfaceData | null> {
    try {
        const res = await fetcher('/api/translate/lookup', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ surface, groups, locale })
        });
        if (!res.ok) return null;
        const body = (await res.json()) as SurfaceData;
        return body?.translations ? body : null;
    } catch {
        return null;
    }
}

/** The signature a lookup is sent for: the locale plus the sorted hashes. */
export function lookupKey(groups: Record<string, unknown[]>, locale: string): string {
    const hashes = collect(groups as never).map((s) => s.hash);
    if (!hashes.length) return '';
    return `${locale}|${[...new Set(hashes)].sort().join(',')}`;
}

export function clientSurface(
    surface: string,
    groups: () => Record<string, unknown[]>,
    locale: () => string | null | undefined
): PageTranslations {
    let payload = $state<SurfaceData | null>(null);
    let sent = '';

    $effect(() => {
        const g = groups();
        const loc = locale();
        if (!loc) return;
        const key = lookupKey(g, loc);
        if (!key || key === sent) return;

        const timer = setTimeout(() => {
            sent = key;
            void lookupTranslations(surface, g, loc).then((res) => {
                // A later set may have been sent meanwhile; an older answer
                // must not overwrite it.
                if (res && sent === key) payload = res;
            });
        }, LOOKUP_DEBOUNCE_MS);
        return () => clearTimeout(timer);
    });

    return pageTranslations(() => payload, locale);
}
