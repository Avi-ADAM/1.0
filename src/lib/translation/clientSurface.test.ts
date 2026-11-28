import { describe, it, expect, vi } from 'vitest';
import { lookupKey, lookupTranslations } from './clientSurface.svelte';

describe('lookupKey', () => {
    const groups = { project: [{ projectName: 'רקמת הלחם' }], openMission: [{ name: 'כתיבת תוכן' }] };

    it('is the same for the same set of strings, in any order and with repeats', () => {
        const reordered = {
            openMission: [{ name: 'כתיבת תוכן' }, { name: 'כתיבת  תוכן ' }],
            project: [{ projectName: 'רקמת הלחם' }]
        };
        expect(lookupKey(reordered, 'en')).toBe(lookupKey(groups, 'en'));
    });

    it('changes with the locale', () => {
        expect(lookupKey(groups, 'en')).not.toBe(lookupKey(groups, 'ar'));
    });

    it('is empty when there is nothing to look up — no request at all', () => {
        expect(lookupKey({ project: [] }, 'en')).toBe('');
    });
});

describe('lookupTranslations', () => {
    const payload = { translations: { locale: 'en', hits: {}, misses: [] }, pending: [] };

    it('posts the surface, the groups and the locale, and returns the payload', async () => {
        const fetcher = vi.fn(async () => new Response(JSON.stringify(payload), { status: 200 }));
        const res = await lookupTranslations('levCards', { project: [] }, 'en', fetcher as never);
        expect(res).toEqual(payload);
        const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
        expect(url).toBe('/api/translate/lookup');
        expect(JSON.parse(String(init.body))).toEqual({ surface: 'levCards', groups: { project: [] }, locale: 'en' });
    });

    it('fails soft into null — a refused, empty or broken answer leaves the page on source', async () => {
        const refused = vi.fn(async () => new Response('{}', { status: 429 }));
        const empty = vi.fn(async () => new Response(JSON.stringify({ translations: null, pending: [] })));
        const broken = vi.fn(async () => {
            throw new Error('offline');
        });
        for (const f of [refused, empty, broken]) {
            expect(await lookupTranslations('levCards', {}, 'en', f as never)).toBeNull();
        }
    });
});
