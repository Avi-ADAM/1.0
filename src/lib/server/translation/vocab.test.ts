import { describe, it, expect, vi } from 'vitest';

vi.mock('./config.js', () => ({
    readsCache: () => true,
    stateDir: () => '',
    limits: () => ({ rpm: 10, rpd: 200, batch: 25, onDemandShare: 0.3, model: 'm', fallbackModels: [] })
}));

const {
    VOCAB_KEEP,
    VOCAB_KINDS,
    VOCAB_REVIEWED,
    composeVocabMap,
    isVocabCacheLocale,
    strapiHebrew,
    vocabClashes,
    vocabRows,
    vocabSourceLang,
    vocabStrings
} = await import('./vocab.js');
const { BACKFILL_SOURCES, stringsForNode } = await import('./backfillSources.js');
const { hashSource } = await import('$lib/translation/normalize.js');

const skill = VOCAB_KINDS.find((k) => k.entityKey === 'skill')!;
const page = {
    data: {
        skills: {
            data: [
                { id: '1', attributes: { skillName: '  Web   development ' } },
                { id: '2', attributes: { skillName: 'x' } },
                { id: '3', attributes: { skillName: 'UX design' } }
            ],
            meta: { pagination: { page: 1, pageSize: 200, pageCount: 1, total: 3 } }
        }
    }
};

describe('the catalog as a translation surface', () => {
    it('hashes the normalised name as it was typed, and skips what is not worth a request', () => {
        const strings = vocabStrings(skill, vocabRows(skill, page));
        expect(strings.map((s) => s.source)).toEqual(['Web development', 'UX design']);
        expect(strings[0].hash).toBe(hashSource('Web development'));
    });

    it('the walker produces exactly the strings the vocab endpoint looks up', () => {
        const source = BACKFILL_SOURCES.find((s) => s.key === 'vocab:skill')!;
        expect(source.surfaces).toEqual(['vocabulary']);
        const walked = source
            .rowsOf(page)
            .flatMap((node) => stringsForNode(source, node, () => true))
            .map((s) => s.hash);
        const served = vocabStrings(skill, vocabRows(skill, page)).map((s) => s.hash);
        expect(walked).toEqual(served);
    });

    it('has one source per catalog collection', () => {
        const keys = BACKFILL_SOURCES.map((s) => s.key).filter((k) => k.startsWith('vocab:'));
        expect(keys.sort()).toEqual(['vocab:mashaabim', 'vocab:skill', 'vocab:tafkidim', 'vocab:vallue', 'vocab:workWay']);
    });

    it('serves every language, Hebrew and English included', () => {
        expect(['he', 'en', 'ar', 'ru', 'es', 'fr', 'zh', 'hi', 'ja'].every(isVocabCacheLocale)).toBe(true);
        expect(isVocabCacheLocale('de')).toBe(false);
    });

    it('never sends a product name to the machine', () => {
        const rows = [{ attributes: { skillName: 'Docker' } }, { attributes: { skillName: 'Gardening' } }];
        expect(vocabStrings(skill, rows).map((s) => s.source)).toEqual(['Gardening']);
    });
});

describe('the reviewed list', () => {
    const entries = Object.entries(VOCAB_REVIEWED);

    it('never both keeps a name and translates it', () => {
        expect(entries.filter(([name]) => VOCAB_KEEP.has(name))).toEqual([]);
    });

    it('holds only known languages and no empty text', () => {
        for (const [name, texts] of entries) {
            for (const [lang, text] of Object.entries(texts)) {
                expect(isVocabCacheLocale(lang), `${name}: ${lang}`).toBe(true);
                expect(text?.trim(), `${name}: ${lang}`).toBeTruthy();
            }
        }
    });

    it('leaves no Hebrew letters in another language', () => {
        const bad = entries.flatMap(([name, texts]) =>
            Object.entries(texts).filter(([lang, text]) => lang !== 'he' && /[\u0590-\u05ff]/.test(text ?? '')).map(([lang]) => `${name}: ${lang}`)
        );
        expect(bad).toEqual([]);
    });
});

describe('what one reader gets for a name', () => {
    const strings = vocabStrings(skill, [
        { attributes: { skillName: 'פינוי הובלות' } },
        { attributes: { skillName: 'Beekeeping' } }
    ]);
    const [he, en] = strings;
    const hit = (text: string, quality = 'machine') => ({ text, srcLang: 'he', engine: 'gemini', quality }) as never;
    const none = { hits: {}, list: {} };

    it('an English reader reads English for a name typed in Hebrew', () => {
        const map = composeVocabMap({ ...none, strings, locale: 'en', hits: { [he.hash]: hit('Moving and clearance') } });
        expect(map).toEqual({ [he.source]: 'Moving and clearance' });
    });

    it('a machine row never rewrites a name already in the reader\'s language', () => {
        const map = composeVocabMap({ ...none, strings, locale: 'he', hits: { [he.hash]: hit('הובלות ופינוי') } });
        expect(map[he.source]).toBeUndefined();
    });

    it('reviewed beats the list, the list beats Strapi, Strapi beats the machine', () => {
        const hebrew = { [en.source]: 'סטראפי' };
        const list = { [en.source]: { he: 'הרשימה' } };
        const machine = { [en.hash]: hit('מכונה') };
        const at = (o: object) => composeVocabMap({ strings, locale: 'he', hits: {}, list: {}, ...o })[en.source];
        expect(at({ hits: machine })).toBe('מכונה');
        expect(at({ hits: machine, hebrew })).toBe('סטראפי');
        expect(at({ hits: machine, hebrew, list })).toBe('הרשימה');
        expect(at({ hits: { [en.hash]: hit('נבדק', 'reviewed') }, hebrew, list })).toBe('נבדק');
    });

    it('falls back to English, not Hebrew, when the reader\'s own language is missing', () => {
        const map = composeVocabMap({ ...none, strings, locale: 'ru', english: { [he.hash]: hit('Moving') } });
        expect(map).toEqual({ [he.source]: 'Moving' });
    });
});

describe('strapiHebrew', () => {
    const row = (name: string, text: string, locale?: string) => ({
        attributes: { skillName: name, localizations: { data: [{ attributes: { skillName: text, locale } }] } }
    });

    it('takes the Hebrew localization, with or without its locale', () => {
        expect(strapiHebrew(skill, [row('Design', 'עיצוב', 'he'), row('Cooking', 'בישול')])).toEqual({
            Design: 'עיצוב',
            Cooking: 'בישול'
        });
    });

    it('ignores one that is not Hebrew', () => {
        expect(strapiHebrew(skill, [row('Design', 'Design work', 'he'), row('Cooking', 'طبخ', 'ar')])).toEqual({});
    });
});

describe('two rows that read the same', () => {
    it('keeps the second one as typed, so a picker never attaches the wrong row', () => {
        const map = { סוולט: 'Svelte', עיצוב: 'Design' };
        expect([...vocabClashes([['Svelte', 'סוולט', 'עיצוב']], map)]).toEqual(['סוולט']);
        expect([...vocabClashes([['א', 'ב']], { א: 'Same', ב: 'Same' })]).toEqual(['ב']);
    });

    it('does not mind the same word in two collections', () => {
        expect(vocabClashes([['א'], ['Same']], { א: 'Same' }).size).toBe(0);
    });
});

it('tells the language a name was typed in', () => {
    expect(['ניהול', 'Management', 'إدارة', 'Управление', '管理', 'प्रबंधन', 'チーム管理'].map(vocabSourceLang)).toEqual([
        'he',
        'en',
        'ar',
        'ru',
        'zh',
        'hi',
        'ja'
    ]);
});
