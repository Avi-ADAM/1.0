import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  validateSalesPayload,
  parseSaleListQuery,
  saleListFilter,
  saleListPage,
  toSaleView,
  parseSaleTagBody
} from './salesApi';
import { encodeOrderCursor } from './ordersApi';

const live = vi.hoisted(() => ({ value: true }));
vi.mock('$lib/server/apiPublic/catalog.js', () => ({
  saleCustomerRefSchemaLive: async () => live.value,
  strapiRun: () => async () => ({})
}));

import { setSaleCustomerRefHandler } from './actions/configs/setSaleCustomerRef';

// PLAN_EXTERNAL_SUBSCRIPTIONS S6 — tagging existing sales with the storefront's customer id.

describe('POST /sales customerRef', () => {
  const good = { productId: '1', holderUserId: '2', amount: 10 };
  it('keeps a valid customerRef and refuses an email-like garbage one', () => {
    const ok = validateSalesPayload({ ...good, customerRef: 'u_42' });
    expect(ok.ok && ok.value.customerRef).toBe('u_42');
    expect(validateSalesPayload({ ...good, customerRef: 'has space' }).ok).toBe(false);
    expect(validateSalesPayload({ ...good, customerRef: 'x'.repeat(65) }).ok).toBe(false);
  });
  it('absent customerRef is null', () => {
    const ok = validateSalesPayload(good);
    expect(ok.ok && ok.value.customerRef).toBeNull();
  });
});

describe('parseSaleListQuery', () => {
  it('defaults', () => {
    const r = parseSaleListQuery(new URLSearchParams());
    expect(r).toEqual({ ok: true, value: { customerRef: null, untagged: false, updatedSince: null, limit: 50, cursor: null } });
  });
  it('refuses customerRef together with untagged, a bad limit and a foreign cursor', () => {
    const r = parseSaleListQuery(new URLSearchParams('customerRef=u1&untagged=true&limit=500&cursor=nope'));
    expect(r.ok).toBe(false);
    if (r.ok === false) expect(r.problems.map((p) => p.field).sort()).toEqual(['cursor', 'limit', 'untagged']);
  });
});

describe('saleListFilter', () => {
  it('fences to the rikma first and leaves out platform income', () => {
    const f = saleListFilter('59', { customerRef: null, untagged: true, updatedSince: null, cursor: null }) as any;
    expect(f.and[0]).toEqual({ project: { id: { eq: '59' } } });
    expect(JSON.stringify(f)).toContain('isSiteShareIncome');
    expect(JSON.stringify(f)).toContain('isStakeIncome');
    expect(f.and).toContainEqual({ customerRef: { null: true } });
    // An order's line is attributed through the order — never offered for tagging.
    expect(f.and).toContainEqual({ order: { id: { null: true } } });
  });
  it('without untagged, order lines stay in the list (sync sees every sale)', () => {
    const f = saleListFilter('59', { customerRef: null, untagged: false, updatedSince: null, cursor: null }) as any;
    expect(JSON.stringify(f)).not.toContain('"order"');
  });
  it('a cursor continues after (updatedAt, id)', () => {
    const cursor = encodeOrderCursor('2026-12-01T00:00:00.000Z', '7');
    const f = saleListFilter('59', { customerRef: 'u1', untagged: false, updatedSince: null, cursor }) as any;
    expect(f.and).toContainEqual({ customerRef: { eq: 'u1' } });
    expect(JSON.stringify(f.and.at(-1))).toContain('"id":{"gt":"7"}');
  });
});

describe('saleListPage / toSaleView', () => {
  const node = (id: number, updatedAt: string) => ({
    id,
    attributes: {
      in: 100, unit: 1, date: '2026-11-01T00:00:00.000Z', updatedAt, source: 'ui',
      customerRef: id === 1 ? 'u_1' : null, holderStatus: 'self',
      matanot: { data: { id: '27', attributes: { name: 'Monthly' } } },
      order: { data: null }, users_permissions_user: { data: { id: '256' } }
    }
  });
  it('returns limit rows and a cursor only when there is more', () => {
    const p = saleListPage([node(1, '2026-12-01T00:00:00.000Z'), node(2, '2026-12-02T00:00:00.000Z')], 1);
    expect(p.sales).toHaveLength(1);
    expect(p.sales[0]).toMatchObject({ saleId: '1', customerRef: 'u_1', productId: '27', amount: 100, orderRef: null, holderUserId: '256' });
    expect(p.nextCursor).toBe(encodeOrderCursor('2026-12-01T00:00:00.000Z', '1'));
    expect(saleListPage([node(1, '2026-12-01T00:00:00.000Z')], 1).nextCursor).toBeNull();
  });
  it('never carries the note (site-share notes are internal)', () => {
    expect(Object.keys(toSaleView(node(1, 'x'))!)).not.toContain('note');
  });
});

