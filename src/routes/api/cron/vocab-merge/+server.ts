/**
 * Merge the known duplicates in the shared catalog (PLAN_UGC_TRANSLATION §19).
 *
 *   GET /api/cron/vocab-merge          only reports what would move
 *   GET /api/cron/vocab-merge?run=1    merges
 *
 * With the `x-cron-secret` header. Run by hand, once, after a backup; no
 * scheduler calls it. The answer lists every link that moved: keep it.
 * Running it again is safe.
 */

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { checkCron } from '$lib/server/cronAuth.js';
import { mergeVocabDuplicates } from '$lib/server/translation/vocabMerge.js';

export const GET: RequestHandler = async ({ request, url, fetch }) => {
    const gate = checkCron(request, url, { required: true });
    if (!gate.ok) return json({ error: gate.error }, { status: gate.status });
    const dry = url.searchParams.get('run') !== '1';
    const pairs = await mergeVocabDuplicates(fetch, { dry });
    return json({ ok: pairs.every((p) => p.status !== 'failed'), dry, pairs });
};
