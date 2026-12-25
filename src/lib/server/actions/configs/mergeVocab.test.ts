import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { mergeVocabConfig } from './mergeVocab.js';
import { VOCAB_LINKS } from '../../../../routes/api/send/vocabLinks.js';

type Row = { name: string; publishedAt: string | null; links: Record<string, string[]> };

/** A small Strapi: pages what it reads, sets what it is given. `lose` drops one id on write. */
function strapiOf(rows: Record<string, Row>, lose?: string) {
    const execute = vi.fn(async (qid: string, v: any) => {
        const row = rows[v.id];
        if (qid === '506updateSkillLinks') {
            for (const [k, value] of Object.entries(v.data)) {
                if (k === 'publishedAt') row.publishedAt = value as null;
                else row.links[k] = (value as string[]).filter((id) => id !== lose);
            }
            return { data: {} };
        }
        if (!row) return { data: { skill: { data: null } } };
        const attributes: any = { skillName: row.name, publishedAt: row.publishedAt };
        for (const r of Object.keys(VOCAB_LINKS.skill.links)) {
            attributes[r] = { data: (row.links[r] ?? []).slice(v.start, v.start + v.limit).map((id) => ({ id })) };
        }
        return { data: { skill: { data: { id: v.id, attributes } } } };
    });
    return execute;
}

const params = { entity: 'skill', keepId: '1', keepName: 'Svelte', dropId: '407', dropName: 'סוולט' };
const run = (execute: any, over = {}) =>
    (mergeVocabConfig.graphqlOperation as any)({ ...params, ...over }, { jwt: 'j', fetch }, { strapi: { execute } });
const many = Array.from({ length: 250 }, (_, i) => String(i + 1000));
const catalog = (): Record<string, Row> => ({
    '1': { name: 'Svelte', publishedAt: 'x', links: { users: ['5', ...many], missions: ['9'] } },
    '407': { name: 'סוולט ', publishedAt: 'x', links: { users: ['5', '6'], pendms: ['3'] } }
});

describe('mergeVocab', () => {
    it('is closed to everyone but the service', () => {
        expect(mergeVocabConfig.access).toEqual(['serviceAdmin']);
    });

    it('moves the links, loses none, and takes the duplicate down', async () => {
        const rows = catalog();
        const res = await run(strapiOf(rows));
        expect(res).toEqual({ status: 'merged', moved: { users: ['6'], pendms: ['3'] }, was: { users: ['5', '6'], pendms: ['3'] } });
        expect(rows['1'].links).toEqual({ users: ['5', ...many, '6'], missions: ['9'], pendms: ['3'] });
        expect(rows['407']).toMatchObject({ publishedAt: null, links: { users: [], pendms: [] } });
    });

    it('a dry run writes nothing', async () => {
        const execute = strapiOf(catalog());
        expect((await run(execute, { dry: true })).status).toBe('would-merge');
        expect(execute.mock.calls.every(([qid]) => qid === '502skillLinks')).toBe(true);
    });

    it('leaves the duplicate alone when a link did not arrive', async () => {
        const rows = catalog();
        await expect(run(strapiOf(rows, '6'))).rejects.toThrow('did not move');
        expect(rows['407']).toMatchObject({ publishedAt: 'x', links: { users: ['5', '6'] } });
    });

    it('stops when a relation could not be read', async () => {
        const execute = strapiOf(catalog());
        const partial = async (qid: string, v: any) => {
            const res: any = await execute(qid, v);
            res.data.skill.data.attributes.pendms = null;
            return res;
        };
        await expect(run(partial)).rejects.toThrow('could not read pendms');
    });

    it('does nothing on a second run, on a renamed row or on another database', async () => {
        const rows = catalog();
        await run(strapiOf(rows));
        expect((await run(strapiOf(rows))).status).toBe('gone');
        const renamed = catalog();
        renamed['407'].name = 'משהו אחר';
        expect((await run(strapiOf(renamed))).status).toBe('changed');
        expect(renamed['407'].publishedAt).toBe('x');
        const { '407': only } = catalog();
        expect((await run(strapiOf({ '407': only }))).status).toBe('changed');
    });

    it('knows every relation the schema has, and which of them have drafts', () => {
        const schema = readFileSync('src/generated/graphql.ts', 'utf8');
        const body = (name: string) => schema.match(new RegExp(`export type ${name} = \\{([\\s\\S]*?)\\n\\};`))?.[1] ?? '';
        for (const { type, links } of Object.values(VOCAB_LINKS)) {
            const inInput = [...body(`${type}Input`).matchAll(/^ {2}(\w+)\?: InputMaybe<Array</gm)].map((m) => m[1]);
            expect(Object.keys(links).sort(), type).toEqual(inInput.sort());
            for (const [rel, drafts] of Object.entries(links)) {
                const args = body(`${type}${rel.replace(/(^|_)(\w)/g, (_, u, c) => u + c.toUpperCase())}Args`);
                expect(args, `${type}.${rel}`).not.toBe('');
                expect(args.includes('publicationState'), `${type}.${rel}`).toBe(drafts);
            }
        }
    });
});
