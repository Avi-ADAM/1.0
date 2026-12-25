import { describe, expect, it, vi } from 'vitest';
import { prepareReviewedRow, reviewTranslationsConfig } from './reviewTranslations.js';
import { cacheKey, hashSource } from '$lib/translation/normalize.js';

const row = { source: 'Design', srcLang: 'en', tgtLang: 'he', text: 'עיצוב', engine: 'glossary' };
const key = cacheKey('en', 'he', hashSource('Design'));

/** Runs the handler against a cache that holds `existing`. */
async function run(rows: object[], existing: object[] = []) {
    const execute = vi.fn(async (qid: string, _vars: unknown) =>
        qid === '313translationsByKeys'
            ? { data: { textTranslations: { data: existing.map((attributes, i) => ({ id: String(i + 7), attributes })) } } }
            : { data: {} }
    );
    const result = await (reviewTranslationsConfig.graphqlOperation as any)({ rows }, { jwt: 'j', fetch }, { strapi: { execute } });
    const writes = execute.mock.calls.filter(([qid]) => qid !== '313translationsByKeys');
    return { result, writes };
}

describe('reviewTranslations', () => {
    it('is closed to everyone but the service', () => {
        expect(reviewTranslationsConfig.access).toEqual(['serviceAdmin']);
    });

    it('creates a reviewed row when there is none', async () => {
        const { result, writes } = await run([row]);
        expect(result).toMatchObject({ created: 1, updated: 0, kept: 0 });
        expect(writes[0]).toEqual(['314createTextTranslation', expect.objectContaining({ key, text: 'עיצוב', quality: 'reviewed', engine: 'glossary' }), 'j', fetch]);
    });

    it('replaces a machine row', async () => {
        const { result, writes } = await run([row], [{ key, text: 'דיזיין', quality: 'machine', engine: 'gemini' }]);
        expect(result.updated).toBe(1);
        expect(writes[0].slice(0, 2)).toEqual(['501reviewTextTranslation', { id: '7', text: 'עיצוב', engine: 'glossary', quality: 'reviewed' }]);
    });

    it('never replaces what a person wrote', async () => {
        const { result, writes } = await run([row], [{ key, text: 'עיצוב גרפי', quality: 'reviewed', engine: 'human' }]);
        expect(result.kept).toBe(1);
        expect(writes).toEqual([]);
    });

    it('a row that came from the list follows the list, and Strapi Hebrew does not touch it', async () => {
        const existing = [{ key, text: 'ישן', quality: 'reviewed', engine: 'glossary' }];
        expect((await run([row], existing)).result.updated).toBe(1);
        expect((await run([{ ...row, engine: 'human' }], existing)).result.kept).toBe(1);
        expect((await run([{ ...row, text: 'ישן' }], existing)).result.kept).toBe(1);
    });

    it('takes a loan word and a spelling fixed in its own language, which the machine gate refuses', () => {
        expect('row' in prepareReviewedRow({ ...row, tgtLang: 'fr', text: 'Design' })).toBe(true);
        expect('row' in prepareReviewedRow({ source: 'שידרוג', srcLang: 'he', tgtLang: 'he', text: 'שדרוג' })).toBe(true);
    });

    it('refuses an unknown language, an empty text and markup', () => {
        for (const bad of [{ tgtLang: 'de' }, { text: ' ' }, { text: '<b>עיצוב</b>' }]) {
            expect('reason' in prepareReviewedRow({ ...row, ...bad })).toBe(true);
        }
    });
});
