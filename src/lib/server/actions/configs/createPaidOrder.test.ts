/**
 * `createPaidOrder` against an in-memory Strapi (PLAN_SHOP_CUSTOMER_EXPERIENCE
 * §3.3/§5.4).
 *
 * The pure decisions are covered in ordersApi.test.ts; this file is about the
 * writes: a sale per line through `createSale` (with the variant's own stock),
 * a retry that changes nothing, a retry that finishes a half-written order
 * without selling a line twice, and a reused id that is refused.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// Promotions are read and counted with the service token (promotions/pricing.ts);
// here they are a seam — null means "no promotion could be read", the default.
const promo = vi.hoisted(() => ({
  pricePaidOrderFor: vi.fn(async (..._a: any[]): Promise<any> => null),
  recordPromoUsage: vi.fn(async (..._a: any[]) => {}),
  tagPromoOrderLines: vi.fn(async (..._a: any[]) => {}),
  tagPromoSales: vi.fn(async (..._a: any[]) => {}),
  fetchOrderLinePromotions: vi.fn(async (..._a: any[]) => new Map<number, string>())
}));
vi.mock('$lib/server/promotions/pricing', () => promo);

// What the rikma's shipping settings answer — a seam; orderShipping.test.ts covers the record.
const shippingQuote = vi.hoisted(() => ({ quoteForRikma: vi.fn(async (..._a: any[]): Promise<any> => ({ configured: false, quote: null })) }));
vi.mock('$lib/server/shop/shipping', () => shippingQuote);

import { createPaidOrderConfig } from './createPaidOrder.js';
import { createSaleConfig } from './createSale.js';
import { confirmOrderPaymentConfig } from './confirmOrderPayment.js';
import {
  cancelOrderConfig,
  markOrderFulfilledConfig,
  setOrderTrackingConfig,
  markOrderShippedConfig
} from './orderLifecycle.js';
import { validateOrderPayload, type OrderPayload } from '$lib/server/ordersApi.js';
import { resetStockFlagsVerdict } from '$lib/server/shop/stockFlags.js';
import { resetShippingSchemaVerdict } from '$lib/server/shop/shippingConfig.js';
import { readTracking } from '$lib/shop/tracking';

type Row = Record<string, any>;

function makeDb() {
  return {
    products: new Map<string, Row>([
      ['1842', { name: 'סדנת קרמיקה', price: 280, pricingMode: 'fixed', quant: 0, kindOf: 'total', status_of_voting: 'active', hasVariants: true }],
      ['1901', { name: 'ספל', price: 40, pricingMode: 'fixed', quant: 5, kindOf: 'total', status_of_voting: 'active', hasVariants: false }]
    ]),
    variants: new Map<string, Row>([
      ['77', { sku: 'KER-M-RED', name: 'M / אדום', optionValues: [], quant: 3, active: true, product: '1842', project: '57' }]
    ]),
    orders: [] as Row[],
    lines: [] as Row[],
    sales: [] as Row[],
    calls: [] as string[],
    failOnce: new Set<string>(),
    /** Is the `unlimited` column deployed in this Strapi? (§2.5) */
    flagsLive: false,
    /** Are `Project.shipping` / `Order.shipping` deployed? */
    shippingLive: false
  };
}
let db: ReturnType<typeof makeDb>;

const idsOf = (rows: Row[]) => ({ data: rows });

function orderNode(o: Row) {
  return {
    id: o.id,
    attributes: {
      ...o.data,
      holder: { data: o.data.holder ? { id: o.data.holder } : null },
      lines: idsOf(
        db.lines
          .filter((l) => l.order === o.id)
          .map((l) => ({
            id: l.id,
            attributes: {
              ...l,
              matanot: { data: { id: l.matanot } },
              variant: { data: l.variant ? { id: l.variant } : null }
            }
          }))
      ),
      sales: idsOf(
        db.sales
          .filter((s) => s.order === o.id)
          .map((s) => ({
            id: s.id,
            attributes: {
              externalId: s.externalId,
              in: s.in,
              unit: s.unit,
              note: s.note ?? null,
              holderStatus: s.holderStatus,
              splited: s.splited === true,
              users_permissions_user: { data: { id: s.holder } },
              tosplits: idsOf((s.tosplits ?? []).map((id: string) => ({ id })))
            }
          }))
      )
    }
  };
}

