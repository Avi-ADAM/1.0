/**
 * Per-surface read wiring for the UGC translation cache (§7 of
 * docs/inprogress/PLAN_UGC_TRANSLATION.md).
 *
 * One place, so the P4 rollout is entries in this file rather than translation
 * logic sprinkled through loaders, and so every surface obeys the same rules:
 * the env flag, the reader's preference, one batched query, misses render
 * source.
 *
 * **What gets hashed is what gets rendered.** The mission cards show
 * `excerpt` — plain text pulled out of the tiptap HTML in `descrip` and
 * trimmed — not `descrip` itself, and the cache is content-addressed, so those
 * are two different strings. Translating the raw HTML would be the wrong
 * answer twice over: the validator strips markup precisely because a model
 * that is handed tags invents more of them, and the reader would still be
 * shown the excerpt. So the card's own text is what is looked up here, and the
 * full description gets its own row on the mission's own page in P4. Content
 * addressing means the two coexist at the cost of one extra row, and the
 * excerpt row is the one an anonymous reader actually needs.
 */

import { readsCache, stateDir, type SurfaceKey } from './config.js';
import { readTranslationCache } from './store.js';
import { serverDemandLog } from './demand.js';
import { withNameKinds } from './nameKinds.js';
import { collect } from '$lib/translation/collect.js';
import { paragraphs } from '$lib/events/model';
import { plainForTranslation } from '$lib/translation/richText.js';
import { isCacheLocale } from '$lib/translation/storable.js';
import type {
    AutoTranslatePref,
    Locale,
    TranslatableString,
    TranslationPayload
} from '$lib/translation/types.js';

// A reader whose locale the cache cannot hold reads the surface as off: the
// author's words, no warm request, no demand entry ($lib/translation/storable).
const isLocale = isCacheLocale;

/**
 * How many missed strings a page hands back for warming.
 *
 * One warm call buys one request, and one request carries `TRANSLATE_BATCH`
 * strings — so shipping more than that to the client is payload nobody can
 * spend. The cap is what keeps `pending` from doubling the weight of a list
 * page on a cold cache.
 */
export const MAX_PENDING = 25;

export interface SurfaceTranslations {
    /** Hits keyed by source hash — what `<Translated>` reads. */
    translations: TranslationPayload | null;
    /**
     * The missed strings themselves, capped. The client posts these to
     * `/api/translate/warm`; hashes alone would be useless, because nothing can
     * resolve a hash back to the text it was made from.
     */
    pending: TranslatableString[];
}

const OFF: SurfaceTranslations = { translations: null, pending: [] };

/**
 * Read the cache for one surface.
 *
 * Returns `OFF` — no query at all — when the surface is not enabled or the
 * locale is unknown. Never throws: `readTranslationCache` already fails soft,
 * and a translation lookup must not be able to take a page down.
 */
export async function translateSurface(
    surface: SurfaceKey,
    groups: Record<string, unknown[]>,
    locale: unknown,
    fetch: typeof globalThis.fetch,
    pref?: unknown
): Promise<SurfaceTranslations> {
    if (!isLocale(locale) || !readsCache(surface)) return OFF;

    // `off` costs the reader nothing — not even one extra round-trip (§4.4).
    // The preference reaches the server as a plain cookie because this
    // decision has to be made before anything is fetched, and localStorage is
    // invisible here. An absent cookie means the default, `onDemand`.
    const reader: AutoTranslatePref = pref === 'off' || pref === 'always' ? pref : 'onDemand';
    if (reader === 'off') return OFF;

    const collected = collect(groups as never);
    if (collected.length === 0) return OFF;
    const strings = await withNameKinds(collected, fetch);

    const payload = await readTranslationCache(strings, locale, { fetch, pref: reader });

    const missed = new Set(payload.misses);
    const missedStrings = strings.filter((s) => missed.has(s.hash));

    // The guest demand log (§15.3.3). This is the only place on the site that
    // can see what an anonymous reader wanted and did not get: a guest is
    // `onDemand` by construction and never calls the warm endpoint, so `hits`
    // on a cache row can never carry their signal. Recorded in full — not
    // capped at MAX_PENDING, which bounds a *payload*, not what the backfill's
    // priority queue is allowed to know.
    //
    // In-memory and deferred, never a write in front of a render (§4.1), and
    // silently absent unless `TRANSLATE_STATE_DIR` gives it somewhere honest
    // to live.
    if (missedStrings.length > 0) {
        serverDemandLog(stateDir())?.record(locale, missedStrings);
    }

    const pending = missedStrings.slice(0, MAX_PENDING);

    return { translations: payload, pending };
}

