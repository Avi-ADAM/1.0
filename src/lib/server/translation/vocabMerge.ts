/**
 * The duplicates in the shared catalog, and the run that merges them
 * (PLAN_UGC_TRANSLATION §19). Started by hand through `/api/cron/vocab-merge`.
 *
 * A row is named by its id and by what is typed in it: on another database, or
 * after somebody edited it, the pair does not match and is left alone.
 *
 * Not here, because they are not the same thing: HTML/CSS and HTML, Strapi 5
 * and strapi, הובלה (moving a home) and שינוע (transporting goods).
 */

import { clearVocabMaps } from './vocabMap.js';
import type { MergeVocabResult, VocabEntity } from '$lib/server/actions/configs/mergeVocab.js';

type Fetch = typeof globalThis.fetch;
type Row = [id: number, name: string];

export const VOCAB_MERGES: ReadonlyArray<{ entity: VocabEntity; keep: Row; drop: Row[] }> = [
    { entity: 'skill', keep: [312, 'ניהול'], drop: [[311, 'ניהול']] },
    { entity: 'skill', keep: [419, 'מומחה GIS'], drop: [[420, 'מומחה GIS']] },
    { entity: 'skill', keep: [416, 'מפתח Svelte'], drop: [[417, 'מפתח Svelte'], [418, 'מפתח Svelte']] },
    { entity: 'skill', keep: [1, 'Svelte'], drop: [[407, 'סוולט']] },
    { entity: 'skill', keep: [431, 'SvelteKit'], drop: [[70, 'Sveltekit'], [406, 'סוולטקיט']] },
    { entity: 'skill', keep: [434, 'Docker'], drop: [[325, 'docker']] },
    { entity: 'skill', keep: [473, 'Vercel'], drop: [[42, 'vercel']] },
    { entity: 'skill', keep: [402, 'HTML'], drop: [[18, 'html']] },
    { entity: 'skill', keep: [495, 'WordPress'], drop: [[53, 'wordpress']] },
    { entity: 'skill', keep: [408, 'Tailwind CSS'], drop: [[308, 'tailwindCss']] },
    { entity: 'skill', keep: [394, '.NET'], drop: [[481, 'dotNET']] },
    { entity: 'skill', keep: [409, 'Full Stack Development'], drop: [[482, 'Fullstack Development']] },
    { entity: 'skill', keep: [500, 'Adobe Photoshop'], drop: [[329, 'פוטושופ']] },
    { entity: 'skill', keep: [210, 'יחסי אנוש'], drop: [[213, 'יחסי אנוש טובים']] },
    { entity: 'tafkidim', keep: [195, 'Full Stack Developer'], drop: [[210, 'Fullstack Developer']] },
    { entity: 'tafkidim', keep: [211, 'Web Developer'], drop: [[200, 'מפתח ווב']] },
    { entity: 'tafkidim', keep: [197, 'Backend Developer'], drop: [[207, 'מפתח בקאנד']] },
    { entity: 'tafkidim', keep: [183, 'ייעוץ'], drop: [[171, 'יועץ']] },
    { entity: 'vallue', keep: [148, 'dialog'], drop: [[156, 'דיאלוג']] },
    { entity: 'vallue', keep: [19, 'Freedom'], drop: [[155, 'חירות']] },
    { entity: 'workWay', keep: [126, 'remote'], drop: [[122, 'מרחוק']] },
    { entity: 'workWay', keep: [124, 'onsite'], drop: [[123, 'באתר']] },
    { entity: 'workWay', keep: [125, 'freelance'], drop: [[127, 'עצמאית']] }
];

const NAMESPACE = { skill: 'skills', tafkidim: 'roles', workWay: 'work_ways', vallue: 'vallues' } as const;

export interface VocabMergeLine {
    entity: VocabEntity;
    keep: string;
    drop: string;
    status: MergeVocabResult['status'] | 'failed';
    moved?: Record<string, string[]>;
    was?: Record<string, string[]>;
    error?: string;
}

/** One pair at a time; a pair that fails does not stop the others, and running it again picks up what is left. */
export async function mergeVocabDuplicates(fetch: Fetch, { dry = true } = {}): Promise<VocabMergeLine[]> {
    const report: VocabMergeLine[] = [];
    for (const { entity, keep, drop } of VOCAB_MERGES) {
        for (const [dropId, dropName] of drop) {
            const line = { entity, keep: `${keep[1]} (${keep[0]})`, drop: `${dropName} (${dropId})` };
            try {
                const res = await fetch('/api/action', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        actionKey: 'mergeVocab',
                        params: {
                            entity,
                            keepId: String(keep[0]),
                            keepName: keep[1],
                            dropId: String(dropId),
                            dropName,
                            dry,
                            userId: 'system'
                        },
                        isSer: true
                    })
                });
                const body = await res.json().catch(() => null);
                if (!res.ok || !body || body.success === false) {
                    throw new Error(body?.error?.message || `mergeVocab failed (${res.status})`);
                }
                const done = body.data as MergeVocabResult;
                if (!dry && (done.status === 'merged' || done.status === 'gone')) {
                    // Or the similar-names search would go on suggesting the row that is down.
                    const { deleteVectors } = await import('$lib/embed/pinecone');
                    await deleteVectors(NAMESPACE[entity], [String(dropId)]);
                }
                report.push({ ...line, ...done });
            } catch (err) {
                report.push({ ...line, status: 'failed', error: err instanceof Error ? err.message : String(err) });
            }
        }
    }
    if (!dry) clearVocabMaps();
    return report;
}
