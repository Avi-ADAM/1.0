import { beforeEach, describe, expect, it, vi } from 'vitest';
import { collectFromEntity } from '$lib/translation/collect.js';
import { hashFor, hashSource } from '$lib/translation/normalize.js';

const send = vi.fn();
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: (...a: unknown[]) => send(...a) }));

const { applyNameKinds, getNameKinds, resetNameKinds, toNameKinds, withNameKinds } = await import('./nameKinds.js');

const row = (projectName: string, nameKind: string | null) => ({ id: '1', attributes: { projectName, nameKind } });
const answer = (...rows: unknown[]) => ({ data: { projects: { data: rows } } });
const name = (projectName: string) => collectFromEntity('project', { id: 1, projectName });
const fetch = globalThis.fetch;

beforeEach(() => {
    resetNameKinds();
    send.mockReset();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('applyNameKinds', () => {
    const kinds = toNameKinds([row(' Weave  Lab ', 'brand'), row('הקבוצה של השכונה', 'descriptive'), row('Silent', null)]);

    it('asks about a brand as a brand and about a description as prose', () => {
        expect(applyNameKinds(name('Weave Lab'), kinds)[0]).toMatchObject({ mode: 'brand', hash: hashFor('Weave Lab', 'brand') });
        expect(applyNameKinds(name('הקבוצה של השכונה'), kinds)[0]).toMatchObject({ mode: 'translate', hash: hashSource('הקבוצה של השכונה') });
    });

    it('leaves a name nobody spoke about to the engine, and never touches prose', () => {
        expect(applyNameKinds(name('Silent'), kinds)).toEqual(name('Silent'));
        const title = collectFromEntity('matanot', { id: 1, name: 'Weave Lab' });
        expect(applyNameKinds(title, kinds)).toEqual(title);
    });
});

describe('getNameKinds', () => {
    it('asks once for a few minutes, and not at all when the page has no name', async () => {
        send.mockResolvedValue(answer(row('Weave Lab', 'brand')));
        await withNameKinds(collectFromEntity('matanot', { id: 1, name: 'Weave Lab' }), fetch);
        expect(send).not.toHaveBeenCalled();
        expect((await withNameKinds(name('Weave Lab'), fetch))[0].mode).toBe('brand');
        await getNameKinds(fetch);
        expect(send).toHaveBeenCalledTimes(1);
    });

    it('a failed read leaves the names to the engine, and the page up', async () => {
        send.mockRejectedValue(new Error('down'));
        expect((await withNameKinds(name('Weave Lab'), fetch))[0].mode).toBe('name');
        expect((await withNameKinds(name('Weave Lab'), fetch))[0].mode).toBe('name');
        expect(send).toHaveBeenCalledTimes(1);
    });
});
