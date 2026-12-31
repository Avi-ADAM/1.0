/**
 * A rikma's name is a brand or a description, judged name by name (§21 of
 * docs/inprogress/PLAN_UGC_TRANSLATION.md): from the request to the stored row.
 */
import { describe, it, expect, vi } from 'vitest';
import { collectFromEntity } from '$lib/translation/collect.js';
import { hashFor, hashSource } from '$lib/translation/normalize.js';
import { prepareRow } from '$lib/server/actions/configs/cacheTranslations.js';
import { buildPrompt, geminiEngine, type TranslateEngine } from './gemini.js';
import { fillTranslations } from './fill.js';

const BRAND = 'Event by Click';
const WORDS = 'הקבוצה של השכונה';

const answer = (kind: 'brand' | 'descriptive' | undefined, detected: string, out: object): TranslateEngine =>
    async (items) => items.map((i) => ({ id: i.id, detected, kind, out: out as never }));

describe('asking', () => {
    it('collects a name under its own hash, apart from the same words as prose', () => {
        const [name] = collectFromEntity('project', { id: 1, projectName: BRAND });
        const [title] = collectFromEntity('matanot', { id: 1, name: BRAND });
        expect(name).toMatchObject({ mode: 'name', hash: hashFor(BRAND, 'name') });
        expect(title.hash).toBe(hashSource(BRAND));
        expect(name.hash).not.toBe(title.hash);
    });

    it('explains brand and description only when a name is in the batch', () => {
        expect(buildPrompt([{ id: 'x', mode: 'name', text: BRAND }], ['he'])).toContain('NAME OF A GROUP');
        expect(buildPrompt([{ id: 'x', mode: 'translate', text: BRAND }], ['he'])).not.toContain('NAME OF A GROUP');
    });

    it('requires a verdict from the model, and reads it back', async () => {
        const reply = { items: [{ id: 'x', detected: 'en', kind: 'brand', out: { he: 'איוונט ביי קליק' } }] };
        const transport = vi.fn(async (_url: unknown, _init?: RequestInit) =>
            new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] }))
        );
        const engine = geminiEngine({ apiKey: 'k', model: 'm', transport: transport as never });
        const [res] = await engine([{ id: 'x', mode: 'name', text: BRAND }], ['he']);
        expect(res.kind).toBe('brand');
        const sent = JSON.parse(String(transport.mock.calls[0][1]?.body));
        expect(sent.generationConfig.responseSchema.properties.items.items.required).toContain('kind');
    });
});

describe('the rikma said so itself', () => {
    it('a brand is asked for by sound and kept as a brand, whatever the model thinks', async () => {
        const prompt = buildPrompt([{ id: 'x', mode: 'brand', text: BRAND }], ['he']);
        expect(prompt).toContain('BRAND NAME OF A GROUP');
        expect(prompt).not.toContain('First decide "kind"');
        const out = await fillTranslations([{ source: BRAND, mode: 'brand' }], {
            engine: answer(undefined, 'en', { he: 'איוונט ביי קליק' }),
            targets: ['he'],
            forLocale: 'he'
        });
        expect(out.rows[0]).toMatchObject({ mode: 'transliterate', hash: hashFor(BRAND, 'brand') });
        expect(hashFor(BRAND, 'brand')).not.toBe(hashFor(BRAND, 'name'));
    });
});

describe('storing', () => {
    it('keeps a brand as transliterate and a description as translate', async () => {
        const brand = await fillTranslations([{ source: BRAND, mode: 'name' }], {
            engine: answer('brand', 'en', { he: 'איוונט ביי קליק' }),
            targets: ['he'],
            forLocale: 'he'
        });
        expect(brand.rows[0]).toMatchObject({ mode: 'transliterate', hash: hashFor(BRAND, 'name') });
        expect(brand.hits[hashFor(BRAND, 'name')].mode).toBe('transliterate');

        const words = await fillTranslations([{ source: WORDS, mode: 'name' }], {
            engine: answer('descriptive', 'he', { en: 'The neighbourhood group' }),
            targets: ['en']
        });
        expect(words.rows[0]).toMatchObject({ mode: 'translate', text: 'The neighbourhood group' });
    });

    it('stores nothing for a name that came back unjudged', async () => {
        const out = await fillTranslations([{ source: BRAND, mode: 'name' }], {
            engine: answer(undefined, 'en', { he: 'אירוע בלחיצה' }),
            targets: ['he']
        });
        expect(out.rows).toEqual([]);
        expect(out.unfilled).toEqual([hashFor(BRAND, 'name')]);
    });

    it('accepts a brand kept as written in another language, but not prose', () => {
        const row = { hash: 'h', srcLang: 'en', tgtLang: 'es', source: BRAND, text: BRAND, engine: 'gemini' };
        expect(prepareRow({ ...row, mode: 'transliterate' })).toHaveProperty('row');
        expect(prepareRow({ ...row, mode: 'translate' })).toHaveProperty('reason');
    });
});
