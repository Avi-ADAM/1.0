/**
 * `POST /api/translate/lookup` — the cache read for a page that has no loader
 * to do it (§20 of docs/inprogress/PLAN_UGC_TRANSLATION.md).
 *
 * Body: `{ surface, groups, locale? }`, where `groups` has the shape every
 * surface builder returns (`{ project: [{ id, projectName }], … }`). The answer
 * is exactly what a loader gets from `translateSurface`: `{ translations,
 * pending }`. This endpoint **never buys** — it reads. Filling a miss is still
 * `/api/translate/warm`'s job, behind its own limiter and the governor.
 *
 * The client sends text, not hashes, for the same reason warm does: the server
 * hashes with `collect()` against the manifest, so a caller cannot widen what
 * is translatable — a field the manifest does not name is dropped there — and
 * cannot make a read cost more than one batched query of at most
 * `MAX_HASHES_PER_READ` hashes.
 *
 * Gates, each failing soft into "no translations" (the page keeps its source):
 *
 *   1. a signed-in caller — every client surface is a signed-in screen;
 *   2. `CLIENT_SURFACES` — a loader-read surface is refused here;
 *   3. the surface's own `TRANSLATE_SURFACES` switch and the reader's
 *      preference, inside `translateSurface`;
 *   4. a per-caller limiter — a feed that changes every second must not turn
 *      into a query per second.
 */

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { CLIENT_SURFACES, type SurfaceKey } from '$lib/server/translation/config.js';
import { translateSurface } from '$lib/server/translation/surfaces.js';
import { RateLimiter, callerKey } from '$lib/server/translation/rateLimit.js';
import { sanitizeGroups } from '$lib/server/translation/lookup.js';
import { clientAddressOf } from '$lib/server/clientAddress';

const EMPTY = { translations: null, pending: [] };

/** Lookups per caller per minute. */
const PER_MINUTE = 30;

const lookupLimiter = new RateLimiter();

export const POST: RequestHandler = async ({ request, fetch, locals, cookies, getClientAddress }) => {
    const userId = (locals as { uid?: string })?.uid || undefined;
    if (!userId) return json(EMPTY);

    let body: { surface?: unknown; groups?: unknown; locale?: unknown };
    try {
        body = await request.json();
    } catch {
        return json(EMPTY, { status: 400 });
    }

    const surface = body.surface as SurfaceKey;
    if (!CLIENT_SURFACES.includes(surface)) return json(EMPTY);

    const verdict = lookupLimiter.take(callerKey(userId, clientAddressOf({ request, getClientAddress })), PER_MINUTE, 60_000);
    if (!verdict.ok) {
        return json(EMPTY, {
            status: 429,
            headers: { 'Retry-After': String(Math.ceil(verdict.retryAfterMs / 1000)) }
        });
    }

    // The page's own locale first: a reader who just switched language reads
    // in the new one before the cookie behind `locals.lang` catches up.
    const locale = typeof body.locale === 'string' ? body.locale : (locals as { lang?: string })?.lang;

    const result = await translateSurface(
        surface,
        sanitizeGroups(body.groups),
        locale,
        fetch,
        cookies.get('autoTranslate')
    );
    return json(result);
};