const strapi = {
  async execute(qid: string, vars: any) {
    db.calls.push(qid);
    if (db.failOnce.has(qid)) {
      db.failOnce.delete(qid);
      throw new Error(`boom: ${qid}`);
    }
    switch (qid) {
      case 'rikmaApiOrderByRef': {
        const o = db.orders.find((x) => x.data.ref === vars.ref);
        return { data: { orders: idsOf(o ? [orderNode(o)] : []) } };
      }
      case 'rikmaApiOrdersList': {
        // The fake honours only the ref clause — enough for the conflict check.
        const refClause = vars.f.and.find((c: any) => c.ref)?.ref?.eq;
        const o = db.orders.find((x) => x.data.ref === refClause);
        return { data: { orders: idsOf(o ? [{ id: o.id, attributes: { ...orderNode(o).attributes, customerRef: o.data.customerRef ?? null } }] : []) } };
      }
      case 'rikmaApiShippingSchema':
        if (!db.shippingLive) throw new Error('GRAPHQL_VALIDATION_FAILED: Cannot query field "shipping"');
        return { data: { projects: idsOf([]), orders: idsOf([]) } };
      case 'rikmaApiOrderSetShipping':
        db.orders.find((x) => x.id === String(vars.id))!.shipping = vars.shipping;
        return { data: { updateOrder: { data: { id: vars.id } } } };
      case 'orderShippingById': {
        const o = db.orders.find((x) => x.id === String(vars.id));
        return { data: { orders: idsOf(o ? [{ id: o.id, attributes: { shipping: o.shipping ?? null } }] : []) } };
      }
      case 'ordersApiProject':
        return { data: { project: { data: { id: '57', attributes: { projectName: 'האוהל', currencyCode: 'ILS' } } } } };
      case 'ordersApiProducts':
        return {
          data: {
            matanots: idsOf(
              vars.ids.filter((id: string) => db.products.has(id)).map((id: string) => ({ id, attributes: db.products.get(id) }))
            )
          }
        };
      case 'ordersApiVariants':
        return {
          data: {
            productVariants: idsOf(
              vars.ids
                .filter((id: string) => db.variants.has(id))
                .map((id: string) => {
                  const v = db.variants.get(id)!;
                  return { id, attributes: { ...v, matanot: { data: { id: v.product } } } };
                })
            )
          }
        };
      case 'rikmaApiOrderCreate': {
        const id = String(100 + db.orders.length);
        db.orders.push({ id, data: vars.data });
        return { data: { createOrder: { data: { id, attributes: { ref: vars.data.ref } } } } };
      }
      case 'rikmaApiOrderLineCreate': {
        const id = String(200 + db.lines.length);
        db.lines.push({ id, ...vars.data });
        return { data: { createOrderLine: { data: { id } } } };
      }
      case 'saleProductHasVariants':
        return { data: { matanot: { data: { id: vars.id, attributes: { hasVariants: db.products.get(vars.id)?.hasVariants } } } } };
      case 'saleVariantInfo': {
        const v = db.variants.get(vars.id);
        return {
          data: {
            productVariant: {
              data: v ? { id: vars.id, attributes: { quant: v.quant, active: v.active, matanot: { data: { id: v.product } }, project: { data: { id: v.project } } } } : null
            }
          }
        };
      }
      case 'createSaleRecord': {
        const id = String(5500 + db.sales.length);
        db.sales.push({ id, externalId: vars.externalId, matanot: vars.matanot, in: vars.in, unit: vars.unit, holderStatus: vars.holderStatus, source: vars.source, holder: String(vars.users_permissions_user), note: vars.note });
        return { data: { createSale: { data: { id, attributes: { in: vars.in, matanot: { data: { attributes: { name: 'x' } } } } } } } };
      }
      case 'saleLinkShop': {
        const s = db.sales.find((x) => x.id === String(vars.id))!;
        s.order = vars.order;
        s.variant = vars.product_variant;
        return { data: { updateSale: { data: { id: s.id } } } };
      }
      case 'rikmaApiVariantQuant':
        db.variants.get(vars.id)!.quant = vars.quant;
        return { data: { updateProductVariant: { data: { id: vars.id, attributes: { quant: vars.quant } } } } };
      case 'updateMatanotQuant':
        db.products.get(vars.id)!.quant = vars.quant;
        return { data: { updateMatanot: { data: { id: vars.id, attributes: { quant: vars.quant } } } } };
      case 'rikmaApiOrderUpdate': {
        const o = db.orders.find((x) => x.id === String(vars.id))!;
        Object.assign(o.data, vars.data);
        return { data: { updateOrder: { data: { id: o.id, attributes: { status: o.data.status } } } } };
      }
      case 'saleRefundReset': {
        const s = db.sales.find((x) => x.id === String(vars.id))!;
        Object.assign(s, { in: vars.in, unit: vars.unit, note: vars.note });
        return { data: { updateSale: { data: { id: s.id } } } };
      }
      // The `unlimited` flag — a schema without it fails validation, as Strapi does.
      case 'stockFlagsSchema':
        if (!db.flagsLive) throw new Error('GRAPHQL_VALIDATION_FAILED: Cannot query field "unlimited"');
        return { data: { productVariants: idsOf([]), matanots: idsOf([]) } };
      case 'stockFlagsVariants':
        return {
          data: {
            productVariants: idsOf(
              vars.ids.filter((id: string) => db.variants.has(id)).map((id: string) => {
                const v = db.variants.get(id)!;
                return { id, attributes: { quant: v.quant, unlimited: v.unlimited ?? null } };
              })
            )
          }
        };
      case 'stockFlagsMatanots':
        return {
          data: {
            matanots: idsOf(
              vars.ids.filter((id: string) => db.products.has(id)).map((id: string) => {
                const p = db.products.get(id)!;
                return { id, attributes: { quant: p.quant, unlimited: p.unlimited ?? null, stockUnlimited: null } };
              })
            )
          }
        };
      case 'stockWriteVariant': {
        const v = db.variants.get(vars.id)!;
        Object.assign(v, { quant: vars.quant, unlimited: vars.unlimited });
        return { data: { updateProductVariant: { data: { id: vars.id, attributes: { quant: v.quant, unlimited: v.unlimited } } } } };
      }
      case 'stockWriteMatanot': {
        const p = db.products.get(vars.id)!;
        Object.assign(p, { quant: vars.quant, unlimited: vars.unlimited });
        return { data: { updateMatanot: { data: { id: vars.id, attributes: { quant: p.quant, unlimited: p.unlimited } } } } };
      }
      // S3 — the rikma's members, for a holder named by the storefront.
      case 'saleClaimProjectInfo':
        return { data: { project: { data: { id: '57', attributes: { projectName: 'האוהל', currencyCode: 'ILS', restime: 'feh', user_1s: idsOf([{ id: '9' }, { id: '12' }]) } } } } };
      case 'createSaleClaimDecision': {
        const id = String(800 + db.calls.filter((c) => c === 'createSaleClaimDecision').length);
        return { data: { createDecision: { data: { id } } } };
      }
      case 'updateSaleHolderLink': {
        const s = db.sales.find((x) => x.id === String(vars.id))!;
        s.decision = vars.decision;
        return { data: { updateSale: { data: { id: s.id } } } };
      }
      case '32createTimeGrama':
        return { data: { createTimegrama: { data: { id: '1' } } } };
      case 'saleByExternalId': {
        const s = db.sales.find((x) => x.externalId === vars.externalId);
        return { data: { sales: idsOf(s ? [{ id: s.id, attributes: { holderStatus: s.holderStatus } }] : []) } };
      }
      default:
        throw new Error(`unexpected qid ${qid}`);
    }
  }
};

const notices: any[] = [];
const notifier = { notify: async (config: any) => void notices.push(config) };
const context = { userId: '9', jwt: 'admin', lang: 'he' } as any;

function order(over: Record<string, any> = {}): OrderPayload {
  const v = validateOrderPayload({
    externalId: 'pi_1',
    delivery: { preference: 'pickup' },
    lines: [
      { productId: '1842', variantId: '77', quantity: 2, unitPrice: 310 },
      { productId: '1901', quantity: 2, unitPrice: 40 },
      { productId: '1901', quantity: 1, unitPrice: 40 }
    ],
    ...over
  });
  if (v.ok === false) throw new Error(v.message);
  return v.value;
}