/**
 * `/availableMission` — the public open-missions directory, and the first
 * surface P2 turns on. Highest anonymous reader count on the site, and the one
 * where a wall of Hebrew costs the most.
 *
 * @param cards `MissionCard[]` from `normalizeMissionCard`
 */
export function missionCardGroups(cards: unknown[]): Record<string, unknown[]> {
    const list = Array.isArray(cards) ? cards : [];
    return {
        openMission: list.map((c) => {
            const card = c as { id?: unknown; name?: unknown; excerpt?: unknown };
            return { id: card.id, name: card.name, descrip: card.excerpt };
        }),
        // The rikma's name is repeated across every card it owns; the collector
        // deduplicates by hash, so a directory of 200 missions from 30 rikmot
        // asks about 30 names, not 200.
        project: list.map((c) => {
            const card = c as { projectId?: unknown; projectName?: unknown };
            return { id: card.projectId, projectName: card.projectName };
        })
    };
}

/**
 * `/availableMission/[id]` — one mission's own page (§7.1, and the P4 note in
 * this file's header about the full description finally getting its own row).
 *
 * Two things it does that the directory does not:
 *
 * 1. **The whole description, not the 220-character excerpt.** The card row and
 *    the page row are two different strings and therefore two different hashes;
 *    content addressing lets them coexist at the cost of one extra row, and
 *    this is the one a reader who opened the mission actually reads.
 * 2. **`descrip` and `hearotMeyuchadot` are tiptap HTML.** The cache stores
 *    plain text on purpose — the validator strips markup precisely because a
 *    model handed tags invents more of them — so what is hashed here is the
 *    plain-text rendering, and the page hashes the same rendering through the
 *    same helper. A reader who taps "show original" gets the formatted HTML
 *    back untouched; nothing is destroyed, only the *translated* view is flat.
 */
export function missionDetailGroups(mission: unknown): Record<string, unknown[]> {
    const node = mission as { id?: unknown; attributes?: Record<string, any> } | null;
    const a = node?.attributes;
    if (!a) return {};

    const project = a.project?.data;

    return {
        openMission: [
            {
                id: node?.id,
                name: a.name,
                descrip: plainForTranslation(a.descrip),
                hearotMeyuchadot: plainForTranslation(a.hearotMeyuchadot)
            }
        ],
        project: [{ id: project?.id, projectName: project?.attributes?.projectName }]
    };
}

/**
 * `/availiableResorce` — the public requested-resources directory. Same card
 * contract as the missions directory: the name, the rikma's name, and the
 * 220-character `excerpt` the card actually renders.
 *
 * @param cards `ResourceCard[]` from `normalizeResourceCard`
 */
export function resourceCardGroups(cards: unknown[]): Record<string, unknown[]> {
    const list = Array.isArray(cards) ? cards : [];
    return {
        openMashaabim: list.map((c) => {
            const card = c as { id?: unknown; name?: unknown; excerpt?: unknown };
            return { id: card.id, name: card.name, descrip: card.excerpt };
        }),
        project: list.map((c) => {
            const card = c as { projectId?: unknown; projectName?: unknown };
            return { id: card.projectId, projectName: card.projectName };
        })
    };
}

/**
 * `/project/[id]/join` — one rikma's open board, after `joinBoard` flattened it:
 * the same names and excerpts the two directories above render, so the same
 * cache rows. It has no walker of its own because those two already fill it.
 *
 * @param board the board's attributes, `open_missions` and `open_mashaabims`
 */
