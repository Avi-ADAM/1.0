// src/lib/server/salesApi.ts
//
// Pure, side-effect-free helpers for the External Sales Reporting API
// (PLAN_EXTERNAL_SALES_API). Kept separate from the SvelteKit endpoint so the
// validation + field-mapping logic can be unit-tested without the request
// machinery (mirrors the split used by saleClaimShared).

import { normalizeCode } from '$lib/money/currencies.js';
import {
  customerRefOf,
  decodeOrderCursor,
  encodeOrderCursor,
  MAX_CUSTOMER_REF
} from './ordersApi.js';
import { num, str } from './apiPublic/shop.js';

export const SALES_SCOPE = 'sales:report';
export const SALE_SOURCE = 'api';

export interface SalesPayload {
  productId: string;
  holderUserId: string;
  amount: number;
  quantity: number;
  saleDate: string;
  startDate: string | null;
  finishDate: string | null;
  externalId: string;
  note: string;
  /**
   * ISO-4217 code `amount` is in (PLAN_MULTI_CURRENCY). Optional: absent means
   * the rikma's own currency, which is what every caller sent before it existed.
   */
  currency?: string | null;
  /**
   * The storefront's own id for the customer this payment belongs to
   * (PLAN_EXTERNAL_SUBSCRIPTIONS S6) — same alphabet and limit as on an order.
   */
  customerRef?: string | null;
}

export type ValidationResult =
  | { ok: true; value: SalesPayload }
  | { ok: false; status: number; message: string };

function isIsoDate(v: unknown): boolean {
  if (typeof v !== 'string' || !v.trim()) return false;
  return !Number.isNaN(Date.parse(v));
}

/**
 * Validate the raw request body and normalise it into a SalesPayload.
 * Never throws — a bad body returns `{ ok: false, status: 400, message }`.
 * `saleDate` defaults to now; `quantity` defaults to 1.
 */
export function validateSalesPayload(body: any): ValidationResult {
  if (!body || typeof body !== 'object') {
    return { ok: false, status: 400, message: 'Invalid JSON body' };
  }

  const productId = body.productId != null ? String(body.productId) : '';
  const holderUserId = body.holderUserId != null ? String(body.holderUserId) : '';
  const amount = Number(body.amount);
  const quantity = body.quantity == null ? 1 : Number(body.quantity);
  const externalId = body.externalId != null ? String(body.externalId).trim() : '';
  const note = body.note != null ? String(body.note) : '';
  const currency = body.currency == null || body.currency === '' ? null : normalizeCode(body.currency);
  if (body.currency != null && body.currency !== '' && !currency) {
    return { ok: false, status: 400, message: 'currency must be an ISO-4217 code, e.g. "USD"' };
  }

  let customerRef: string | null = null;
  if (body.customerRef != null && body.customerRef !== '') {
    customerRef = customerRefOf(body.customerRef);
    if (!customerRef) return { ok: false, status: 400, message: CUSTOMER_REF_RULE };
  }

  if (!productId) return { ok: false, status: 400, message: 'productId is required' };
  if (!holderUserId) return { ok: false, status: 400, message: 'holderUserId is required' };
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, status: 400, message: 'amount must be a positive number' };
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { ok: false, status: 400, message: 'quantity must be a positive number' };
  }

  const saleDate = body.saleDate != null ? String(body.saleDate) : new Date().toISOString();
  if (body.saleDate != null && !isIsoDate(body.saleDate)) {
    return { ok: false, status: 400, message: 'saleDate must be an ISO date' };
  }

  let startDate: string | null = null;
  let finishDate: string | null = null;
  if (body.startDate != null) {
    if (!isIsoDate(body.startDate)) return { ok: false, status: 400, message: 'startDate must be an ISO date' };
    startDate = String(body.startDate);
  }
  if (body.finishDate != null) {
    if (!isIsoDate(body.finishDate)) return { ok: false, status: 400, message: 'finishDate must be an ISO date' };
    finishDate = String(body.finishDate);
  }

  return {
    ok: true,
    value: { productId, holderUserId, amount, quantity, saleDate, startDate, finishDate, externalId, note, currency, customerRef }
  };
}

/** What a bad customerRef is told — the body, the PATCH and the query share it. */
export const CUSTOMER_REF_RULE = `customerRef must be at most ${MAX_CUSTOMER_REF} characters of letters, digits and . _ : @ - — your own id for the customer, not their email or phone`;

/**
 * Map a validated payload onto the exact params the shared `createSale` action
 * expects. `projectId` is supplied by the caller (derived from the API key,
 * never the client); `availableQuantity` / `kindOf` come from the product row.
 */