const run = (o: OrderPayload) =>
  (createPaidOrderConfig.graphqlOperation as any)({ projectId: '57', order: o }, context, { strapi, notifier });

beforeEach(() => {
  db = makeDb();
  notices.length = 0;
  resetStockFlagsVerdict();
  resetShippingSchemaVerdict();
  shippingQuote.quoteForRikma.mockImplementation(async () => ({ configured: false, quote: null }));
  for (const fn of Object.values(promo)) fn.mockClear();
  promo.pricePaidOrderFor.mockImplementation(async () => null);
  promo.fetchOrderLinePromotions.mockImplementation(async () => new Map());
});

describe('createPaidOrder', () => {
  it('writes an order, its lines, and a self-held sale per line', async () => {
    const r = await run(order());
    expect(r).toMatchObject({ duplicated: false, orderRef: '57:pi_1', status: 'paid', oversold: false, total: 740, currency: 'ILS' });
    expect(db.orders[0].data).toMatchObject({ status: 'paid', source: 'api', holder: '9', currencyCode: 'ILS', total: 740 });
    expect(db.lines.map((l) => l.position)).toEqual([0, 1, 2]);
    expect(db.sales.map((s) => [s.externalId, s.in, s.holderStatus, s.source])).toEqual([
      ['pi_1:1', 620, 'self', 'api'],
      ['pi_1:2', 80, 'self', 'api'],
      ['pi_1:3', 40, 'self', 'api']
    ]);
    expect(db.sales.every((s) => s.order === r.orderId)).toBe(true);
    expect(db.sales[0].variant).toBe('77');
    expect(r.lines.map((l: any) => l.saleId)).toEqual(db.sales.map((s) => s.id));
    expect(notices).toHaveLength(1);
    // A buyer placed it, so the key's owner is told like everyone else.
    expect(notices[0].recipients.config.notifyActorOffSite).toBe(true);
  });

  it("moves the variant's own stock, and carries the product's from line to line", async () => {
    await run(order());
    expect(db.variants.get('77')!.quant).toBe(1); // 3 − 2, read from the server
    expect(db.products.get('1842')!.quant).toBe(0); // a variant product's quant is not touched
    expect(db.products.get('1901')!.quant).toBe(2); // 5 − 2 − 1, not 5 − 1
  });

  it('records an oversold order instead of refusing it, and says so', async () => {
    const r = await run(order({ lines: [{ productId: '1842', variantId: '77', quantity: 5, unitPrice: 310 }] }));
    expect(r.oversold).toBe(true);
    expect(db.orders[0].data.oversold).toBe(true);
    expect(db.variants.get('77')!.quant).toBe(-2);
    expect(notices[0].intent).toBe('review');
    expect(notices[0].templates.title.he).toBe('🛒 הזמנה מהאתר — חסר במלאי');
    expect(notices[0].templates.body.he).toContain('חסרות 2 יחידות');
  });

  it("names the order by the storefront's number, never by its ref", async () => {
    const r = await run(order({ displayNumber: '1042' }));
    expect(db.orders[0].data.displayNumber).toBe('1042');
    expect(r.displayNumber).toBe('1042');
    expect(db.sales[0].note).toBe('הזמנה 1042');
    const body = notices[0].templates.body.he;
    expect(body).toContain('הזמנה 1042');
    expect(body).toContain('5 פריטים'); // 2 + 2 + 1 units, not 3 lines
    expect(body).not.toContain('57:pi_1');
    expect(notices[0].templates.title.he).toBe('🛒 הזמנה חדשה מהאתר');
  });

  it('falls back to our row id when the storefront sent no number', async () => {
    const r = await run(order());
    expect(r.displayNumber).toBeNull();
    expect(notices[0].templates.body.he).toContain(`הזמנה ${r.orderId}`);
  });

  it('a retry of a finished order changes nothing and tells nobody again', async () => {
    await run(order());
    const writes = db.calls.length;
    const r = await run(order({ buyer: { phone: '052-0000000' } }));
    expect(r.duplicated).toBe(true);
    expect(db.sales).toHaveLength(3);
    expect(db.calls.slice(writes)).toEqual(['rikmaApiOrderByRef']);
    expect(notices).toHaveLength(1);
  });

  it('stores customerRef, and leaves the field out of the row when none was sent', async () => {
    await run(order({ customerRef: 'u_42' }));
    expect(db.orders[0].data.customerRef).toBe('u_42');
    await run(order({ externalId: 'pi_2' }));
    expect('customerRef' in db.orders[1].data).toBe(false);
  });

  it('a retry with the same customerRef is a retry; another customerRef is refused', async () => {
    await run(order({ customerRef: 'u_42' }));
    expect((await run(order({ customerRef: 'u_42' }))).duplicated).toBe(true);
    await expect(run(order({ customerRef: 'u_43' }))).rejects.toMatchObject({ code: 'EXTERNAL_ID_CONFLICT' });
    expect(db.orders).toHaveLength(1);
  });

  it('a reused id with different lines is refused', async () => {
    await run(order());
    await expect(
      run(order({ lines: [{ productId: '1901', quantity: 9, unitPrice: 40 }] }))
    ).rejects.toMatchObject({ code: 'EXTERNAL_ID_CONFLICT' });
  });

  it('a retry finishes a half-written order without selling a line twice', async () => {
    // Die after the first sale: the second createSaleRecord throws.
    let sales = 0;
    const original = strapi.execute.bind(strapi);
    strapi.execute = async (qid: string, vars: any) => {
      if (qid === 'createSaleRecord' && ++sales === 2) throw new Error('network');
      return original(qid, vars);
    };
    await expect(run(order())).rejects.toThrow('network');
    strapi.execute = original;
    expect(db.sales).toHaveLength(1);

    const r = await run(order());
    expect(r.duplicated).toBe(false);
    expect(db.orders).toHaveLength(1);
    expect(db.lines).toHaveLength(3);
    expect(db.sales.map((s) => s.externalId)).toEqual(['pi_1:1', 'pi_1:2', 'pi_1:3']);
  });

  it('adopts a sale whose link to the order never landed', async () => {
    db.failOnce.add('saleLinkShop'); // the first sale is written but not linked
    await run(order());
    expect(db.sales[0].order).toBeUndefined();

    const r = await run(order());
    expect(db.sales).toHaveLength(3); // no fourth sale
    expect(db.sales[0].order).toBe(r.orderId); // the link was mended
  });

  it('refuses before writing anything', async () => {
    await expect(
      run(order({ lines: [{ productId: '1842', quantity: 1, unitPrice: 310 }] }))
    ).rejects.toMatchObject({ code: 'VARIANT_REQUIRED' });
    expect(db.orders).toHaveLength(0);
    expect(db.sales).toHaveLength(0);
  });
});