export function joinBoardGroups(board: any): Record<string, unknown[]> {
    const rows = (rel: any) =>
        (rel?.data ?? []).map((n: any) => ({ id: n.id, name: n.attributes?.name, descrip: n.attributes?.descrip }));
    return { openMission: rows(board?.open_missions), openMashaabim: rows(board?.open_mashaabims) };
}

/**
 * `/availiableResorce/[id]` — one requested resource's own page.
 *
 * Unlike a mission, a resource's `descrip` is rendered **as plain text** — the
 * page prints it inside a `<p>`, not through RichText — so the string hashed
 * here is the raw field, not a flattening of it. What gets hashed is what gets
 * rendered; `collect()` normalizes whitespace on both sides of that contract.
 *
 * @param node `{ id, attributes }` — the loader's `alld` wrapped with its id
 */
export function resourceDetailGroups(node: unknown): Record<string, unknown[]> {
    const n = node as { id?: unknown; attributes?: Record<string, any> } | null;
    const a = n?.attributes;
    if (!a) return {};

    const project = a.project?.data;
    return {
        openMashaabim: [{ id: n?.id, name: a.name, descrip: a.descrip }],
        project: project ? [{ id: project.id, projectName: project.attributes?.projectName }] : []
    };
}

/**
 * `/project` — the public rikma directory. The card shows the rikma's name and
 * an excerpt of `publicDescription`, already flattened by `normalizeProjectCard`.
 *
 * @param cards `ProjectCard[]` from `normalizeProjectCard`
 */
export function projectCardGroups(cards: unknown[]): Record<string, unknown[]> {
    const list = Array.isArray(cards) ? cards : [];
    return {
        project: list.map((c) => {
            const card = c as { id?: unknown; name?: unknown; description?: unknown };
            return { id: card.id, projectName: card.name, publicDescription: card.description };
        })
    };
}

/**
 * `/project/[id]` — a rikma's public page.
 *
 * Three kinds of string, each exactly as the page renders it:
 *
 * - `publicDescription` — tiptap HTML, flattened by `plainForTranslation`, the
 *   same helper the page hashes with (§12). The formatted original stays one
 *   tap away.
 * - the open missions' names — the same filtered list `49GetProjectById`
 *   returns. The directory and the mission pages already buy these strings, so
 *   on a warm cache they arrive here for nothing.
 * - the open resources' (open_mashaabims) names, same filtered list.
 * - the products' names.
 *
 * **Not the rikma's name.** The page shows it inside `AuthorityBadge`, a seal
 * drawn on an SVG path — an identity mark, not prose — and a string that is
 * looked up but never rendered is a query for nothing.
 *
 * @param project `{ id, attributes }` from `49GetProjectById`
 */
export function projectDetailGroups(project: unknown): Record<string, unknown[]> {
    const node = project as { id?: unknown; attributes?: Record<string, any> } | null;
    const a = node?.attributes;
    if (!a) return {};

    const missions = Array.isArray(a.open_missions?.data) ? a.open_missions.data : [];
    const products = Array.isArray(a.matanotofs?.data) ? a.matanotofs.data : [];
    const resources = Array.isArray(a.open_mashaabims?.data) ? a.open_mashaabims.data : [];

    return {
        project: [{ id: node?.id, publicDescription: plainForTranslation(a.publicDescription) }],
        openMission: missions.map((m: any) => ({ id: m?.id, name: m?.attributes?.name })),
        openMashaabim: resources.map((r: any) => ({ id: r?.id, name: r?.attributes?.name })),
        matanot: products.map((p: any) => ({ id: p?.id, name: p?.attributes?.name }))
    };
}

/**
 * `/gift` — the public products directory. The product's name, and the rikma's
 * name for a rikma product.
 *
 * A **personal** product's seller is a person, and a person's name is
 * transliterated rather than translated (§4.3) — that belongs to the profile
 * surfaces of §7.4, not to a directory card. So for a personal product only
 * the product's own name is looked up.
 *
 * @param cards `ProductCard[]` from `normalizeProductCard`
 */
