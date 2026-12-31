import { beforeEach, describe, expect, it, vi } from 'vitest';

/** The import and the server-side map, with Strapi and the Action System stubbed. */

const sendToSer = vi.fn();
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: (...args: unknown[]) => sendToSer(...args) }));
const on = { value: true };
vi.mock('./config.js', () => ({
    readsCache: () => on.value,
    writeEnabled: () => false,
    apiKey: () => '',
    stateDir: () => '',
    limits: () => ({ rpm: 10, rpd: 200, batch: 25, onDemandShare: 0.3, model: 'm', fallbackModels: [] })
}));

const { importReviewedVocab, reviewedVocabRows, warmVocab } = await import('./vocabImport.js');
const { clearVocabMaps, findVocabByName, getVocabMap, localizeVocabRows, vocabFor, vocabNames } = await import('./vocabMap.js');
const { VOCAB_REVIEWED } = await import('./vocab.js');
const { hashSource } = await import('$lib/translation/normalize.js');

const localized = (id: string, name: string, he: string) => ({
    id,
    attributes: { skillName: name, localizations: { data: [{ attributes: { locale: 'he', skillName: he } }] } }
});
const plain = (id: string, name: string) => ({ id, attributes: { skillName: name, localizations: { data: [] } } });
const SKILLS = [localized('1', 'Zzz weaving', 'אריגת זזז'), plain('2', 'סריגת זזז'), plain('3', 'קליעת זזז')];

/** Machine rows in the cache, by `lang` then source. */
let cached: Record<string, Record<string, string>> = {};

beforeEach(() => {
    on.value = true;
    cached = {};
    clearVocabMaps();
    sendToSer.mockReset();
    sendToSer.mockImplementation(async (vars: any, qid: string) => {
        if (qid === '482vocabSkills') {
            return { data: { skills: { data: SKILLS, meta: { pagination: { pageCount: 1 } } } } };
        }
        if (/^(48[345]|510)vocab/.test(qid)) return { data: {} };
        const rows = Object.entries(cached[vars.tgt] ?? {})
            .map(([source, text]) => ({ hash: hashSource(source), text }))
            .filter((r) => vars.hashes.includes(r.hash));
        return {
            data: {
                textTranslations: {
                    data: rows.map((r) => ({
                        id: '1',
                        attributes: { ...r, srcLang: 'he', tgtLang: vars.tgt, engine: 'gemini', quality: 'machine', mode: 'translate' }
                    }))
                }
            }
        };
    });
});

const ok = (data: unknown) => new Response(JSON.stringify({ success: true, data }), { status: 200 });

describe('reviewedVocabRows', () => {
    it('writes the list first, and Strapi Hebrew only where the list has none', () => {
        const rows = reviewedVocabRows({ Design: 'עיצוב', Cooking: 'בישול', Docker: 'דוקר' }, { Design: { he: 'עיצוב טוב', fr: 'Conception' } });
        expect(rows).toEqual([
            { source: 'Design', srcLang: 'en', tgtLang: 'he', text: 'עיצוב טוב', engine: 'glossary' },
            { source: 'Design', srcLang: 'en', tgtLang: 'fr', text: 'Conception', engine: 'glossary' },
            { source: 'Cooking', srcLang: 'en', tgtLang: 'he', text: 'בישול', engine: 'human' }
        ]);
    });
});

describe('importReviewedVocab', () => {
    it('sends every reviewed row through the action, as the service', async () => {
        const fetch = vi.fn(async (_url: string, init: any) => ok({ created: JSON.parse(init.body).params.rows.length, updated: 0, kept: 0, rejected: [] }));
        const report = await importReviewedVocab(fetch as never);
        const inList = Object.values(VOCAB_REVIEWED).reduce((n, texts) => n + Object.keys(texts).length, 0);
        expect(report.error).toBeUndefined();
        expect(report.rows).toBe(inList + 1);
        expect(report.created).toBe(report.rows);
        for (const [url, init] of fetch.mock.calls) {
            expect(url).toBe('/api/action');
            const body = JSON.parse(init.body);
            expect(body).toMatchObject({ actionKey: 'reviewTranslations', isSer: true });
            expect(body.params.rows.length).toBeLessThanOrEqual(100);
        }
    });

    it('a dry run writes nothing, and a refused write is reported, not thrown', async () => {
        const fetch = vi.fn(async () => new Response(JSON.stringify({ success: false, error: { message: 'Forbidden' } }), { status: 403 }));
        expect((await importReviewedVocab(fetch as never, { dry: true })).rows).toBeGreaterThan(0);
        expect(fetch).not.toHaveBeenCalled();
        expect((await importReviewedVocab(fetch as never)).error).toBe('Forbidden');
    });
});