describe('createSale with a variant', () => {
  const sale = (params: Record<string, any>) =>
    (createSaleConfig.graphqlOperation as any)(
      { projectId: '57', userId: '9', total: 310, quantity: 1, saleDate: '2026-10-18T00:00:00Z', availableQuantity: 0, ...params },
      context,
      { strapi, notifier }
    );

  it('refuses a variant product sold without its variant', async () => {
    await expect(sale({ productId: '1842' })).rejects.toMatchObject({ code: 'VARIANT_REQUIRED' });
    expect(db.sales).toHaveLength(0);
  });

  it("refuses another product's variant", async () => {
    await expect(sale({ productId: '1901', variantId: '77' })).rejects.toMatchObject({ code: 'VARIANT_NOT_FOUND' });
  });

  it('keeps the plain path exactly as it was', async () => {
    const r = await sale({ productId: '1901', availableQuantity: 5 });
    expect(r.newQuantity).toBe(4);
    expect(db.calls).not.toContain('saleLinkShop');
  });
});

// ─── after the order (orderLifecycle.ts) ────────────────────────────────────

const act = (config: any, params: Record<string, any>, userId = '9') =>
  config.graphqlOperation({ projectId: '57', orderRef: '57:pi_1', ...params }, { ...context, userId }, { strapi, notifier });

