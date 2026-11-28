import { describe, it, expect } from 'vitest';
import { levGroups, translateRowText, rowTextSources } from './levTranslations';
import { rowSubtitle } from './cards/cardKinds.js';
import { collect } from '$lib/translation/collect.js';
import type { PageTranslations } from '$lib/translation/pageTranslations.svelte';

const paths = (items: unknown[]) =>
    collect(levGroups(items) as never)
        .map((s) => `${s.path}=${s.source}`)
        .sort();

describe('levGroups — what on a lev card is looked up', () => {
    it("takes a pending mission's name, its row description and its rikma", () => {
        const item = {
            ani: 'pends',
            id: '5',
            name: 'כתיבת תוכן',
            descrip: '<p>עשרה   מאמרים</p>',
            projectName: 'רקמת הלחם',
            username: 'דנה'
        };
        expect(paths([item])).toEqual([
            `openMission.descrip=${rowSubtitle(item)}`,
            'openMission.name=כתיבת תוכן',
            'project.projectName=רקמת הלחם'
        ]);
    });

    it('never looks up a person — a name is transliterated, not translated (§4.3)', () => {
        const items = [
            { ani: 'askedcoin', username: 'תמר', openName: 'ניהול קהילה' },
            { ani: 'walcomen', username: 'מיכל', details: 'ברוכה הבאה', projectName: 'גינת הקהילה' },
            { ani: 'wishoffer', volunteerName: 'ליאור', missionName: 'הסעה לבית החולים' },
            { ani: 'stipend', stipend: { recipientName: 'שי', funderName: 'רון' } }
        ];
        const sources = collect(levGroups(items) as never).map((s) => s.source);
        for (const person of ['תמר', 'מיכל', 'ליאור', 'שי', 'רון']) expect(sources).not.toContain(person);
        expect(sources).toEqual(expect.arrayContaining(['ניהול קהילה', 'גינת הקהילה', 'הסעה לבית החולים']));
    });

    it("sorts a resource's and a product's name under their own entity", () => {
        expect(paths([{ ani: 'huca', mashname: 'רמקולים' }, { ani: 'sale', name: 'סדנת אפייה' }])).toEqual([
            'matanot.name=סדנת אפייה',
            'openMashaabim.name=רמקולים'
        ]);
    });

    it('leaves out a kind whose name is not in the manifest (a profit split)', () => {
        expect(paths([{ ani: 'haluk', name: 'חלוקת רווחי אוגוסט' }])).toEqual([]);
    });

    it('survives junk', () => {
        expect(paths([null, 3, 'x', { ani: 'pends', name: { data: null } }])).toEqual([]);
        expect(levGroups(undefined)).toEqual({ project: [], openMission: [], openMashaabim: [], matanot: [] });
    });
});

const fakeTr = (map: Record<string, string>) =>
    ({ textFor: (s: string | null | undefined) => (s ? (map[s] ?? s) : '') }) as unknown as PageTranslations;

describe('translateRowText', () => {
    const tr = fakeTr({ 'כתיבת תוכן': 'Content writing' });

    it('swaps a text that was looked up, and leaves any other alone', () => {
        expect(translateRowText({ text: 'כתיבת תוכן' }, tr)).toEqual({ text: 'Content writing' });
        expect(translateRowText({ text: 'דנה' }, tr)).toEqual({ text: 'דנה' });
    });

    it("swaps a template's string params, never its key", () => {
        const rt = { key: 'lev.list.sub.offeredOn', params: { name: 'כתיבת תוכן', count: 3 } };
        expect(translateRowText(rt, tr)).toEqual({
            key: 'lev.list.sub.offeredOn',
            params: { name: 'Content writing', count: 3 }
        });
    });

    it('is the identity with no translations (a card outside the lev page)', () => {
        const rt = { text: 'כתיבת תוכן' };
        expect(translateRowText(rt, null)).toBe(rt);
        expect(translateRowText(null, tr)).toBeNull();
    });
});

describe('rowTextSources', () => {
    it("lists a row's texts and string params, for the list's one note", () => {
        expect(rowTextSources({ text: 'א' }, { key: 'k', params: { name: 'ב', count: 2 } }, null)).toEqual(['א', 'ב']);
    });
});