export function buildCreateSaleParams(args: {
  payload: SalesPayload;
  projectId: string;
  availableQuantity: number;
  kindOf: string;
}): Record<string, unknown> {
  const { payload, projectId, availableQuantity, kindOf } = args;
  const params: Record<string, unknown> = {
    productId: payload.productId,
    projectId,
    userId: payload.holderUserId,
    total: payload.amount,
    quantity: payload.quantity,
    saleDate: payload.saleDate,
    availableQuantity,
    kindOf,
    source: SALE_SOURCE
  };
  if (payload.startDate) params.startDate = payload.startDate;
  if (payload.finishDate) params.finishDate = payload.finishDate;
  if (payload.externalId) params.externalId = payload.externalId;
  if (payload.note.trim()) params.note = payload.note.trim();
  if (payload.currency) params.entryCurrency = payload.currency;
  return params;
}

// ─── tagging and listing sales (PLAN_EXTERNAL_SUBSCRIPTIONS S6) ─────────────
//
// A sale reported by hand (or through POST /sales before S6) belongs to no
// order, so the Orders API never shows it. S6 lets the storefront — or a
// member, from the sales table — say whose payment it was after the fact
// (`setSaleCustomerRef`), and find every sale of one customer again
// (`GET /sales?customerRef=`). The cursor is the orders one: keyset on
// (updatedAt, id), so a sale tagged while a sync pages through moves to the
// end of the list instead of shifting every page after it.

export const SALE_LIST_DEFAULT_LIMIT = 50;
export const SALE_LIST_MAX_LIMIT = 100;

export interface SaleListQuery {
  customerRef: string | null;
  /** Only sales nobody tagged yet and that are not order lines — what is left to attribute. */
  untagged: boolean;
  updatedSince: string | null;
  limit: number;
  cursor: string | null;
}

export type SaleListValidation =
  | { ok: true; value: SaleListQuery }
  | { ok: false; message: string; problems: { field: string; message: string }[] };

/** `?customerRef=&untagged=&updatedSince=&limit=&cursor=` → a query, or every problem at once. */
export function parseSaleListQuery(params: URLSearchParams): SaleListValidation {
  const problems: { field: string; message: string }[] = [];

  let customerRef: string | null = null;
  const rawRef = params.get('customerRef');
  if (rawRef != null && rawRef !== '') {
    customerRef = customerRefOf(rawRef);
    if (!customerRef) problems.push({ field: 'customerRef', message: 'is not a customerRef' });
  }

  let untagged = false;
  const rawUntagged = params.get('untagged');
  if (rawUntagged != null && rawUntagged !== '') {
    if (rawUntagged === 'true') untagged = true;
    else if (rawUntagged !== 'false') problems.push({ field: 'untagged', message: 'must be true or false' });
  }
  if (customerRef && untagged) {
    problems.push({ field: 'untagged', message: 'cannot be combined with customerRef' });
  }

  let updatedSince: string | null = null;
  const rawSince = params.get('updatedSince');
  if (rawSince != null && rawSince !== '') {
    const t = Date.parse(rawSince);
    if (!Number.isFinite(t)) problems.push({ field: 'updatedSince', message: 'must be an ISO-8601 date-time' });
    else updatedSince = new Date(t).toISOString();
  }

  let limit = SALE_LIST_DEFAULT_LIMIT;
  const rawLimit = params.get('limit');
  if (rawLimit != null && rawLimit !== '') {
    const n = Number(rawLimit);
    if (!Number.isInteger(n) || n < 1 || n > SALE_LIST_MAX_LIMIT) {
      problems.push({ field: 'limit', message: `must be an integer 1–${SALE_LIST_MAX_LIMIT}` });
    } else {
      limit = n;
    }
  }

  let cursor: string | null = null;
  const rawCursor = params.get('cursor');
  if (rawCursor != null && rawCursor !== '') {
    if (!decodeOrderCursor(rawCursor)) problems.push({ field: 'cursor', message: 'is not a cursor this API gave' });
    else cursor = rawCursor;
  }

  if (problems.length) {
    return { ok: false, message: problems.map((p) => `${p.field} ${p.message}`).join('; '), problems };
  }
  return { ok: true, value: { customerRef, untagged, updatedSince, limit, cursor } };
}

/**
 * The Strapi filter for one page. The rikma is always the first clause — a
 * list is fenced to the key's rikma *in the query*, never after it. The
 * platform's own income (site-share, stake) is not a customer's payment and
 * is never listed; a null flag is a legacy row, i.e. an ordinary sale.
 */
