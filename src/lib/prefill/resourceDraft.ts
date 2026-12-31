/**
 * The prefilled resource form (`/moach/<projectId>/create?action=createresource&draft=…`).
 * Why it is one opaque parameter: see ./draftCodec.ts.
 *
 * Everything the resource form can say travels here, so an agent can prepare
 * any resource the site can create — a one-time purchase, a monthly server bill
 * with the months already paid, something offered to another member — and the
 * member still sees the whole form and publishes it themselves. Nothing here
 * decides anything: the form re-checks every field, and the server
 * (createResource) re-checks again.
 */

import { decodeDraftParam, draftString, encodeDraftParam, normalizeDraftHtml } from './draftCodec';
import { normalizeCode } from '../money/currencies';
import { MAX_BACKFILL_CYCLES } from '../recurring/backfill';

/** What a new resource can be priced by ($lib/resources/kinds); a link that still says `rent` reads as one price. */
export const RESOURCE_KINDS = ['total', 'daily', 'monthly', 'yearly', 'perUnit'] as const;
export type ResourceKind = (typeof RESOURCE_KINDS)[number];

export const RESOURCE_LOCATION_MODES = ['online', 'onsite', 'hybrid'] as const;

export type ResourceDraft = {
  name: string;
  descrip?: string;
  kindOf?: ResourceKind;
  /** Price per unit / per cycle / in total, in `currency` (or the rikma's). */
  price?: number;
  /** Risk premium, on top of `price` and counted as it is. */
  risk?: number;
  /** The value in the rikma, premium included — how links made before `risk` carry it. */
  maxPrice?: number;
  /** Units, for `perUnit`. */
  quantity?: number;
  /** A monthly/yearly expense that renews until marked done. */
  recurring?: boolean;
  /** Every N months (monthly) or N years (yearly). */
  cycleSize?: number;
  /** `YYYY-MM-DD`. */
  startDate?: string;
  /** `YYYY-MM-DD`. */
  endDate?: string;
  /** ISO-4217 code the prices were written in. */
  currency?: string;
  linkto?: string;
  spnot?: string;
  /** `'self'` = the user brings it; a member's user id = offered to them. */
  assignTo?: string;
  /** Self-brought and already in hand — only a one-member rikma; the form decides. */
  alreadyReceived?: boolean;
  /** Past cycles already paid, by `YYYY-MM` (monthly) or `YYYY-01` (yearly). */
  backfill?: Array<{ key: string; amount: number }>;
  location?: {
    mode?: (typeof RESOURCE_LOCATION_MODES)[number];
    hint?: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
  };
  /** Invite someone new to provide it; `email` optional (a link-only invite). */
  invite?: { email?: string };
};

const MAX = { name: 200, descrip: 50_000, short: 500, link: 2000, email: 254 };

const nonNegative = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const KEY_RE = /^\d{4}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function draftDate(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v.trim().slice(0, 10);
  if (!DATE_RE.test(s)) return undefined;
  return Number.isNaN(new Date(`${s}T00:00:00Z`).getTime()) ? undefined : s;
}

