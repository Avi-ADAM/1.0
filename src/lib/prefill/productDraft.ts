/**
 * The prefilled "publish a product of my own" page (`/me?action=createproduct&draft=…`).
 * Why it is one opaque parameter: see ./draftCodec.ts.
 *
 * An agent prepares it (`createRikmaProductTool` with no projectId); the product, and the
 * rikma that hosts it, exist only once the member presses publish. The link may have come
 * from anywhere, so the description keeps only the tags the editor can show.
 */

import {
  decodeDraftParam,
  draftString,
  encodeDraftParam,
  normalizeDraftHtml
} from './draftCodec';
import { keepRichHtml, textToParagraphs } from './richHtml';

export const PRODUCT_KINDS = ['total', 'monthly', 'yearly', 'daily', 'unlimited'] as const;
export const LOCATION_MODES = ['online', 'onsite', 'hybrid'] as const;

/** The tools say "physical"; Strapi's enum says "onsite", and an unknown value refuses the whole write. */
export const locationMode = (v: unknown) => (v === 'physical' ? 'onsite' : v);

/** `Matanot.quant` of a product that never runs out. An empty one reads as "not available". */
export const UNLIMITED = -1;

export type DraftLocation = {
  lat?: number;
  lng?: number;
  radius?: number;
  location_hint?: string;
  location_mode?: (typeof LOCATION_MODES)[number];
};

export type ProductDraft = {
  name: string;
  descrip?: string;
  price?: number;
  quant?: number;
  kindOf?: (typeof PRODUCT_KINDS)[number];
  location?: DraftLocation;
  picId?: string;
  coverUrl?: string;
  rikmaName?: string;
};

const MAX = { name: 120, descrip: 8000, url: 2000, rikmaName: 100, hint: 160 };

const between = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : undefined;

/** An https address with no credentials in it, or `undefined`. */
export function httpsUrl(v: unknown): string | undefined {
  const s = draftString(v, MAX.url + 1);
  if (!s || s.length > MAX.url) return undefined;
  try {
    const url = new URL(s);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function sanitizeLocation(input: unknown): DraftLocation | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const o = input as Record<string, unknown>;
  const out: DraftLocation = {};
  const lat = between(o.lat, -90, 90);
  const lng = between(o.lng, -180, 180);
  // Half a point is no point.
  if (lat != null && lng != null) {
    out.lat = lat;
    out.lng = lng;
    const radius = between(o.radius, 0, 1e7);
    if (radius != null) out.radius = Math.round(radius);
  }
  const hint = draftString(o.location_hint, MAX.hint);
  if (hint) out.location_hint = hint;
  const mode = locationMode(o.location_mode);
  if ((LOCATION_MODES as readonly unknown[]).includes(mode))
    out.location_mode = mode as DraftLocation['location_mode'];
  return Object.keys(out).length ? out : undefined;
}

/** Keep only well-typed fields, trimmed and capped. `null` when there is no name. */
export function sanitizeProductDraft(input: unknown): ProductDraft | null {
  if (!input || typeof input !== 'object') return null;
  const o = input as Record<string, unknown>;

  const name = draftString(o.name, MAX.name);
  if (!name) return null;

  const draft: ProductDraft = { name };
  const descrip = draftString(o.descrip, MAX.descrip);
  if (descrip) {
    const html = normalizeDraftHtml(descrip);
    const clean = keepRichHtml(/<[a-z!/]/i.test(html) ? html : textToParagraphs(html), MAX.descrip);
    if (clean) draft.descrip = clean;
  }
  const price = between(o.price, 0, 1e9);
  if (price) draft.price = price;
  // A whole number to sell, or "without a limit". Anything else is left for the member to fill.
  const quant = between(o.quant, UNLIMITED, 1e9);
  if (quant != null && quant !== 0 && Number.isInteger(quant)) draft.quant = quant;
  if ((PRODUCT_KINDS as readonly unknown[]).includes(o.kindOf))
    draft.kindOf = o.kindOf as ProductDraft['kindOf'];
  const location = sanitizeLocation(o.location);
  if (location) draft.location = location;
  if (/^\d{1,12}$/.test(String(o.picId ?? ''))) draft.picId = String(o.picId);
  const coverUrl = httpsUrl(o.coverUrl);
  if (coverUrl) draft.coverUrl = coverUrl;
  const rikmaName = draftString(o.rikmaName, MAX.rikmaName);
  if (rikmaName) draft.rikmaName = rikmaName;
  return draft;
}

/** Draft → the value of the `draft` query parameter. */
export async function encodeProductDraft(draft: ProductDraft): Promise<string> {
  const clean = sanitizeProductDraft(draft);
  if (!clean) throw new Error('A product draft needs a name');
  return encodeDraftParam(clean);
}

/** The `draft` query parameter → draft, or `null` if it cannot be read. Never throws. */
export async function decodeProductDraft(param: string | null | undefined): Promise<ProductDraft | null> {
  return sanitizeProductDraft(await decodeDraftParam(param));
}

/** What a published draft is remembered by (`Matanot.externalKey`), so one link makes one product. */
export const isDraftKey = (v: unknown): v is string =>
  typeof v === 'string' && /^draft-[0-9a-f]{32}$/.test(v);

export async function productDraftKey(param: string): Promise<string> {
  const hash = new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(param.trim()))
  );
  return `draft-${[...hash.subarray(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}