export function saleListFilter(
  projectId: string,
  q: Pick<SaleListQuery, 'customerRef' | 'untagged' | 'updatedSince' | 'cursor'>
): Record<string, unknown> {
  const and: Record<string, unknown>[] = [
    { project: { id: { eq: String(projectId) } } },
    { or: [{ isSiteShareIncome: { null: true } }, { isSiteShareIncome: { eq: false } }] },
    { or: [{ isStakeIncome: { null: true } }, { isStakeIncome: { eq: false } }] }
  ];
  if (q.customerRef) and.push({ customerRef: { eq: q.customerRef } });
  // A sale that is a line of an order is attributed through the order (its
  // customerRef is on the order, `GET /orders` lists it) — never left to tag,
  // or the same payment would be counted twice.
  if (q.untagged) and.push({ customerRef: { null: true } }, { order: { id: { null: true } } });
  if (q.updatedSince) and.push({ updatedAt: { gte: q.updatedSince } });
  const after = q.cursor ? decodeOrderCursor(q.cursor) : null;
  if (after) {
    and.push({
      or: [
        { updatedAt: { gt: after.updatedAt } },
        { and: [{ updatedAt: { eq: after.updatedAt } }, { id: { gt: after.id } }] }
      ]
    });
  }
  return { and };
}

/** A sale as `GET /sales` shows it: money, product and period — never a person. */
export interface SaleView {
  saleId: string;
  externalId: string | null;
  customerRef: string | null;
  productId: string | null;
  productName: string | null;
  variantId: string | null;
  /** The order this sale is a line of, when it came through `POST /orders`. */
  orderRef: string | null;
  amount: number;
  quantity: number | null;
  /** The currency it was typed in, when not the rikma's own. */
  entryCurrency: string | null;
  saleDate: string | null;
  startDate: string | null;
  finishDate: string | null;
  recurring: boolean;
  source: 'api' | 'ui';
  /** `self` / `confirmed` / null count; `open` waits for the holder's consent. */
  holderStatus: string | null;
  holderUserId: string | null;
  splited: boolean;
  updatedAt: string | null;
}

export function toSaleView(node: { id?: string | number; attributes?: Record<string, any> | null }): SaleView | null {
  if (node?.id == null) return null;
  const a = node.attributes ?? {};
  const idOf = (rel: any) => (rel?.data?.id != null ? String(rel.data.id) : null);
  return {
    saleId: String(node.id),
    externalId: str(a.externalId),
    customerRef: str(a.customerRef),
    productId: idOf(a.matanot),
    productName: str(a.matanot?.data?.attributes?.name),
    variantId: idOf(a.product_variant),
    orderRef: str(a.order?.data?.attributes?.ref),
    amount: num(a.in) ?? 0,
    quantity: num(a.unit),
    entryCurrency: str(a.entryCurrency),
    saleDate: str(a.date) ?? str(a.createdAt),
    startDate: str(a.startDate),
    finishDate: str(a.finishDate),
    recurring: a.recurring === true,
    source: a.source === 'api' ? 'api' : 'ui',
    holderStatus: str(a.holderStatus),
    holderUserId: idOf(a.users_permissions_user),
    splited: a.splited === true,
    updatedAt: str(a.updatedAt)
  };
}

/** One page (one extra row asked for) → the views and the next cursor. */
export function saleListPage(
  nodes: Array<{ id?: string | number; attributes?: Record<string, any> | null }>,
  limit: number
): { sales: SaleView[]; nextCursor: string | null } {
  const page = nodes.slice(0, limit);
  const sales = page.map((n) => toSaleView(n)).filter((v): v is SaleView => !!v);
  const last = page[page.length - 1];
  const lastUpdated = str(last?.attributes?.updatedAt);
  const nextCursor =
    nodes.length > limit && last?.id != null && lastUpdated
      ? encodeOrderCursor(lastUpdated, String(last.id))
      : null;
  return { sales, nextCursor };
}

/**
 * The body of `PATCH /sales/{saleId}`: `{ "customerRef": "u_42" }` tags,
 * `{ "customerRef": null }` removes the tag. Anything else is refused.
 */
export function parseSaleTagBody(
  body: unknown
): { ok: true; customerRef: string | null } | { ok: false; message: string } {
  if (!body || typeof body !== 'object' || !('customerRef' in body)) {
    return { ok: false, message: 'body must be { "customerRef": "<id>" } or { "customerRef": null }' };
  }
  const raw = (body as { customerRef: unknown }).customerRef;
  if (raw === null || raw === '') return { ok: true, customerRef: null };
  const ref = customerRefOf(raw);
  return ref ? { ok: true, customerRef: ref } : { ok: false, message: CUSTOMER_REF_RULE };
}
