/**
 * `GET /api/translate/vocab?locale=ar` — the shared catalog (skills, roles,
 * work-ways, values) in one reader locale, as `{ source → text }`
 * (PLAN_UGC_TRANSLATION §19).
 *
 * `source` is the name as it was typed, normalised the way the cache hashes it
 * (`normalizeForHash`), so the client can look a chip up by the string it
 * already holds. Every locale is served, `he` and `en` included; a name that
 * reads as typed is not in the map.
 *
 * Read-only and free. It never buys anything — the backfill fills these rows.
 * Off (empty map) unless `TRANSLATE_SURFACES` includes `vocabulary`.
 */

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getVocabMap } from '$lib/server/translation/vocabMap.js';

export const GET: RequestHandler = async ({ url, fetch, setHeaders }) => {
    const locale = url.searchParams.get('locale');
    const { map } = await getVocabMap(locale, fetch);
    if (Object.keys(map).length > 0) setHeaders({ 'cache-control': 'public, max-age=600' });
    return json({ locale, map });
};