/** Keep only well-typed fields, trimmed and capped. `null` when there is no name. */
export function sanitizeResourceDraft(input: unknown): ResourceDraft | null {
  if (!input || typeof input !== 'object') return null;
  const o = input as Record<string, unknown>;

  const name = draftString(o.name, MAX.name);
  if (!name) return null;
  const draft: ResourceDraft = { name };

  const descrip = draftString(o.descrip, MAX.descrip);
  if (descrip) draft.descrip = normalizeDraftHtml(descrip);

  if (o.kindOf === 'rent') draft.kindOf = 'total';
  else if (typeof o.kindOf === 'string' && (RESOURCE_KINDS as readonly string[]).includes(o.kindOf)) {
    draft.kindOf = o.kindOf as ResourceKind;
  }
  for (const key of ['price', 'maxPrice'] as const) {
    const n = nonNegative(o[key]);
    if (n != null) draft[key] = n;
  }
  const risk = nonNegative(o.risk);
  if (risk) draft.risk = risk;
  const quantity = nonNegative(o.quantity);
  if (quantity != null && quantity > 0) draft.quantity = quantity;

  const periodic = draft.kindOf === 'monthly' || draft.kindOf === 'yearly';
  if (periodic && o.recurring === true) draft.recurring = true;
  const cycleSize = nonNegative(o.cycleSize);
  if (draft.recurring && cycleSize != null && cycleSize >= 1) draft.cycleSize = Math.floor(cycleSize);

  const startDate = draftDate(o.startDate);
  if (startDate) draft.startDate = startDate;
  const endDate = draftDate(o.endDate);
  if (endDate) draft.endDate = endDate;

  const currency = normalizeCode(o.currency);
  if (currency) draft.currency = currency;

  const linkto = draftString(o.linkto, MAX.link);
  if (linkto) draft.linkto = linkto;
  const spnot = draftString(o.spnot, MAX.short);
  if (spnot) draft.spnot = spnot;

  const assignTo = draftString(o.assignTo, 40);
  if (assignTo && (assignTo === 'self' || /^\d+$/.test(assignTo))) draft.assignTo = assignTo;
  if (draft.assignTo === 'self' && o.alreadyReceived === true) draft.alreadyReceived = true;

  // Past cycles mean something only for a recurring expense somebody named brings.
  if (draft.recurring && draft.assignTo && Array.isArray(o.backfill)) {
    const byKey = new Map<string, number>();
    for (const e of o.backfill) {
      if (!e || typeof e !== 'object') continue;
      const key = String((e as any).key ?? '').trim();
      const amount = nonNegative((e as any).amount);
      if (KEY_RE.test(key) && amount != null) byKey.set(key, amount);
    }
    const list = [...byKey.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(0, MAX_BACKFILL_CYCLES)
      .map(([key, amount]) => ({ key, amount }));
    if (list.length) draft.backfill = list;
  }

  if (o.location && typeof o.location === 'object') {
    const l = o.location as Record<string, unknown>;
    const loc: NonNullable<ResourceDraft['location']> = {};
    if (typeof l.mode === 'string' && (RESOURCE_LOCATION_MODES as readonly string[]).includes(l.mode)) {
      loc.mode = l.mode as any;
    }
    const hint = draftString(l.hint, MAX.short);
    if (hint) loc.hint = hint;
    const lat = typeof l.lat === 'number' && Math.abs(l.lat) <= 90 ? l.lat : undefined;
    const lng = typeof l.lng === 'number' && Math.abs(l.lng) <= 180 ? l.lng : undefined;
    if (lat != null && lng != null) Object.assign(loc, { lat, lng });
    const radiusKm = nonNegative(l.radiusKm);
    if (radiusKm != null && radiusKm > 0) loc.radiusKm = radiusKm;
    if (Object.keys(loc).length) draft.location = loc;
  }

  // An invite is for a resource nobody brings yet.
  if (!draft.assignTo && o.invite && typeof o.invite === 'object') {
    const email = draftString((o.invite as any).email, MAX.email);
    draft.invite = email && EMAIL_RE.test(email) ? { email } : {};
  }

  return draft;
}

/** Draft → the value of the `draft` query parameter. */
export async function encodeResourceDraft(draft: ResourceDraft): Promise<string> {
  const clean = sanitizeResourceDraft(draft);
  if (!clean) throw new Error('A resource draft needs a name');
  return encodeDraftParam(clean);
}

/** The `draft` query parameter → draft, or `null` if it cannot be read. Never throws. */
export async function decodeResourceDraft(param: string | null | undefined): Promise<ResourceDraft | null> {
  return sanitizeResourceDraft(await decodeDraftParam(param));
}
