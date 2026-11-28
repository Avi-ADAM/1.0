/**
 * The heart page's half of the UGC translation read path (§7.2 of
 * docs/inprogress/PLAN_UGC_TRANSLATION.md, §20).
 *
 * The lev feed is assembled in the browser — there is no loader to call
 * `translateSurface` — so the page looks its strings up through
 * `/api/translate/lookup` (`clientSurface`) and hands the result down by
 * context. Every view reads it from there: the list rows, the coins, and the
 * card header most cards share.
 *
 * **Safe by construction.** A consumer may pass *any* string it renders to
 * `textFor` — a card title that happens to be `$t()` chrome, a member's name,
 * a template parameter — because only the strings `levGroups` sends are ever
 * looked up, and a string that was not looked up has no row. So the whole
 * policy of "what on a lev card is translatable" lives in `levGroups` and
 * nowhere else. A person's name is never in it (§4.3).
 */

import { getContext, setContext } from 'svelte';
import { rowSubtitle } from './cards/cardKinds.js';
import type { PageTranslations } from '$lib/translation/pageTranslations.svelte';

/** Kinds whose own name is a mission's (a pending one, a suggested one, one in progress, an hours report). */
const MISSION_KINDS = new Set(['pends', 'meData', 'mtaha', 'fiapp']);
/** Kinds whose own name is a resource's. */
const RESOURCE_KINDS = new Set(['pmashes', 'huca', 'wegets']);
/** Kinds whose own name is a product's. */
const PRODUCT_KINDS = new Set(['sale', 'buy', 'sheirutp']);

/** The name fields a lev item may carry for its object — never `username` / `useraplyname`. */
const NAME_FIELDS = ['nameRaw', 'name', 'mashname', 'openmissionName', 'missionName'] as const;

type Item = Record<string, any>;
type Group = Record<string, unknown>;

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);

/**
 * The strings of a lev feed worth looking up, grouped by manifest entity.
 *
 * The entity key picks the mode and the length cap (`fields.js`); the cache is
 * content-addressed, so a pending mission's name — a mission's name before it
 * opens — finds the same row its open mission has.
 *
 * The description is `rowSubtitle(item)`, the very flattening the row
 * renders, so the two hash the same text (the rule of §15.3.2).
 *
 * @param items DisplayItems off `finalSwiperArray`
 */
export function levGroups(items: unknown): Record<string, Group[]> {
    const project: Group[] = [];
    const openMission: Group[] = [];
    const openMashaabim: Group[] = [];
    const matanot: Group[] = [];

    for (const raw of Array.isArray(items) ? items : []) {
        if (!raw || typeof raw !== 'object') continue;
        const it = raw as Item;
        const ani = it.ani;

        const projectName = str(it.projectName);
        if (projectName) project.push({ id: it.projectId ?? it.projectid, projectName });

        const names = NAME_FIELDS.map((f) => str(it[f])).filter((s): s is string => !!s);
        const target = MISSION_KINDS.has(ani)
            ? openMission
            : RESOURCE_KINDS.has(ani)
              ? openMashaabim
              : PRODUCT_KINDS.has(ani)
                ? matanot
                : null;

        if (target) {
            for (const name of names) target.push({ id: it.id, name });
            if (target !== matanot) {
                const descrip = str(rowSubtitle(it));
                if (descrip) target.push({ id: it.id, descrip });
            }
        }

        // A candidacy row shows the opening it is for under the person's name.
        if (ani === 'askedcoin' && str(it.openName)) openMission.push({ id: it.id, name: it.openName });
        if (ani === 'askedm' && str(it.openName)) openMashaabim.push({ id: it.id, name: it.openName });
        // A volunteer's offer names the mission it is on.
        if (ani === 'wishoffer' && str(it.missionName)) openMission.push({ id: it.id, name: it.missionName });
    }

    return { project, openMission, openMashaabim, matanot };
}

/** A row's text as `rowContent` returns it: data, or a `$t()` lookup with params. */
export type RowText = { text?: string; key?: string; params?: Record<string, unknown> } | null | undefined;

/**
 * The same row text with every looked-up string swapped for its translation —
 * the text itself, or each string parameter of a `$t()` template (`offered on
 * {{name}}`). Anything that was not looked up comes back unchanged.
 */
export function translateRowText(rt: RowText, tr: PageTranslations | null): RowText {
    if (!rt || !tr) return rt;
    if (typeof rt.text === 'string') return { ...rt, text: tr.textFor(rt.text) };
    if (rt.params) {
        const params: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(rt.params)) params[k] = typeof v === 'string' ? tr.textFor(v) : v;
        return { ...rt, params };
    }
    return rt;
}

/** Every source string a row text shows — for the one provenance line of a list. */
export function rowTextSources(...texts: RowText[]): string[] {
    const out: string[] = [];
    for (const rt of texts) {
        if (!rt) continue;
        if (typeof rt.text === 'string') out.push(rt.text);
        for (const v of Object.values(rt.params ?? {})) if (typeof v === 'string') out.push(v);
    }
    return out;
}

const KEY = Symbol('levTranslations');

/** Called once by the lev page. */
export function provideLevTranslations(tr: PageTranslations): void {
    setContext(KEY, tr);
}

/** The lev page's translations, or null outside it (a card rendered anywhere else shows source). */
export function levTranslations(): PageTranslations | null {
    return (getContext(KEY) as PageTranslations | undefined) ?? null;
}
