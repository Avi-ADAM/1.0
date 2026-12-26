import { beforeEach, describe, expect, it, vi } from 'vitest';

const deleteVectors = vi.fn();
vi.mock('$lib/embed/pinecone', () => ({ deleteVectors: (...a: any[]) => deleteVectors(...a) }));
vi.mock('./vocabMap.js', () => ({ clearVocabMaps: () => {} }));

import { VOCAB_MERGES, mergeVocabDuplicates } from './vocabMerge.js';
import { isHiddenVocab } from '$lib/translation/vocabHidden.js';

const answer = (pick: (params: any) => any) =>
    vi.fn(async (_url: string, init: any) => {
        const data = pick(JSON.parse(init.body).params);
        return new Response(JSON.stringify(data ? { success: true, data } : { success: false, error: { message: 'no' } }));
    }) as any;

beforeEach(() => deleteVectors.mockReset());

describe('merging the duplicates', () => {
    it('names each row once: nothing is merged twice or into a row that goes', () => {
        const all = VOCAB_MERGES.flatMap((m) => [m.keep, ...m.drop].map(([id]) => `${m.entity} ${id}`));
        expect(new Set(all).size).toBe(all.length);
        expect(VOCAB_MERGES.flatMap((m) => [m.keep, ...m.drop]).filter(([, name]) => isHiddenVocab(name))).toEqual([]);
    });

    it('is a dry run unless told otherwise', async () => {
        const fetch = answer((p) => ({ status: p.dry ? 'would-merge' : 'merged', moved: {}, was: {} }));
        const report = await mergeVocabDuplicates(fetch);
        expect(report.every((r) => r.status === 'would-merge')).toBe(true);
        expect(deleteVectors).not.toHaveBeenCalled();
    });

    it('takes a merged row out of the similar-names search, and goes on past one that failed', async () => {
        const fetch = answer((p) => (p.dropId === '407' ? null : { status: p.dropId === '325' ? 'changed' : 'merged', moved: {}, was: {} }));
        const report = await mergeVocabDuplicates(fetch, { dry: false });
        expect(report.filter((r) => r.status === 'failed').map((r) => r.drop)).toEqual(['סוולט (407)']);
        const gone = deleteVectors.mock.calls.map(([ns, ids]) => `${ns} ${ids}`);
        expect(gone).toContain('roles 171');
        expect(gone).toContain('work_ways 122');
        expect(gone).not.toContain('skills 407');
        expect(gone).not.toContain('skills 325');
    });
});
