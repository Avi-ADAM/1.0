/**
 * Server-side normalizers for the public discovery directories
 * (/project and /gift index pages). Same contract as the map normalizers
 * (src/lib/server/map/normalizeMapItems.ts): raw Strapi nodes come in, only
 * these flat card shapes ever leave the server — relation slices are reduced
 * to aggregate counts here, never in the browser.
 */

import { priceTag, type PriceTag } from '$lib/products/priceTag';
import { rikmaCurrency } from '$lib/money/resolve.js';
import { normalizeCode, DEFAULT_CURRENCY, type CurrencyCode } from '$lib/money/currencies.js';
import { resolveLocation } from '../map/normalizeMapItems.js';
import { isJunkText, unescapeMarkup } from '$lib/text/junkText';

type StrapiNode = { id: string | number; attributes?: Record<string, any> | null };

function num(v: unknown): number | null {
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}

/** The smallest rendition of a picture — a cell nucleus is ~26px. */
function thumbOf(pic: any): string | null {
  const attrs = pic?.data?.attributes;
  if (!attrs) return null;
  return attrs.formats?.thumbnail?.url || attrs.formats?.small?.url || attrs.url || null;
}

function picUrlOf(pic: any): string | null {
  const attrs = pic?.data?.attributes;
  if (!attrs) return null;
  return attrs.formats?.small?.url || attrs.formats?.thumbnail?.url || attrs.url || null;
}

/**
 * descrip fields hold tiptap HTML — cards want a plain-text excerpt.
 *
 * The UGC translation cache keys on the exact string this returns: the
 * backfill walker builds its cards with the normalizers below rather than
 * re-deriving an excerpt, because the cache is content-addressed and a walker
 * that flattened the HTML even slightly differently would fill rows the card
 * can never look up (PLAN_UGC_TRANSLATION §12, and the same discipline
 * `richText.js` exists for on the detail page).
 */