export function productCardGroups(cards: unknown[]): Record<string, unknown[]> {
    const list = Array.isArray(cards) ? cards : [];
    return {
        matanot: list.map((c) => {
            const card = c as { id?: unknown; name?: unknown };
            return { id: card.id, name: card.name };
        }),
        project: list
            .filter((c) => !(c as { personal?: unknown }).personal)
            .map((c) => {
                const card = c as { projectId?: unknown; projectName?: unknown };
                return { id: card.projectId, projectName: card.projectName };
            })
    };
}

/**
 * `/demand` — the discovery map (§17.4). Built from the `MapItem` layers
 * `loadDiscoveryMapData` returns, i.e. from exactly what the page renders:
 * every item's `title` (the list rows and the pin card), plus the rikma name
 * badge on a mission, a resource and a rikma product.
 *
 * A mission's, resource's or product's title is its raw `name`, so on a warm
 * cache those rows are the directories' own and arrive here for nothing. A
 * wish, a demand pool and a pool's open offer are the map's alone.
 *
 * A **personal** product's seller is a person (`meta.sellerName` is their
 * username) and is left out, as on `/gift` (§4.3). An offer with no title of
 * its own shows its pool's name; that is the same string as the pool's row.
 *
 * @param data `DiscoveryMapData` — `{ wishes, maagadim, offers, missions, resources, products }`
 */
export function demandMapGroups(data: unknown): Record<string, unknown[]> {
    const d = (data ?? {}) as Record<string, unknown>;
    type Item = { id?: unknown; title?: unknown; meta?: Record<string, any> };
    const layer = (key: string): Item[] => (Array.isArray(d[key]) ? (d[key] as Item[]) : []);
    const titled = (key: string, field: string) =>
        layer(key).map((i) => ({ id: i.id, [field]: i.title }));

    const rikmaNames = [...layer('missions'), ...layer('resources')].map((i) => ({
        id: i.meta?.projectId,
        projectName: i.meta?.projectName
    }));
    const sellers = layer('products')
        .filter((i) => !i.meta?.personal)
        .map((i) => ({ id: i.meta?.projectId, projectName: i.meta?.sellerName }));

    return {
        openMission: titled('missions', 'name'),
        openMashaabim: titled('resources', 'name'),
        matanot: titled('products', 'name'),
        ratson: titled('wishes', 'name'),
        maagad: titled('maagadim', 'name'),
        maagadOffer: titled('offers', 'title'),
        project: [...rikmaNames, ...sellers]
    };
}

/**
 * `/r/<rikma>/e/<event>` — a rikma event's landing page (PLAN_EVENTS_WEBINARS
 * W4). Built from the same `EventView` the page renders, so the strings are
 * the page's own: each description paragraph, each outcome and audience line,
 * each agenda item and question, and the rikma's name. The backfill walker
 * calls this very function on the same view.
 *
 * @param event an `EventView` (`toEventView`, public shape)
 * @param projectName the rikma's name as the page shows it
 */
export function eventPageGroups(
    event: {
        id: string;
        projectId: string | null;
        title: string;
        tagline: string | null;
        description: string | null;
        outcomes: string[];
        audience: string[];
        agenda: Array<{ title: string; desc: string | null }>;
        faq: Array<{ q: string; a: string }>;
    } | null,
    projectName?: string | null
): Record<string, unknown[]> {
    if (!event) return {};
    const id = event.id;
    return {
        rikmaEvent: [
            { id, title: event.title, tagline: event.tagline },
            ...paragraphs(event.description).map((p) => ({ id, description: p })),
            ...event.outcomes.map((o) => ({ id, outcomes: o })),
            ...event.audience.map((a) => ({ id, audience: a }))
        ],
        eventAgendaItem: event.agenda.map((i) => ({ id, title: i.title, desc: i.desc })),
        eventFaqItem: event.faq.map((f) => ({ id, q: f.q, a: f.a })),
        ...(projectName ? { project: [{ id: event.projectId, projectName }] } : {})
    };
}
