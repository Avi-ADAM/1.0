import { describe, it, expect, afterEach } from 'vitest';
import { findVocabRow, localizeVocab, primeVocab, vocabLabel, vocabName, _setVocabMap } from './vocab.svelte';
import { applyLocalization } from '$lib/utils/localizationUtils';

afterEach(() => {
    for (const l of ['ar', 'he', 'en'] as const) _setVocabMap(l, undefined);
});

const web = {
    id: '1',
    attributes: {
        skillName: 'Web development',
        localizations: { data: [{ attributes: { skillName: 'פיתוח אתרים' } }] }
    }
};
const typedInHebrew = { id: '2', attributes: { skillName: 'ניהול', localizations: { data: [] } } };

describe('vocabName', () => {
    it('falls back to the name as typed when there is no row', () => {
        expect(vocabName('Web development', 'ar')).toBe('Web development');
    });

    it('finds the translation by the normalised name, in every language', () => {
        _setVocabMap('ar', { 'Web development': 'تطوير المواقع' });
        _setVocabMap('en', { ניהול: 'Management' });
        expect(vocabName(' Web  development', 'ar')).toBe('تطوير المواقع');
        expect(vocabName('ניהול', 'en')).toBe('Management');
        expect(vocabName('Web development', 'he')).toBe('Web development');
    });
});

describe('vocabLabel', () => {
    it('shows English for a name typed in Hebrew', () => {
        _setVocabMap('en', { ניהול: 'Management' });
        expect(vocabLabel(typedInHebrew, 'skillName', 'en')).toBe('Management');
    });

    it('uses Strapi\'s Hebrew until the map is there, and only for he', () => {
        expect(vocabLabel(web, 'skillName', 'he')).toBe('פיתוח אתרים');
        expect(vocabLabel(web, 'skillName', 'ru')).toBe('Web development');
        _setVocabMap('he', { 'Web development': 'בניית אתרים' });
        expect(vocabLabel(web, 'skillName', 'he')).toBe('בניית אתרים');
    });

    it('labels a chip the way the picker\'s own list labels that row', () => {
        _setVocabMap('en', { ניהול: 'Management' });
        const listed = [{ id: 2, attributes: { skillName: 'ניהול', baseName: 'ניהול' } }];
        expect(vocabLabel(typedInHebrew, 'skillName', 'en', listed)).toBe('ניהול');
        expect(vocabLabel(typedInHebrew, 'skillName', 'en', [])).toBe('Management');
    });
});

describe('leading a chip back to its row', () => {
    it('finds it by the name shown, the name typed, or Strapi\'s Hebrew', () => {
        _setVocabMap('en', { ניהול: 'Management' });
        const rows = [web, typedInHebrew];
        for (const text of ['Management', 'ניהול']) expect(findVocabRow(rows, 'skillName', text, 'en')?.id).toBe('2');
        expect(findVocabRow(rows, 'skillName', 'פיתוח אתרים', 'en')?.id).toBe('1');
        expect(findVocabRow(rows, 'skillName', 'Something new', 'en')).toBeUndefined();
    });

    it('prefers the row that shows the text over one that was only typed that way', () => {
        _setVocabMap('en', { Lead: 'Leading', מוביל: 'Lead' });
        const rows = [
            { id: '1', attributes: { skillName: 'Lead' } },
            { id: '2', attributes: { skillName: 'מוביל' } }
        ];
        expect(findVocabRow(rows, 'skillName', 'Lead', 'en')?.id).toBe('2');
    });
});

it('a page\'s own names are there before the map is', () => {
    primeVocab(() => ({ locale: 'en', map: { ניהול: 'Management' } }));
    expect(vocabName('ניהול', 'en')).toBe('Management');
});

it('localizeVocab leaves the rows it was given alone, and does not localize twice', () => {
    _setVocabMap('en', { ניהול: 'Management', Management: 'wrong' });
    const once = localizeVocab([typedInHebrew], 'skillName', 'en');
    const twice = localizeVocab(once, 'skillName', 'en');
    expect(typedInHebrew.attributes.skillName).toBe('ניהול');
    expect(twice[0].attributes).toMatchObject({ skillName: 'Management', baseName: 'ניהול' });
});

it('a row named for one language is named again when the reader switches', () => {
    _setVocabMap('en', { ניהול: 'Management' });
    _setVocabMap('ar', { ניהול: 'إدارة' });
    const [en] = localizeVocab([typedInHebrew], 'skillName', 'en');
    expect(vocabLabel(en, 'skillName', 'en')).toBe('Management');
    expect(vocabLabel(en, 'skillName', 'ar')).toBe('إدارة');
    expect(vocabLabel(en, 'skillName', 'he')).toBe('ניהול');
    expect(localizeVocab([en], 'skillName', 'ar')[0].attributes).toMatchObject({ skillName: 'إدارة', baseName: 'ניהול' });
    // A name just typed says nothing of its language, and stays as it is.
    expect(vocabLabel({ id: '3', attributes: { skillName: 'ניהול', baseName: 'ניהול' } }, 'skillName', 'en')).toBe('ניהול');
});

describe('applyLocalization', () => {
    it('reads the catalog, not the Hebrew localization', () => {
        _setVocabMap('ar', { 'Web development': 'تطوير المواقع' });
        expect(applyLocalization({ data: [web] }, 'ar').data[0].attributes.skillName).toBe('تطوير المواقع');
        expect(applyLocalization({ data: [web] }, 'he').data[0].attributes.skillName).toBe('פיתוח אתרים');
    });
});