export function excerptOf(html: unknown, max = 220): string | null {
  if (typeof html !== 'string' || !html) return null;
  const text = unescapeMarkup(html)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
  // "undefined" / "null" is what a broken form saved, not what a member wrote
  // (PLAN_CONVERSION_FUNNEL C0). The walker shares this function, so the card
  // and the translation cache still agree.
  if (isJunkText(text)) return null;
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function namesOf(rel: any, field: string): string[] {
  return (rel?.data ?? [])
    .map((n: any) => n?.attributes?.[field])
    .filter(Boolean);
}

export type ProjectCard = {
  id: string;
  name: string;
  description: string | null;
  city: string | null;
  picUrl: string | null;
  lat: number | null;
  lng: number | null;
  radius: number | null;
  hint: string | null;
  isOnline: boolean;
  membersCount: number;
  /** Up to six partners' profile thumbnails, in order; null = no picture
   *  (the drawing then shows the cell's own nucleus). */
  memberPics: (string | null)[];
  openMissionsCount: number;
  openResourcesCount: number;
  productsCount: number;
  createdAt: string | null;
  /** The latest change to the rikma or to anything it offers (ISO), or null. */
  lastActiveAt: string | null;
};

/**
 * The most recent of the rikma's own `updatedAt` and those of its open
 * missions, open resources and products — "when did something last happen
 * here", as far as a directory can see. Falls back to `createdAt`.
 */
function lastActiveOf(a: any): string | null {
  let best = -Infinity;
  let iso: string | null = null;
  const consider = (v: unknown) => {
    if (typeof v !== 'string') return;
    const t = Date.parse(v);
    if (Number.isFinite(t) && t > best) {
      best = t;
      iso = v;
    }
  };
  consider(a.createdAt);
  consider(a.updatedAt);
  for (const rel of [a.open_missions, a.open_mashaabims, a.matanotofs]) {
    for (const n of rel?.data ?? []) consider(n?.attributes?.updatedAt);
  }
  return iso;
}

/** Projects directory (QID 281). A rikma is a public entity — its location is
 *  shown as-is, same as the mission/product fallbacks on the map. */
export function normalizeProjectCard(node: StrapiNode): ProjectCard | null {
  const a = node?.attributes;
  if (!a || !a.projectName) return null;
  const loc = resolveLocation(a.location);
  return {
    id: String(node.id),
    name: a.projectName,
    description: excerptOf(a.publicDescription),
    city: a.city ?? null,
    picUrl: picUrlOf(a.profilePic),
    lat: loc.lat,
    lng: loc.lng,
    radius: loc.radius,
    hint: loc.hint,
    isOnline: a.location?.location_mode === 'online' || loc.lat === null,
    membersCount: a.user_1s?.data?.length ?? 0,
    memberPics: (a.members?.data ?? []).slice(0, 6).map((u: any) => thumbOf(u?.attributes?.profilePic)),
    openMissionsCount: a.open_missions?.data?.length ?? 0,
    openResourcesCount: a.open_mashaabims?.data?.length ?? 0,
    productsCount: a.matanotofs?.data?.length ?? 0,
    createdAt: a.createdAt ?? null,
    lastActiveAt: lastActiveOf(a)
  };
}

export type MissionCard = {
  id: string;
  name: string;
  excerpt: string | null;
  hours: number | null;
  perhour: number | null;
  /** hours × perhour when both exist — the mission's shovi. */
  value: number | null;
  iskvua: boolean;
  date: string | null;
  skills: string[];
  workWays: string[];
  roles: string[];
  concierge: boolean;
  currency: CurrencyCode;
  projectId: string | null;
  projectName: string | null;
  projectPicUrl: string | null;
  lat: number | null;
  lng: number | null;
  hint: string | null;
  isOnline: boolean;
  createdAt: string | null;
};

/**
 * English base name → Hebrew name for every skill and role on the QID 283
 * nodes, from Strapi's own `localizations` (the cards keep the base names, so
 * filtering stays one vocabulary; the page shows the reader's word). `he`
 * only: ar/ru/es/fr/zh read the shared catalog through `vocabName`, and `en`
 * is the base itself.
 */
export function heCatalogOf(nodes: StrapiNode[]): Record<string, string> {
  const out: Record<string, string> = {};
  const add = (rel: any, field: string) => {
    for (const n of rel?.data ?? []) {
      const base = n?.attributes?.[field];
      const he = n?.attributes?.localizations?.data?.[0]?.attributes?.[field];
      if (base && he && !out[base]) out[base] = he;
    }
  };
  for (const node of nodes ?? []) {
    add(node?.attributes?.skills, 'skillName');
    add(node?.attributes?.tafkidims, 'roleDescription');
  }
  return out;
}

/** Open-missions directory (QID 283). Location fallback chain matches
 *  normalizeOpenMission (own → project → source wish). */
export function normalizeMissionCard(node: StrapiNode): MissionCard | null {
  const a = node?.attributes;
  if (!a || !a.name) return null;
  const ratson = a.ratson?.data?.attributes ?? null;
  const project = a.project?.data ?? null;
  const loc = resolveLocation(a.location, project?.attributes?.location, ratson);
  const hours = num(a.noofhours);
  const perhour = num(a.perhour);
  return {
    id: String(node.id),
    name: a.name,
    excerpt: excerptOf(a.descrip),
    hours,
    perhour,
    value: hours !== null && perhour !== null ? hours * perhour : null,
    iskvua: !!a.iskvua,
    date: a.dates ?? a.sqadualed ?? null,
    skills: namesOf(a.skills, 'skillName'),
    workWays: namesOf(a.work_ways, 'workWayName'),
    roles: namesOf(a.tafkidims, 'roleDescription'),
    concierge: !!a.ratson?.data || a.source === 'concierge',
    currency: project ? rikmaCurrency(project) : normalizeCode(ratson?.entryCurrency) ?? DEFAULT_CURRENCY,
    projectId: project ? String(project.id) : null,
    projectName: project?.attributes?.projectName ?? null,
    projectPicUrl: picUrlOf(project?.attributes?.profilePic),
    lat: loc.lat,
    lng: loc.lng,
    hint: loc.hint,
    isOnline:
      a.location?.location_mode === 'online' || !!a.isglobal || loc.lat === null,
    createdAt: a.createdAt ?? null
  };
}

export type ResourceCard = {
  id: string;
  name: string;
  excerpt: string | null;
  kindOf: string | null;
  price: number | null;
  howMany: number | null;
  recurring: boolean;
  concierge: boolean;
  currency: CurrencyCode;
  projectId: string | null;
  projectName: string | null;
  projectPicUrl: string | null;
  lat: number | null;
  lng: number | null;
  hint: string | null;
  isOnline: boolean;
  createdAt: string | null;
};

/** Requested-resources directory (QID 284) — same rules as the mission cards. */
export function normalizeResourceCard(node: StrapiNode): ResourceCard | null {
  const a = node?.attributes;
  if (!a || !a.name) return null;
  const ratson = a.ratson?.data?.attributes ?? null;
  const project = a.project?.data ?? null;
  const loc = resolveLocation(a.location, project?.attributes?.location, ratson);
  return {
    id: String(node.id),
    name: a.name,
    excerpt: excerptOf(a.descrip),
    kindOf: a.kindOf ?? null,
    price: num(a.price),
    howMany: num(a.howMeny),
    recurring: !!a.recurring,
    concierge: !!a.ratson?.data || a.source === 'concierge',
    currency: project ? rikmaCurrency(project) : normalizeCode(ratson?.entryCurrency) ?? DEFAULT_CURRENCY,
    projectId: project ? String(project.id) : null,
    projectName: project?.attributes?.projectName ?? null,
    projectPicUrl: picUrlOf(project?.attributes?.profilePic),
    lat: loc.lat,
    lng: loc.lng,
    hint: loc.hint,
    isOnline: a.location?.location_mode === 'online' || loc.lat === null,
    createdAt: a.createdAt ?? null
  };
}

export type ProductCard = {
  id: string;
  name: string;
  price: number | null;
  /** What the price tag may claim — a quote product is never "0" ($lib/products/priceTag). */
  priceTag: PriceTag;
  quant: number | null;
  kindOf: string | null;
  personal: boolean;
  sellerName: string | null;
  currency: CurrencyCode;
  projectId: string | null;
  projectName: string | null;
  picUrl: string | null;
  categories: string[];
  lat: number | null;
  lng: number | null;
  radius: number | null;
  hint: string | null;
  isOnline: boolean;
  createdAt: string | null;
};

/** Products directory (QID 282). Location fallback chain and seller rules are
 *  identical to normalizeProduct on the map (own location → project location);
 *  unlocated non-online products are kept here — a directory, unlike a map,
 *  should list everything. */
export function normalizeProductCard(node: StrapiNode): ProductCard | null {
  const a = node?.attributes;
  if (!a || !a.name) return null;
  const project = a.projectcreates?.data?.[0] ?? null;
  const own = { lat: a.lat, lng: a.lng, radius: a.radius, location_hint: null };
  const loc = resolveLocation(a.location, own, project?.attributes?.location);
  const personal = a.origin === 'personal';
  return {
    id: String(node.id),
    name: a.name,
    price: num(a.price),
    priceTag: priceTag({
      price: num(a.price),
      pricingMode: a.pricingMode ?? null,
      estimatedPrice: num(a.estimatedPrice),
      priceMin: num(a.priceMin),
      priceMax: num(a.priceMax)
    }),
    quant: num(a.quant),
    kindOf: a.kindOf ?? null,
    personal,
    sellerName: personal
      ? (a.owner_user?.data?.attributes?.username ?? null)
      : (project?.attributes?.projectName ?? null),
    currency: project ? rikmaCurrency(project) : normalizeCode(a.owner_user?.data?.attributes?.currency) ?? DEFAULT_CURRENCY,
    projectId: project ? String(project.id) : null,
    projectName: project?.attributes?.projectName ?? null,
    picUrl: picUrlOf(a.pic),
    categories: (a.categories?.data ?? [])
      .map((c: any) => c?.attributes?.name)
      .filter(Boolean),
    lat: loc.lat,
    lng: loc.lng,
    radius: loc.radius,
    hint: loc.hint,
    isOnline: a.location?.location_mode === 'online',
    createdAt: a.createdAt ?? null
  };
}