describe('parseSaleTagBody', () => {
  it('tags, clears, refuses', () => {
    expect(parseSaleTagBody({ customerRef: 'acct:9' })).toEqual({ ok: true, customerRef: 'acct:9' });
    expect(parseSaleTagBody({ customerRef: null })).toEqual({ ok: true, customerRef: null });
    expect(parseSaleTagBody({}).ok).toBe(false);
    expect(parseSaleTagBody({ customerRef: '<b>' }).ok).toBe(false);
  });
});

describe('setSaleCustomerRef', () => {
  let calls: Array<[string, any]>;
  const strapiWith = (projectId: string, current: string | null, orderRef: string | null = null) => ({
    execute: vi.fn(async (qid: string, vars: any) => {
      calls.push([qid, vars]);
      if (qid === 'saleCustomerRefById') {
        const order = { data: orderRef ? { id: '9', attributes: { ref: orderRef } } : null };
        return { data: { sale: { data: { id: vars.id, attributes: { customerRef: current, project: { data: { id: projectId } }, order } } } } };
      }
      return { data: {} };
    })
  });
  const ctx = { userId: '256', jwt: 'j' } as any;
  const run = (strapi: any, params: any) =>
    setSaleCustomerRefHandler(params, ctx, { strapi, notifier: {} } as any);

  beforeEach(() => {
    calls = [];
    live.value = true;
  });

  it('tags a sale of this rikma', async () => {
    const r: any = await run(strapiWith('59', null), { projectId: '59', saleId: '5', customerRef: 'u_42' });
    expect(r).toEqual({ saleId: '5', customerRef: 'u_42', previous: null, changed: true });
    expect(calls.at(-1)).toEqual(['saleSetCustomerRef', { id: '5', customerRef: 'u_42' }]);
  });

  it('the same tag again writes nothing', async () => {
    const r: any = await run(strapiWith('59', 'u_42'), { projectId: '59', saleId: '5', customerRef: 'u_42' });
    expect(r.changed).toBe(false);
    expect(calls.map((c) => c[0])).toEqual(['saleCustomerRefById']);
  });

  it('clears with an empty customerRef', async () => {
    const r: any = await run(strapiWith('59', 'u_42'), { projectId: '59', saleId: '5', customerRef: '' });
    expect(r).toMatchObject({ customerRef: null, previous: 'u_42', changed: true });
  });

  it("a sale of another rikma is NOT_FOUND and is never written", async () => {
    await expect(run(strapiWith('60', null), { projectId: '59', saleId: '5', customerRef: 'u_42' })).rejects.toMatchObject({
      code: 'NOT_FOUND'
    });
    expect(calls.map((c) => c[0])).not.toContain('saleSetCustomerRef');
  });

  it("an order's line is SALE_IN_ORDER and is never written — the order carries the customer", async () => {
    await expect(
      run(strapiWith('59', null, '59:pi_1'), { projectId: '59', saleId: '5', customerRef: 'u_42' })
    ).rejects.toMatchObject({ code: 'SALE_IN_ORDER', details: { orderRef: '59:pi_1' } });
    expect(calls.map((c) => c[0])).not.toContain('saleSetCustomerRef');
  });

  it("a stray tag on an order's line may still be cleared", async () => {
    const r: any = await run(strapiWith('59', 'u_42', '59:pi_1'), { projectId: '59', saleId: '5', customerRef: '' });
    expect(r).toMatchObject({ customerRef: null, changed: true });
  });

  it('refuses a bad id before reading anything', async () => {
    await expect(run(strapiWith('59', null), { projectId: '59', saleId: '5', customerRef: 'a b' })).rejects.toMatchObject({
      code: 'VALIDATION_FAILED'
    });
    expect(calls).toHaveLength(0);
  });

  it('before the column deploys: CUSTOMER_REF_NOT_READY', async () => {
    live.value = false;
    await expect(run(strapiWith('59', null), { projectId: '59', saleId: '5', customerRef: 'u_42' })).rejects.toMatchObject({
      code: 'CUSTOMER_REF_NOT_READY'
    });
  });
});

describe('sales table: untagged only', () => {
  it("hides tagged sales and order lines — what is left is what a member can tag", async () => {
    const { filterSales } = await import('$lib/shop/manage');
    const row = (id: string, extra: Record<string, unknown>) => ({
      id, date: '2026-12-01T00:00:00.000Z', amount: 10, units: 1, productId: '1', productName: 'p',
      variantLabel: null, orderId: null, source: 'ui' as const, holderId: null, holderName: null,
      holderStatus: 'self', splited: false, inSplit: false, customerRef: null, ...extra
    });
    const rows = [row('1', {}), row('2', { customerRef: 'u_1' }), row('3', { orderId: '9' })];
    const out = filterSales(rows as any, { range: 'all', source: 'all', now: Date.now(), untagged: true });
    expect(out.map((r) => r.id)).toEqual(['1']);
  });
});