describe('markOrderShipped / markOrderFulfilled', () => {
  it('moves the order forward and stamps the time', async () => {
    await run(order());
    const shipped = await act(markOrderShippedConfig, {}, '12');
    expect(shipped).toMatchObject({ status: 'shipped', changed: true });
    expect(db.orders[0].data.shippedAt).toBeTruthy();
    const done = await act(markOrderFulfilledConfig, {});
    expect(done).toMatchObject({ status: 'fulfilled', changed: true, from: 'shipped' });
  });

  it('twice is once, and backwards is refused', async () => {
    await run(order());
    await act(markOrderShippedConfig, {});
    expect(await act(markOrderShippedConfig, {})).toMatchObject({ changed: false });
    await act(markOrderFulfilledConfig, {});
    await expect(act(markOrderShippedConfig, {})).rejects.toMatchObject({ code: 'INVALID_TRANSITION' });
  });

  it('an unknown order is NOT_FOUND', async () => {
    await expect(act(markOrderShippedConfig, { orderRef: '57:nope' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('cancelOrder', () => {
  it('the holder resets their own sales, keeps them, and gets the stock back', async () => {
    await run(order());
    notices.length = 0;
    const r = await act(cancelOrderConfig, { reason: 'הקונה ביטל' });
    expect(r).toMatchObject({ status: 'cancelled', alreadyCancelled: false, restocked: true });
    expect(r.refunds.reset).toHaveLength(3);
    expect(db.sales).toHaveLength(3); // nothing deleted
    expect(db.sales.every((s) => s.in === 0 && s.unit === 0)).toBe(true);
    expect(db.sales[0].note).toContain('היה 620 עבור 2');
    expect(db.orders[0].data.status).toBe('cancelled');
    expect(db.variants.get('77')!.quant).toBe(3); // 1 + 2 back
    expect(db.products.get('1901')!.quant).toBe(5); // 2 + 2 + 1 back
    expect(r.stockChanges).toEqual([{ productId: '1842', variantId: '77', quant: 3, unlimited: false }]);
    expect(notices[0].intent).toBe('outcome');
  });

  it('only the holder may refund — it is their money', async () => {
    await run(order());
    await expect(act(cancelOrderConfig, {}, '12')).rejects.toMatchObject({ code: 'NOT_HOLDER' });
    expect(db.sales.every((s) => s.in > 0)).toBe(true);
  });

  it('a sale already in a split is left as it is, and the rikma is asked to settle it', async () => {
    await run(order());
    db.sales[0].tosplits = ['31'];
    notices.length = 0;
    const r = await act(cancelOrderConfig, {});
    expect(r.refunds.afterSplit).toEqual([db.sales[0].id]);
    expect(db.sales[0].in).toBe(620);
    expect(db.sales[1].in).toBe(0);
    expect(db.orders[0].data.note).toContain(db.sales[0].id);
    expect(notices[0].intent).toBe('review');
  });

  it('a shipped order is not back on the shelf unless asked', async () => {
    await run(order());
    await act(markOrderShippedConfig, {});
    const r = await act(cancelOrderConfig, {});
    expect(r.restocked).toBe(false);
    expect(db.variants.get('77')!.quant).toBe(1);
    const again = await act(cancelOrderConfig, { restock: true });
    expect(again.alreadyCancelled).toBe(true);
    expect(db.variants.get('77')!.quant).toBe(1); // a retry never restocks
  });

  it('a retried cancel finishes the resets and restocks nothing twice', async () => {
    await run(order());
    let resets = 0;
    const original = strapi.execute.bind(strapi);
    strapi.execute = async (qid: string, vars: any) => {
      if (qid === 'saleRefundReset' && ++resets === 2) throw new Error('network');
      return original(qid, vars);
    };
    await expect(act(cancelOrderConfig, {})).rejects.toThrow('network');
    strapi.execute = original;
    expect(db.orders[0].data.status).toBe('paid'); // status is written after the resets

    const r = await act(cancelOrderConfig, {});
    expect(r.refunds.already).toHaveLength(1);
    expect(r.refunds.reset).toHaveLength(2);
    expect(db.variants.get('77')!.quant).toBe(3); // restocked exactly once
  });
});

// ─── the unlimited flag (§2.5) ──────────────────────────────────────────────
//
// `-1` used to be both a count and "unlimited": a variant at 0 that sold one
// unit landed on -1 and was unlimited from then on. With the column deployed,
// the flag says unlimited and `-1` is a queue of one.

const one = (quantity: number, externalId = 'pi_1') =>
  order({ externalId, lines: [{ productId: '1842', variantId: '77', quantity, unitPrice: 310 }] });

describe('the unlimited flag', () => {
  beforeEach(() => {
    db.flagsLive = true;
  });

  it('0 − 1 is one unit waiting, written as a count — and the next sale keeps counting', async () => {
    db.variants.get('77')!.quant = 0;
    const r = await run(one(1));
    expect(r.oversold).toBe(true);
    expect(db.variants.get('77')).toMatchObject({ quant: -1, unlimited: false });
    expect(db.calls).toContain('stockWriteVariant');
    expect(db.calls).not.toContain('rikmaApiVariantQuant');

    const next = await run(one(1, 'pi_2'));
    expect(next.oversold).toBe(true); // -1 is not "unlimited"
    expect(db.variants.get('77')).toMatchObject({ quant: -2, unlimited: false });
  });

  it('a row from before the flag stops being legacy the first time it moves', async () => {
    db.variants.get('77')!.quant = 0; // unlimited: undefined — never written
    await run(one(1));
    expect(db.variants.get('77')!.unlimited).toBe(false);
  });

  it('a product without variants counts past zero the same way', async () => {
    db.products.get('1901')!.quant = 1;
    await run(order({ lines: [{ productId: '1901', quantity: 2, unitPrice: 40 }] }));
    expect(db.products.get('1901')).toMatchObject({ quant: -1, unlimited: false });
  });

  it('an unlimited variant is never moved, whatever number sits beside the flag', async () => {
    Object.assign(db.variants.get('77')!, { quant: 4, unlimited: true });
    const r = await run(one(9));
    expect(r.oversold).toBe(false);
    expect(db.variants.get('77')).toMatchObject({ quant: 4, unlimited: true });
  });

  it('cancelling an order oversold to -1 restocks it to 0, it is not skipped as unlimited', async () => {
    db.variants.get('77')!.quant = 0;
    await run(one(1));
    const r = await act(cancelOrderConfig, {});
    expect(db.variants.get('77')).toMatchObject({ quant: 0, unlimited: false });
    expect(r.stockChanges).toEqual([{ productId: '1842', variantId: '77', quant: 0, unlimited: false }]);
  });

  it('before the column is deployed, -1 is still read as unlimited (the old behaviour)', async () => {
    db.flagsLive = false;
    db.variants.get('77')!.quant = -1;
    await run(one(1));
    expect(db.variants.get('77')!.quant).toBe(-1);
    expect(db.calls).not.toContain('stockWriteVariant');
  });
});

// ─── payment by arrangement (PLAN_SHOP_OPERATIONS §5) ───────────────────────

describe('arranged orders', () => {
  const arranged = (over: Record<string, any> = {}) =>
    order({
      externalId: 'arr_1',
      payment: 'arranged',
      buyer: { name: 'דנה', phone: '050-1234567' },
      delivery: { preference: 'delivery', fee: 20 },
      ...over
    });
  const confirm = (params: Record<string, any>, userId = '9') =>
    act(confirmOrderPaymentConfig, { orderRef: '57:arr_1', method: 'bit', ...params }, userId);

  it('writes the order and its lines — no holder, no sale, no stock', async () => {
    const r = await run(arranged());
    expect(r).toMatchObject({ status: 'pendingPayment', total: 760, oversold: false });
    expect(r.expiresAt).toBeTruthy();
    expect(db.orders[0].data).toMatchObject({ status: 'pendingPayment', holder: null, paidAt: null });
    expect(db.lines).toHaveLength(3);
    expect(db.sales).toHaveLength(0);
    expect(db.variants.get('77')!.quant).toBe(3);
    expect(notices[0].metadata.type).toBe('arrangedOrder');
    expect(notices[0].recipients.config.notifyActorOffSite).toBe(true);
  });

  it('a retry is the same order, and tells nobody again', async () => {
    await run(arranged());
    const again = await run(arranged());
    expect(again).toMatchObject({ duplicated: true, status: 'pendingPayment' });
    expect(db.orders).toHaveLength(1);
    expect(notices).toHaveLength(1);
  });

  it('a charge reported under its id is refused', async () => {
    await run(arranged());
    await expect(run(order({ externalId: 'arr_1' }))).rejects.toMatchObject({ code: 'EXTERNAL_ID_CONFLICT' });
  });

  it('cannot be shipped before the money', async () => {
    await run(arranged());
    await expect(act(markOrderShippedConfig, { orderRef: '57:arr_1' })).rejects.toMatchObject({ code: 'PAYMENT_PENDING' });
  });

  it('the member who got the money confirms it: holder, a sale per line, stock, paid', async () => {
    await run(arranged());
    notices.length = 0;
    const r = await confirm({}, '12');
    expect(r).toMatchObject({ status: 'paid', changed: true, total: 760, underCatalog: false });
    expect(db.orders[0].data).toMatchObject({ status: 'paid', holder: '12', paymentMethod: 'bit', total: 760 });
    expect(db.sales.map((s) => [s.externalId, s.in, s.holder, s.holderStatus])).toEqual([
      ['arr_1:1', 620, '12', 'self'],
      ['arr_1:2', 80, '12', 'self'],
      ['arr_1:3', 40, '12', 'self']
    ]);
    expect(db.variants.get('77')!.quant).toBe(1);
    expect(r.stockChanges).toEqual([{ productId: '1842', variantId: '77', quant: 1, unlimited: false }]);
    expect(notices[0].metadata.type).toBe('paidOrder');
  });

  it('what arrived is what is recorded — a discount is spread and noted', async () => {
    await run(arranged());
    const r = await confirm({ amount: 380, method: 'cash', note: 'הנחת חבר' });
    expect(r.underCatalog).toBe(true);
    expect(db.sales.map((s) => s.in)).toEqual([310, 40, 20]);
    expect(db.orders[0].data.note).toContain('order.note.arrangedPaid');
    expect(db.orders[0].data.note).toContain('760');
    expect(db.orders[0].data.note).toContain('הנחת חבר');
  });

  it('twice is once; a second member is refused — it is not their money', async () => {
    await run(arranged());
    await confirm({}, '12');
    expect(await confirm({}, '12')).toMatchObject({ changed: false });
    await expect(confirm({}, '9')).rejects.toMatchObject({ code: 'NOT_HOLDER' });
    expect(db.sales).toHaveLength(3);
  });

  it('a confirm that died half way is finished by its member, without selling a line twice', async () => {
    await run(arranged());
    // die after the first sale: the second createSaleRecord throws once
    let n = 0;
    const orig = strapi.execute;
    (strapi as any).execute = async (qid: string, vars: any) => {
      if (qid === 'createSaleRecord' && ++n === 2) throw new Error('boom');
      return orig(qid, vars);
    };
    await expect(confirm({}, '12')).rejects.toThrow();
    (strapi as any).execute = orig;
    expect(db.orders[0].data).toMatchObject({ status: 'pendingPayment', holder: '12' });
    await expect(confirm({}, '9')).rejects.toMatchObject({ code: 'NOT_HOLDER' });
    await confirm({}, '12');
    expect(db.sales.map((s) => s.externalId)).toEqual(['arr_1:1', 'arr_1:2', 'arr_1:3']);
    expect(db.orders[0].data.status).toBe('paid');
  });

  it('any member calls off a waiting order — nothing to refund', async () => {
    await run(arranged());
    const r = await act(cancelOrderConfig, { orderRef: '57:arr_1', reason: 'לא ענה' }, '12');
    expect(r).toMatchObject({ status: 'cancelled', beforePayment: true, restocked: false });
    expect(db.orders[0].data.note).toContain('בוטל לפני תשלום: לא ענה');
    expect(await act(cancelOrderConfig, { orderRef: '57:arr_1' }, '12')).toMatchObject({ alreadyCancelled: true });
    await expect(confirm({}, '12')).rejects.toMatchObject({ code: 'ORDER_CANCELLED' });
  });
});

describe('promotions (PLAN_SHOP_PROMOTIONS §5.3)', () => {
  const pricing = (over: Record<string, any> = {}) => ({
    lines: [
      { position: 0, listPrice: 310, discount: 62, promotionId: '5' },
      { position: 1, listPrice: 40, discount: 0, promotionId: null },
      { position: 2, listPrice: 40, discount: 0, promotionId: null }
    ],
    listTotal: 740,
    catalogTotal: 678,
    paidTotal: 678,
    gap: 0,
    gapPct: 0,
    overArranged: false,
    usage: new Map([['5', { units: 2, orders: 1 }]]),
    ...over
  });
  const discounted = () =>
    order({
      lines: [
        { productId: '1842', variantId: '77', quantity: 2, unitPrice: 279, promotionId: '5' },
        { productId: '1901', quantity: 2, unitPrice: 40 },
        { productId: '1901', quantity: 1, unitPrice: 40 }
      ]
    });

  it('prices the paid lines, links them, counts the promotion once and tags the sales', async () => {
    promo.pricePaidOrderFor.mockImplementation(async () => pricing());
    const r = await run(discounted());
    expect(promo.pricePaidOrderFor.mock.calls[0][1][0]).toMatchObject({ position: 0, lineTotal: 558, promotionId: '5' });
    expect(db.lines[0]).toMatchObject({ listPrice: 310, discount: 62 });
    expect(promo.tagPromoOrderLines).toHaveBeenCalledWith([{ lineId: db.lines[0].id, promotionId: '5' }]);
    expect(promo.recordPromoUsage).toHaveBeenCalledWith('57', pricing().usage);
    expect(promo.tagPromoSales.mock.calls[0][0][0]).toMatchObject({ saleId: db.sales[0].id, listPrice: 310, promotionId: '5' });
    expect(r.lines[0].promotionId).toBe('5');
    expect(r.belowCatalog).toBeNull();
  });

  it('a resumed order does not count the promotion again', async () => {
    promo.pricePaidOrderFor.mockImplementation(async () => pricing());
    db.failOnce.add('createSaleRecord');
    await expect(run(discounted())).rejects.toThrow();
    await run(discounted());
    expect(promo.recordPromoUsage).not.toHaveBeenCalled();
  });

  it('paid below the catalog: recorded as paid, noted, and the rikma hears it', async () => {
    promo.pricePaidOrderFor.mockImplementation(async () =>
      pricing({ catalogTotal: 740, paidTotal: 600, gap: 140, gapPct: 18.92, overArranged: true, usage: new Map() })
    );
    const r = await run(order());
    expect(r.status).toBe('paid');
    expect(r.belowCatalog).toEqual({ catalogTotal: 740, by: 140, pct: 18.92 });
    expect(db.orders[0].data.note).toContain('order.note.belowCatalog');
    expect(notices[0].intent).toBe('review');
    expect(notices[0].templates.body.he).toContain('פחות ממחיר הקטלוג והמבצעים');
  });

  it('an arranged order counts its promotions only when the money arrives', async () => {
    promo.pricePaidOrderFor.mockImplementation(async () => pricing());
    await run(order({ externalId: 'arr_p', payment: 'arranged', buyer: { name: 'דנה', phone: '050-1234567' }, delivery: { preference: 'pickup' } }));
    expect(promo.recordPromoUsage).not.toHaveBeenCalled();
    promo.fetchOrderLinePromotions.mockImplementation(async () => new Map([[0, '5']]));
    await act(confirmOrderPaymentConfig, { orderRef: '57:arr_p', method: 'cash' });
    expect(promo.recordPromoUsage).toHaveBeenCalledWith('57', new Map([['5', { units: 2, orders: 1 }]]));
  });
});

// ─── the members' notice: who bought, and a link to the order ───────────────

describe("the members' notice", () => {
  const delivery = { preference: 'delivery', address: { city: 'נתניה', street: 'הרצל', house: '1' } };

  it('names the buyer, the phone and the address, and links straight to the order', async () => {
    const r = await run(order({ buyer: { name: 'דנה', phone: '050-1234567' }, delivery }));
    expect(notices[0].templates.body.he).toContain('הקונה: דנה · 050-1234567 · הרצל 1, נתניה');
    expect(notices[0].templates.body.en).toContain('Buyer: דנה · 050-1234567 · הרצל 1, נתניה');
    expect(notices[0].metadata.url).toBe(`moach/57/sales/manage/orders/${r.orderId}`);
  });

  it('adds nothing when the storefront sent no buyer', async () => {
    await run(order());
    expect(notices[0].templates.body.he).not.toContain('הקונה:');
  });

  it('an arranged order says who to call, and links to the order too', async () => {
    const r = await run(order({ externalId: 'arr_1', payment: 'arranged', buyer: { name: 'דנה', phone: '050-1234567' }, delivery }));
    expect(notices[0].templates.body.he).toContain('הקונה: דנה · 050-1234567');
    expect(notices[0].metadata.url).toBe(`moach/57/sales/manage/orders/${r.orderId}`);
  });

  it('the payment and the cancellation link to the order as well', async () => {
    const arranged = await run(order({ externalId: 'arr_2', payment: 'arranged', buyer: { name: 'דנה', phone: '050-1234567' }, delivery: { preference: 'pickup' } }));
    notices.length = 0;
    await act(confirmOrderPaymentConfig, { orderRef: '57:arr_2', method: 'cash' });
    expect(notices[0].metadata.url).toBe(`moach/57/sales/manage/orders/${arranged.orderId}`);
    notices.length = 0;
    await act(cancelOrderConfig, { orderRef: '57:arr_2' });
    expect(notices[0].metadata.url).toBe(`moach/57/sales/manage/orders/${arranged.orderId}`);
  });
});

// ─── tracking numbers ───────────────────────────────────────────────────────

describe('tracking numbers', () => {
  it('ride with the shipment, in the same update', async () => {
    await run(order({ note: 'להשאיר ליד הדלת' }));
    const r = await act(markOrderShippedConfig, { trackingNumber: 'AB123', trackingCarrier: 'DHL' });
    expect(r).toMatchObject({ status: 'shipped', changed: true });
    expect(readTracking(db.orders[0].data.note)).toEqual({ carrier: 'DHL', number: 'AB123', url: null });
    expect(db.orders[0].data.note).toContain('להשאיר ליד הדלת');
  });

  it('a shipment without one leaves the note as it was', async () => {
    await run(order({ note: 'להשאיר ליד הדלת' }));
    await act(markOrderShippedConfig, {});
    expect(db.orders[0].data.note).toBe('להשאיר ליד הדלת');
  });

  it('can be added, changed and removed; asking twice changes nothing', async () => {
    await run(order());
    const added = await act(setOrderTrackingConfig, { number: 'AB1', carrier: 'DHL' });
    expect(added).toMatchObject({ changed: true, status: 'paid', tracking: { carrier: 'DHL', number: 'AB1' } });
    expect(await act(setOrderTrackingConfig, { number: 'AB1', carrier: 'DHL' })).toMatchObject({ changed: false });

    await act(setOrderTrackingConfig, { number: 'AB2', url: 'https://t.example/AB2' });
    expect(readTracking(db.orders[0].data.note)).toEqual({ carrier: null, number: 'AB2', url: 'https://t.example/AB2' });

    const cleared = await act(setOrderTrackingConfig, { clear: true });
    expect(cleared).toMatchObject({ changed: true, tracking: null });
    expect(readTracking(db.orders[0].data.note)).toBeNull();
    expect(await act(setOrderTrackingConfig, { clear: true })).toMatchObject({ changed: false });
  });

  it("keeps the buyer's own note, and tells the mail hook the parcel already left", async () => {
    await run(order({ note: 'להשאיר ליד הדלת' }));
    await act(markOrderShippedConfig, {});
    const r = await act(setOrderTrackingConfig, { number: 'AB9' });
    expect(r).toMatchObject({ changed: true, status: 'shipped' });
    expect(db.orders[0].data.note).toContain('להשאיר ליד הדלת');
  });

  it('needs a number unless it is being removed', async () => {
    await run(order());
    await expect(act(setOrderTrackingConfig, {})).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    await expect(act(setOrderTrackingConfig, { number: '   ' })).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it('are refused for a cancelled order, an unpaid one and an unknown one', async () => {
    await run(order());
    await act(cancelOrderConfig, {});
    await expect(act(setOrderTrackingConfig, { number: '1' })).rejects.toMatchObject({ code: 'ORDER_CANCELLED' });

    await run(order({ externalId: 'arr_3', payment: 'arranged', buyer: { name: 'דנה', phone: '050-1234567' }, delivery: { preference: 'pickup' } }));
    await expect(act(setOrderTrackingConfig, { orderRef: '57:arr_3', number: '1' })).rejects.toMatchObject({ code: 'PAYMENT_PENDING' });

    await expect(act(setOrderTrackingConfig, { orderRef: '57:nope', number: '1' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('a delivery fee recorded as a product line', () => {
  const FEE_PRODUCT = '900';
  const deliveryOrder = (over: Record<string, any> = {}) =>
    order({
      buyer: { name: 'דנה', phone: '050-1234567' },
      delivery: { preference: 'delivery', fee: 30, optionId: 'm:center:courier', address: { city: 'רמת גן', street: 'הרצל', houseNumber: '1' } },
      lines: [{ productId: '1901', quantity: 1, unitPrice: 40 }],
      ...over
    });

  beforeEach(() => {
    db.shippingLive = true;
    db.products.set(FEE_PRODUCT, { name: 'משלוח', price: 1, pricingMode: 'fixed', quant: null, kindOf: 'total', status_of_voting: 'active', hasVariants: false });
    shippingQuote.quoteForRikma.mockImplementation(async () => ({
      configured: true,
      quote: { options: [{ id: 'm:center:courier', kind: 'delivery', productId: FEE_PRODUCT, name: 'שליח', fee: 30, free: false }] }
    }));
  });

  it('sells the fee: a line and a sale for it, the same total', async () => {
    const r = await run(deliveryOrder());
    expect(r).toMatchObject({ duplicated: false, total: 70 });
    expect(db.lines.map((l) => [l.matanot, l.lineTotal, l.position])).toEqual([['1901', 40, 0], [FEE_PRODUCT, 30, 1]]);
    expect(db.sales.map((s) => [s.matanot, s.in])).toEqual([['1901', 40], [FEE_PRODUCT, 30]]);
    expect(db.orders[0].shipping).toMatchObject({ asLine: true, productId: FEE_PRODUCT, fee: 30 });
    expect(promo.pricePaidOrderFor.mock.calls[0][1].map((l: any) => l.productId)).toEqual(['1901']);
  });

  it('a retry of the finished order is a duplicate, not a conflict', async () => {
    await run(deliveryOrder());
    const again = await run(deliveryOrder());
    expect(again.duplicated).toBe(true);
    expect(again.lines).toHaveLength(2);
    expect(db.sales).toHaveLength(2);
  });

  it('a retry finishes the fee line a dead write left out', async () => {
    await run(deliveryOrder());
    db.lines.pop();
    db.sales.pop();
    // The settings moved since: the first attempt's decision stands.
    shippingQuote.quoteForRikma.mockImplementation(async () => ({ configured: false, quote: null }));
    const again = await run(deliveryOrder());
    expect(again.duplicated).toBe(false);
    expect(db.lines.map((l) => l.matanot)).toEqual(['1901', FEE_PRODUCT]);
    expect(db.sales.map((s) => s.in)).toEqual([40, 30]);
  });

  it.each([
    ['archived', { archived: true, lifecycle: 'archived' }],
    ['without a fixed price', { pricingMode: 'quote' }],
    ['with variants', { hasVariants: true }]
  ])('a linked product %s never refuses a paid order: the fee stays separate', async (_name, over) => {
    Object.assign(db.products.get(FEE_PRODUCT)!, over);
    const r = await run(deliveryOrder());
    expect(r.total).toBe(70);
    expect(db.lines.map((l) => l.matanot)).toEqual(['1901']);
    expect(db.sales).toHaveLength(1);
    expect(db.orders[0].shipping).toMatchObject({ asLine: false, fee: 30 });
    expect(db.orders[0].data.note).toContain('order.note.shippingFeeSeparate');
    expect(decodeURIComponent(db.orders[0].data.note)).toContain('900');
  });

  it('the shipping product also in the cart is sold as an item, not refused', async () => {
    const r = await run(deliveryOrder({ lines: [{ productId: FEE_PRODUCT, quantity: 1, unitPrice: 1 }] }));
    expect(r.total).toBe(31);
    expect(db.orders[0].shipping.asLine).toBe(false);
  });

  it('a shipping record that could not be written drops the line, and a retry still answers', async () => {
    db.failOnce.add('rikmaApiOrderSetShipping');
    const r = await run(deliveryOrder());
    expect(r.total).toBe(70);
    expect(db.lines.map((l) => l.matanot)).toEqual(['1901']);
    expect((await run(deliveryOrder())).duplicated).toBe(true);
  });

  it('with no product linked the fee stays beside the lines', async () => {
    shippingQuote.quoteForRikma.mockImplementation(async () => ({
      configured: true,
      quote: { options: [{ id: 'm:center:courier', kind: 'delivery', productId: null, name: 'שליח', fee: 30, free: false }] }
    }));
    expect((await run(deliveryOrder())).total).toBe(70);
    expect(db.lines).toHaveLength(1);
    expect(db.orders[0].shipping.asLine).toBe(false);
  });

  it('an arranged order sells the fee when its money arrives', async () => {
    const o = deliveryOrder({ externalId: 'arr_f', payment: 'arranged' });
    await run(o);
    expect(db.sales).toHaveLength(0);
    expect((await run(o)).duplicated).toBe(true);
    await act(confirmOrderPaymentConfig, { orderRef: '57:arr_f', method: 'cash' });
    expect(db.sales.map((s) => [s.matanot, s.in])).toEqual([['1901', 40], [FEE_PRODUCT, 30]]);
  });
});

describe('external subscriptions (PLAN_EXTERNAL_SUBSCRIPTIONS S3–S5)', () => {
  const digital = (over: Record<string, any> = {}) =>
    order({
      externalId: 'sub_1',
      delivery: { preference: 'digital' },
      lines: [{ productId: '1901', quantity: 1, unitPrice: 40 }],
      ...over
    });

  it('S5: a digital order the storefront handed over is born fulfilled — sale and notice as usual', async () => {
    const r = await run(digital({ delivered: true }));
    expect(r.status).toBe('fulfilled');
    expect(db.orders[0].data).toMatchObject({ status: 'fulfilled', holder: '9' });
    expect(db.orders[0].data.fulfilledAt).toBe(db.orders[0].data.paidAt);
    expect(db.sales.map((s) => [s.in, s.holderStatus])).toEqual([[40, 'self']]);
    expect(notices).toHaveLength(1);
    expect((await run(digital({ delivered: true }))).duplicated).toBe(true);
  });

  it('S4: a grant records the order and its lines — no sale, no stock, no notice', async () => {
    const r = await run(digital({ grant: true, lines: [{ productId: '1901', quantity: 1, unitPrice: 0 }] }));
    expect(r).toMatchObject({ status: 'paid', grant: true, total: 0, belowCatalog: null });
    expect(db.orders[0].data).toMatchObject({ status: 'paid', holder: '9', total: 0 });
    expect(db.lines).toHaveLength(1);
    expect(db.sales).toHaveLength(0);
    expect(db.products.get('1901')!.quant).toBe(5);
    expect(notices).toHaveLength(0);
    expect(promo.pricePaidOrderFor).not.toHaveBeenCalled();
    const again = await run(digital({ grant: true, lines: [{ productId: '1901', quantity: 1, unitPrice: 0 }] }));
    expect(again.duplicated).toBe(true);
    expect(db.orders).toHaveLength(1);
  });

  it('S3: another member as holder — each sale is a claim on their money, open until they confirm', async () => {
    const r = await run(digital({ holderUserId: '12' }));
    expect(r.holderStatus).toBe('open');
    expect(db.orders[0].data.holder).toBe('12');
    expect(db.sales.map((s) => [s.holder, s.holderStatus])).toEqual([['12', 'open']]);
    expect(db.sales[0].decision).toBeTruthy();
    expect(db.calls).toContain('32createTimeGrama');
    expect(notices.some((n) => n.templates.body.he.includes('נספר כשהוא מאשר'))).toBe(true);
  });

  it('S3: the key owner named as holder is the ordinary self-report', async () => {
    const r = await run(digital({ holderUserId: '9' }));
    expect(r.holderStatus).toBe('self');
    expect(db.sales[0].holderStatus).toBe('self');
    expect(db.calls).not.toContain('saleClaimProjectInfo');
  });

  it('S3: a holder outside the rikma is refused before anything is written', async () => {
    await expect(run(digital({ holderUserId: '404' }))).rejects.toMatchObject({ code: 'HOLDER_NOT_MEMBER' });
    expect(db.orders).toHaveLength(0);
    expect(db.sales).toHaveLength(0);
  });

  it('S3: the same charge reported with another holder is not a retry', async () => {
    await run(digital({ holderUserId: '12' }));
    await expect(run(digital())).rejects.toMatchObject({ code: 'EXTERNAL_ID_CONFLICT' });
    expect(db.orders).toHaveLength(1);
  });
});
