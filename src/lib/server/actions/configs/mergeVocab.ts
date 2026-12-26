/**
 * `mergeVocab` — two rows of the shared catalog that say the same thing become
 * one (PLAN_UGC_TRANSLATION §19).
 *
 * Everything linked to the duplicate (members, missions, rikmas, ...) is linked
 * to the row that stays; only after a second read shows every link there is the
 * duplicate emptied and unpublished. It is never deleted, and the answer lists
 * what moved, so a merge can be undone by hand.
 *
 * Service principal only: this changes other members' profiles.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { normalizeForHash } from '$lib/translation/normalize.js';
import { VOCAB_LINKS } from '../../../../routes/api/send/vocabLinks.js';

export type VocabEntity = 'skill' | 'tafkidim' | 'workWay' | 'vallue';

const QIDS: Record<VocabEntity, { read: string; write: string }> = {
    skill: { read: '502skillLinks', write: '506updateSkillLinks' },
    tafkidim: { read: '503roleLinks', write: '507updateRoleLinks' },
    workWay: { read: '504workWayLinks', write: '508updateWorkWayLinks' },
    vallue: { read: '505valueLinks', write: '509updateValueLinks' }
};

const PAGE = 100;
/** 20,000 links on one name: past that something is wrong, and a partial read must not be written back. */
const MAX_PAGES = 200;

interface Links {
    name: string;
    published: boolean;
    links: Record<string, string[]>;
}

export interface MergeVocabResult {
    /** `gone`: the duplicate is not there or is already down. `changed`: a row no longer has the name the list knows. */
    status: 'merged' | 'would-merge' | 'gone' | 'changed';
    /** Ids added to the row that stays, per relation. */
    moved: Record<string, string[]>;
    /** Every id the duplicate was linked to, per relation. */
    was: Record<string, string[]>;
}

const handler: ActionExecutionHandler = async (params, context, { strapi }) => {
    const entity = params.entity as VocabEntity;
    const qids = QIDS[entity];
    const shape = VOCAB_LINKS[entity];
    if (!qids || !shape) throw new Error(`mergeVocab: unknown entity ${entity}`);
    const keepId = String(params.keepId);
    const dropId = String(params.dropId);
    if (keepId === dropId) throw new Error('mergeVocab: a row cannot be merged into itself');
    const relations = Object.keys(shape.links);

    /** All pages, or an error: writing back a list that was read in part would cut links. */
    const read = async (id: string): Promise<Links | null> => {
        const out: Links = { name: '', published: false, links: Object.fromEntries(relations.map((r) => [r, []])) };
        for (let page = 0; page < MAX_PAGES; page++) {
            const res = await strapi.execute(qids.read, { id, start: page * PAGE, limit: PAGE }, context.jwt, context.fetch);
            const a = res?.data?.[entity]?.data?.attributes;
            if (!a) {
                if (page === 0) return null;
                throw new Error(`mergeVocab: ${entity} ${id} disappeared while it was read`);
            }
            out.name = normalizeForHash(a[shape.field]);
            out.published = Boolean(a.publishedAt);
            let more = false;
            for (const r of relations) {
                const rows = a[r]?.data;
                if (!Array.isArray(rows)) throw new Error(`mergeVocab: could not read ${r} of ${entity} ${id}`);
                out.links[r].push(...rows.map((n: any) => String(n.id)));
                if (rows.length > 0) more = true;
            }
            if (!more) return out;
        }
        throw new Error(`mergeVocab: ${entity} ${id} has too many links`);
    };

    const [keep, drop] = [await read(keepId), await read(dropId)];
    const none: MergeVocabResult = { status: 'gone', moved: {}, was: {} };
    if (!drop?.published) return none;
    if (!keep?.published || keep.name !== normalizeForHash(params.keepName) || drop.name !== normalizeForHash(params.dropName)) {
        return { ...none, status: 'changed' };
    }

    const was: Record<string, string[]> = {};
    const moved: Record<string, string[]> = {};
    const data: Record<string, string[]> = {};
    for (const r of relations) {
        if (drop.links[r].length > 0) was[r] = drop.links[r];
        const have = new Set(keep.links[r]);
        const missing = drop.links[r].filter((id) => !have.has(id));
        if (missing.length === 0) continue;
        moved[r] = missing;
        data[r] = [...have, ...missing];
    }
    if (params.dry) return { status: 'would-merge', moved, was };

    if (Object.keys(data).length > 0) {
        await strapi.execute(qids.write, { id: keepId, data }, context.jwt, context.fetch);
        const after = await read(keepId);
        for (const [r, ids] of Object.entries(data)) {
            const have = new Set(after?.links[r] ?? []);
            const lost = ids.filter((id) => !have.has(id));
            if (lost.length > 0) {
                throw new Error(`mergeVocab: ${lost.length} ${r} did not move to ${entity} ${keepId}; ${dropId} was left as it is`);
            }
        }
    }
    console.log(`[vocab] merged ${entity} ${dropId} into ${keepId}; it was linked to ${JSON.stringify(was)}`);
    await strapi.execute(
        qids.write,
        { id: dropId, data: { ...Object.fromEntries(Object.keys(was).map((r) => [r, []])), publishedAt: null } },
        context.jwt,
        context.fetch
    );
    return { status: 'merged', moved, was };
};

export const mergeVocabConfig: ActionConfig = {
    key: 'mergeVocab',
    description:
        'Merge a duplicate skill, role, value or work-way into the row that stays: its links move, then it is emptied and unpublished. Service principal only.',
    graphqlOperation: handler,
    paramSchema: {
        entity: { type: 'string', required: true, description: 'skill, tafkidim, workWay or vallue' },
        keepId: { type: 'string', required: true, description: 'The row that stays' },
        keepName: { type: 'string', required: true, description: 'Its name as typed; a different one stops the merge' },
        dropId: { type: 'string', required: true, description: 'The duplicate' },
        dropName: { type: 'string', required: true, description: 'Its name as typed; a different one stops the merge' },
        dry: { type: 'boolean', required: false, description: 'Only report what would move' },
        userId: { type: 'string', required: false, description: 'The calling principal, for the audit trail. Not used for authorization.' }
    },
    access: ['serviceAdmin'],
    authRules: [],
    // Read when a page loads; no open screen depends on it.
    realtime: { scopes: () => [] }
};