it('warmVocab does nothing without an engine', async () => {
    const fetch = vi.fn();
    expect(await warmVocab(['סריגה'], fetch as never)).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
});

describe('the map on the server', () => {
    const fetch = globalThis.fetch;

    it('gives an English reader English, and a Hebrew one Strapi\'s Hebrew', async () => {
        cached = { en: { 'סריגת זזז': 'Zzz knitting' } };
        expect((await getVocabMap('en', fetch)).map['סריגת זזז']).toBe('Zzz knitting');
        expect((await getVocabMap('he', fetch)).map['Zzz weaving']).toBe('אריגת זזז');
    });

    it('sends a page only the names it shows', async () => {
        cached = { en: { 'סריגת זזז': 'Zzz knitting', 'קליעת זזז': 'Zzz braiding' } };
        const vocab = await vocabFor({ source: { attributes: { skills: { data: [SKILLS[1]] } } } }, 'en', fetch);
        expect(vocab).toEqual({ locale: 'en', map: { 'סריגת זזז': 'Zzz knitting' } });
    });

    it('still names a Hebrew page from its own payload when the surface is off', async () => {
        on.value = false;
        expect((await vocabFor({ source: SKILLS }, 'he', fetch)).map).toEqual({ 'Zzz weaving': 'אריגת זזז' });
        expect(await vocabNames(SKILLS.slice(0, 1), 'skillName', 'he', fetch)).toEqual(['אריגת זזז']);
        expect(await vocabNames(SKILLS.slice(0, 1), 'skillName', 'en', fetch)).toEqual(['Zzz weaving']);
    });

    it('names rows for a picker, and keeps what was typed beside it', async () => {
        cached = { en: { 'סריגת זזז': 'Same', 'קליעת זזז': 'Same' } };
        const rows = await localizeVocabRows(SKILLS, 'skillName', 'en', fetch);
        expect(rows.map((r) => r.attributes.skillName)).toEqual(['Zzz weaving', 'Same', 'קליעת זזז']);
        expect(rows.map((r) => (r.attributes as any).baseName)).toEqual(['Zzz weaving', 'סריגת זזז', 'קליעת זזז']);
        expect(rows.every((r) => r.attributes.localizations.data.length === 0)).toBe(true);
    });

    it('leaves the rows alone when there is no map, except for Strapi\'s Hebrew', async () => {
        on.value = false;
        expect(await localizeVocabRows(SKILLS, 'skillName', 'ar', fetch)).toEqual(SKILLS);
        const he = await localizeVocabRows(SKILLS, 'skillName', 'he', fetch);
        expect(he.map((r) => r.attributes.skillName)).toEqual(['אריגת זזז', 'סריגת זזז', 'קליעת זזז']);
    });
});

describe('finding a name that is already in the catalog', () => {
    const fetch = globalThis.fetch;

    it('finds it in every language, whatever it was typed in', async () => {
        const words = { en: 'Zzz knitting', ar: 'حياكة', ru: 'Вязание', es: 'Tejido zzz', fr: 'Tricot zzz', zh: '编织', hi: 'बुनाई', ja: '編み物' };
        cached = Object.fromEntries(Object.entries(words).map(([l, text]) => [l, { 'סריגת זזז': text }]));
        for (const text of [...Object.values(words), 'סריגת זזז', '  zzz   KNITTING ']) {
            expect(await findVocabByName('skillName', text, fetch), text).toEqual({ id: '2', label: 'סריגת זזז' });
        }
        expect((await findVocabByName('skillName', 'אריגת זזז', fetch))?.id).toBe('1');
    });

    it('leaves the rest, and everything while the surface is off, to the semantic search', async () => {
        expect(await findVocabByName('skillName', 'Crochet', fetch)).toBeNull();
        expect(await findVocabByName('roleDescription', 'סריגת זזז', fetch)).toBeNull();
        on.value = false;
        expect(await findVocabByName('skillName', 'סריגת זזז', fetch)).toBeNull();
    });
});
