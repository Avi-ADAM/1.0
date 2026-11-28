import { describe, it, expect } from 'vitest';
import { sanitizeGroups, MAX_ROWS_PER_ENTITY } from './lookup.js';
import { collect } from '$lib/translation/collect.js';

describe('sanitizeGroups — a caller cannot widen what is translatable', () => {
    it('keeps manifest entities and flat string/number fields', () => {
        expect(sanitizeGroups({ project: [{ id: 9, projectName: 'רקמת הלחם' }] })).toEqual({
            project: [{ id: 9, projectName: 'רקמת הלחם' }]
        });
    });

    it('drops an entity the manifest does not name, and nested values', () => {
        const out = sanitizeGroups({
            forum: [{ subject: 'שלום' }],
            openMission: [{ name: 'כתיבה', descrip: { evil: true }, list: ['a'] }, 'x', null, [1]]
        });
        expect(out).toEqual({ openMission: [{ name: 'כתיבה' }] });
    });

    it('drops a field the manifest does not name — collect() never hashes it', () => {
        const strings = collect(sanitizeGroups({ user: [{ username: 'דנה', password: 'secret value' }] }) as never);
        expect(strings.map((s) => s.field)).toEqual(['username']);
    });

    it('caps the rows per entity', () => {
        const rows = Array.from({ length: MAX_ROWS_PER_ENTITY + 50 }, (_, i) => ({ name: `משימה ${i}` }));
        expect(sanitizeGroups({ openMission: rows }).openMission).toHaveLength(MAX_ROWS_PER_ENTITY);
    });

    it('answers junk with nothing', () => {
        for (const junk of [null, undefined, 'x', 3, [], { project: 'nope' }]) {
            const out = sanitizeGroups(junk);
            expect(Object.values(out).flat()).toEqual([]);
        }
    });
});
