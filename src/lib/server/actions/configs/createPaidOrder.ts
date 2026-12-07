import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { ActionError } from '../errors.js';
import { readStockFlags, withFlag, type StockRowFlags } from '$lib/server/shop/stockFlags.js';
import { recordOrderSales } from '$lib/server/shop/orderSales.js';
import { shippingRecordOf, storedOrderShipping } from '$lib/server/shop/orderShipping.js';
import { buyerFactsOf } from '$lib/shop/orderMail';
import { formatMoney } from '$lib/money/format.js';
import { noteLine } from '$lib/shop/orderNotes.js';
import { rikmaCurrency } from '$lib/money/resolve.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import {
  pricePaidOrderFor,
  recordPromoUsage,
  tagPromoOrderLines,
  tagPromoSales
} from '$lib/server/promotions/pricing';
import type { PaidOrderPricing } from '$lib/shop/promoPricing';
import {
  ORDER_SOURCE,
  canResume,
  expiresAtOf,
  orderIsComplete,
  orderListFilter,
  orderNoteOf,
  orderNumberOf,
  orderRefOf,
  planOrder,
  sameOrder,
  storedLinesOf,
  toOrderView,
  type OrderPayload
} from '$lib/server/ordersApi.js';

/**
 * A paid order, reported by a storefront's server after its payment provider
 * confirmed the charge (PLAN_SHOP_CUSTOMER_EXPERIENCE §3.3, §5.4 — S3).
 *
 * One `order` (status `paid`) with an `order-line` per line, and a `Sale` per
 * line through `createSale` — the same choke point every sale goes through, so
 * the variant stock, the currency conversion and the realtime fan-out are the
 * ones every other sale gets. The reporter is the key's owner and the money is
 * with them (the till is theirs), so every sale is a sovereign self-report:
 * `holderStatus: 'self'`, counted at once, nobody else's consent asked.
 *
 * Idempotent by `ref` (`<rikma>:<externalId>`), and **resumable**: Strapi has no
 * transaction over GraphQL, so if a write dies half way, the provider's retry
 * lands here again, finds the order, and writes only the lines and sales that
 * are missing. Every decision is taken before the first write (`planOrder`),
 * so a refusal never leaves half an order behind.
 *
 * Never refused for stock — the buyer has paid. Short stock is `oversold` on
 * the order and in the members' notification.
 *
 * `payment: 'arranged'` (PLAN_SHOP_OPERATIONS §5) is the same order with
 * nothing charged yet: the row and its lines are written in `pendingPayment`
 * with an `expiresAt`, and no holder, no sale, no stock move and no value
 * follow until the member who gets the money runs `confirmOrderPayment`.
 *
 * The caller is the key's owner, but a buyer placed the order, so the owner is
 * told like every other member (`notifyActorOffSite`) — in a rikma of one, they
 * would otherwise be the only recipient and hear nothing outside the site.
 */
const handler: ActionExecutionHandler = async (params, context, deps) => {
  const { strapi, notifier } = deps;
  const projectId = String(params.projectId);
  const payload = params.order as OrderPayload;
  const ref = orderRefOf(projectId, payload.externalId);
  const run = (qid: string, vars: Record<string, unknown>) =>
    strapi.execute(qid, vars, context.jwt, context.fetch);

  // 1. Has this charge been reported before? A finished order answers at once.
  const existingRes = await run('rikmaApiOrderByRef', { pid: projectId, ref });
  const existing = existingRes?.data?.orders?.data?.[0] ?? null;
  const conflict = () =>
    new ActionError(
      'EXTERNAL_ID_CONFLICT',
      `externalId "${payload.externalId}" was already reported with different lines, total or currency`
    );
  const storedCurrency: string | null = existing?.attributes?.currencyCode ?? null;
  const arranged = payload.payment === 'arranged';
  // Given, not sold (S4): the order and its lines, no sale. Handed over by the
  // storefront (S5): born `fulfilled`.
  const grant = payload.grant === true;
  const delivered = payload.delivered === true;
  // Whose till took the money (S3) — the key's owner unless the call names
  // another member, whose consent every sale then waits for.
  const reporterId = String(context.userId);
  const holderId = payload.holderUserId ? String(payload.holderUserId) : reporterId;
  const claimed = !arranged && holderId !== reporterId;
  // A charge reported under the id of an order still waiting for an arranged
  // payment is not a retry of it — the money for that one is recorded by the
  // member who got it, never by reusing its id.
  if (existing && !arranged && existing.attributes?.status === 'pendingPayment') {
    throw new ActionError(
      'EXTERNAL_ID_CONFLICT',
      `externalId "${payload.externalId}" is an order waiting for an arranged payment — report a charge under its own id`
    );
  }
  // An arranged order is whole once its lines are stored (it has no sales
  // yet); a paid one once every line has its sale.
  // A fee recorded as a line is one more stored line than the storefront sent.
  // Its own read: `rikmaApiOrderByRef` stays valid before `Order.shipping` deploys.
  const storedShipping = existing ? await storedOrderShipping(run, projectId, String(existing.id)) : null;
  const expectedStoredLines = payload.lines.length + (storedShipping?.asLine ? 1 : 0);
  const complete = existing
    ? arranged || grant
      ? storedLinesOf(existing).length >= expectedStoredLines
      : orderIsComplete(existing, expectedStoredLines)
    : false;
  // The same charge filed for another customer is not a retry — it is a
  // mistake that would hand one user's payment to another (S1). Read only
  // when the call names one: `rikmaApiOrderByRef` works without the column.
  if (existing && payload.customerRef) {
    const refRes = await run('rikmaApiOrdersList', {
      f: orderListFilter(projectId, { ref, customerRef: null, updatedSince: null, cursor: null }),
      limit: 1
    });
    const storedRef = refRes?.data?.orders?.data?.[0]?.attributes?.customerRef ?? null;
    if (storedRef !== payload.customerRef) {
      throw new ActionError(
        'EXTERNAL_ID_CONFLICT',
        `externalId "${payload.externalId}" was already reported for a different customerRef`
      );
    }
  }
  // The same charge filed as held by another member is not a retry either.
  const storedHolder = existing?.attributes?.holder?.data?.id;
  if (existing && !arranged && storedHolder != null && String(storedHolder) !== holderId) {
    throw new ActionError(
      'EXTERNAL_ID_CONFLICT',
      `externalId "${payload.externalId}" was already reported as held by another member`
    );
  }
  if (existing && complete) {
    const comparable = storedLinesOf(existing).filter((line) =>
      !(storedShipping?.asLine && Number(line.position) >= payload.lines.length)
    );
    if (!sameOrder(payload, { currency: storedCurrency, lines: comparable })) {
      throw conflict();
    }
    return { ...resultOf(toOrderView(existing)!, existing.id), duplicated: true };
  }

  // A claim about another member's money names a member — never a stranger.
  if (claimed) {
    const info = await run('saleClaimProjectInfo', { pid: projectId });
    const memberIds: string[] = (info?.data?.project?.data?.attributes?.user_1s?.data ?? []).map((m: any) => String(m.id));
    if (!memberIds.includes(holderId)) {
      throw new ActionError('HOLDER_NOT_MEMBER', `holderUserId ${holderId} is not a member of this rikma`);
    }
  }

  // How it travels, priced again from the rikma's shipping settings
  // (PLAN_SHOP_SHIPPING §5) — a fee that moved is a note, never a refusal. A
  // product linked there turns a positive fee into a normal order line. A resume
  // keeps what the first attempt decided, whatever the settings say by now.
  const shipping = existing
    ? null
    : await shippingRecordOf(run, projectId, payload.delivery, payload.lines, context.fetch);
  const shippingLine = existing
    ? storedShipping?.asLine && storedShipping.productId && storedShipping.fee != null
      ? { productId: storedShipping.productId, unitPrice: storedShipping.fee, settled: true }
      : null
    : (shipping?.line ?? null);

  // 2. Read what the order names — from the server, fenced to this rikma.
  const productIds = [...new Set([...payload.lines.map((l) => l.productId), ...(shippingLine ? [shippingLine.productId] : [])])];
  const variantIds = [
    ...new Set(payload.lines.map((l) => l.variantId).filter((v): v is string => !!v))
  ];
  const [projectRes, productsRes, variantsRes, flags] = await Promise.all([
    run('ordersApiProject', { pid: projectId }),
    run('ordersApiProducts', { pid: projectId, ids: productIds }),
    variantIds.length
      ? run('ordersApiVariants', { pid: projectId, ids: variantIds })
      : Promise.resolve(null),
    // The `unlimited` flag beside each row, once deployed — so a variant
    // oversold to -1 is not read as unlimited by the next order (§2.5).
    readStockFlags(run, { productIds, variantIds })
  ]);
  const flagged = (n: any, f: StockRowFlags | undefined) => ({ ...n, attributes: withFlag(n.attributes, f) });
  const products = new Map<string, any>(
    (productsRes?.data?.matanots?.data ?? []).map((n: any) => [String(n.id), flagged(n, flags.products.get(String(n.id)))])
  );
  const variants = new Map<string, any>(
    (variantsRes?.data?.productVariants?.data ?? []).map((n: any) => [String(n.id), flagged(n, flags.variants.get(String(n.id)))])
  );

  // 3. Decide everything before writing anything.
  const plan = planOrder({ payload, products, variants, shippingLine });
  if (plan.ok === false) {
    throw new ActionError(plan.code, plan.message, { line: plan.line, status: plan.status });
  }

  // A half-written order is resumed only if it is *this* order: every line
  // already stored matches this request's line at its position, and the total
  // recorded first matches this plan (which is what catches an added line).
  if (existing) {
    const storedTotal = existing.attributes?.total;
    const resumable = canResume(
      payload,
      {
        currency: storedCurrency,
        total: storedTotal == null ? null : Number(storedTotal),
        lines: storedLinesOf(existing)
      },
      plan.total,
      plan.lines
    );
    if (!resumable) throw conflict();
  }

  const projectAttrs = projectRes?.data?.project?.data?.attributes ?? {};
  const ownCurrency = rikmaCurrency(projectAttrs);
  const currency = payload.currency ?? ownCurrency;
  // Only a foreign currency is an "entry" to convert (PLAN_MULTI_CURRENCY);
  // naming the rikma's own would make every line re-read it for nothing.
  const entryCurrency = currency !== ownCurrency ? currency : undefined;
  const projectName: string = projectAttrs.projectName ?? '';
  const now = new Date().toISOString();

  // 3b. Promotions (PLAN_SHOP_PROMOTIONS §5.3): what was paid against what
  //     the engine says. Never a refusal — a gap is a fact on the order.
  // A grant is 0 on purpose — never "sold below the catalog".
  const promo = grant ? null : await pricePaidOrderFor(
    projectId,
    plan.lines.filter((l) => !l.shippingProduct).map((l, i) => ({
      position: l.position,
      productId: l.productId,
      variantId: l.variantId,
      quantity: l.quantity,
      lineTotal: l.lineTotal,
      promotionId: payload.lines[i]?.promotionId ?? null
    }))
  );
  const promoLine = new Map((promo?.lines ?? []).map((l) => [l.position, l]));
  if (promo?.gap) plan.notes.push(belowCatalogNote(promo, currency));

  // 4. The order row (unless a previous attempt already wrote it).
  let orderId: string;
  // On a resume the stock already moved for the lines that got their sales, so
  // a fresh plan would call them oversold; the first attempt's verdict stands.
  let oversold = arranged ? false : plan.oversold;
  // Nothing moves the stock until the money arrives, so an arranged order is
  // never oversold *now* — that is measured when it is confirmed.
  const expiresAt = arranged ? expiresAtOf(Date.now(), payload.expiresInHours) : null;
  if (existing) {
    orderId = String(existing.id);
    oversold = existing.attributes?.oversold === true;
  } else {
    const delivery = payload.delivery;
    const created = await run('rikmaApiOrderCreate', {
      data: {
        ref,
        externalId: payload.externalId,
        displayNumber: payload.displayNumber,
        // Only when sent: a data object naming the field fails on a Strapi
        // without it, and the POST gate already refused a customerRef there.
        ...(payload.customerRef ? { customerRef: payload.customerRef } : {}),
        project: projectId,
        status: arranged ? 'pendingPayment' : delivered ? 'fulfilled' : 'paid',
        source: ORDER_SOURCE,
        // Whose till took the money — for an arranged order, nobody's yet.
        holder: arranged ? null : holderId,
        buyerName: payload.buyer.name,
        buyerEmail: payload.buyer.email,
        buyerPhone: payload.buyer.phone,
        note: orderNoteOf(payload.note, shipping?.note ? [...plan.notes, shipping.note] : plan.notes),
        deliveryPreference: delivery.preference,
        deliveryAddress: delivery.address,
        currencyCode: currency,
        total: plan.total,
        locale: payload.locale,
        paymentRef: payload.paymentRef,
        paymentMethod: payload.paymentMethod,
        paidAt: arranged ? null : now,
        ...(delivered ? { fulfilledAt: now } : {}),
        ...(arranged ? { expiresAt } : {}),
        oversold
      }
    });
    const id = created?.data?.createOrder?.data?.id;
    if (!id) throw new Error('Failed to create the order');
    orderId = String(id);
    if (shipping) {
      // Its own write, after the row: the order never fails for its shipping record.
      await run('rikmaApiOrderSetShipping', {
        id: orderId,
        shipping: { ...shipping.record, asLine: plan.shippingAsLine }
      }).catch((e: unknown) => {
        console.warn(`[shipping] order ${orderId} shipping record not written:`, (e as Error)?.message ?? e);
        // Without the record a retry could not tell the fee's line from an added
        // one, so the fee stays in the total, as it does with no product linked.
        plan.lines = plan.lines.filter((l) => !l.shippingProduct);
      });
    }
  }
  // What people say out loud — the storefront's number, else ours. A resume
  // keeps the number the first attempt stored.
  const displayNumber: string | null = existing
    ? (existing.attributes?.displayNumber ?? null)
    : payload.displayNumber;
  const number = orderNumberOf(displayNumber, orderId);
  // Who bought and where it goes — for the members' notice, beside a link
  // straight to this order. Names a stranger typed: data, in a sentence of ours.
  const buyerFacts = buyerFactsOf(payload.buyer, payload.delivery.address);
  const factsHe = buyerFacts ? ` הקונה: ${buyerFacts}.` : '';
  const factsEn = buyerFacts ? ` Buyer: ${buyerFacts}.` : '';
  const orderUrl = `moach/${projectId}/sales/manage/orders/${orderId}`;

  // 5. The lines that are not there yet.
  const storedPositions = new Set(
    existing ? storedLinesOf(existing).map((l: any) => Number(l.position)) : []
  );
  const lineTags: Array<{ lineId: string | null; promotionId: string | null }> = [];
  for (const line of plan.lines) {
    if (storedPositions.has(line.position)) continue;
    const pl = promoLine.get(line.position);
    const createdLine = await run('rikmaApiOrderLineCreate', {
      data: {
        // What the buyer would have paid, and what came off it (§4.4).
        ...(pl ? { listPrice: pl.listPrice, discount: pl.discount } : {}),
        order: orderId,
        matanot: line.productId,
        variant: line.variantId,
        nameSnapshot: line.nameSnapshot,
        optionLabelSnapshot: line.optionLabelSnapshot,
        skuSnapshot: line.skuSnapshot,
        imageUrlSnapshot: line.imageUrlSnapshot,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        currencyCode: currency,
        lineTotal: line.lineTotal,
        note: line.note,
        position: line.position
      }
    });
    const lineId = createdLine?.data?.createOrderLine?.data?.id;
    if (pl?.promotionId) lineTags.push({ lineId: lineId != null ? String(lineId) : null, promotionId: pl.promotionId });
  }
  await tagPromoOrderLines(lineTags);

  // An arranged order stops here: no sale, no stock, no value until the member
  // who gets the money says so (`confirmOrderPayment`, PLAN_SHOP_OPERATIONS §5).
  if (arranged) {
    if (notifier && !existing) {
      try {
        await notifier.notify(
          {
            recipients: { type: 'projectMembers', config: { projectIdParam: 'projectId', notifyActorOffSite: true } },
            templates: {
              title: { he: '📞 הזמנה מהאתר — לתאם תשלום', en: '📞 Order from your site — arrange the payment' },
              body: {
                he: `הזמנה ${number} ב-${formatMoney(plan.total, currency, 'he')} מ${payload.buyer.name ?? 'קונה'} באתר של "${projectName}". הקונה ביקש לשלם בתיאום — מי שמתקשר וגובה, מאשר במסך ההזמנות כשהכסף אצלו.${factsHe}`,
                en: `Order ${number} for ${formatMoney(plan.total, currency, 'en')} from ${payload.buyer.name ?? 'a buyer'} on "${projectName}"'s site. The buyer asked to arrange the payment — whoever calls and collects confirms it in the orders screen once the money is with them.${factsEn}`
              }
            },
            intent: 'review',
            metadata: { type: 'arrangedOrder', url: orderUrl, projectName, priority: 'high' }
          },
          { projectId },
          null,
          context
        );
      } catch (err) {
        console.warn('[createPaidOrder] notification failed:', err);
      }
    }
    return {
      duplicated: false,
      orderId,
      displayNumber,
      orderRef: ref,
      status: 'pendingPayment',
      expiresAt: existing ? (existing.attributes?.expiresAt ?? null) : expiresAt,
      oversold: false,
      total: plan.total,
      currency,
      belowCatalog: belowCatalogOf(promo),
      lines: plan.lines.map((l) => ({
        productId: l.productId,
        variantId: l.variantId,
        quantity: l.quantity,
        name: l.nameSnapshot,
        optionLabel: l.optionLabelSnapshot,
        unitPrice: l.unitPrice,
        promotionId: promoLine.get(l.position)?.promotionId ?? null,
        saleId: null
      })),
      stockChanges: []
    };
  }

  // A grant stops here too: the history is the order; no sale, no stock, and
  // nobody is told about money that did not move.
  if (grant) {
    const status = existing ? (existing.attributes?.status ?? 'paid') : delivered ? 'fulfilled' : 'paid';
    return {
      duplicated: false,
      orderId,
      displayNumber,
      orderRef: ref,
      status,
      grant: true,
      holderStatus: null,
      oversold: false,
      total: plan.total,
      currency,
      belowCatalog: null,
      lines: plan.lines.map((l) => ({
        productId: l.productId,
        variantId: l.variantId,
        quantity: l.quantity,
        name: l.nameSnapshot,
        optionLabel: l.optionLabelSnapshot,
        unitPrice: l.unitPrice,
        promotionId: null,
        saleId: null
      })),
      stockChanges: []
    };
  }

  // 6. A sale per line, through `createSale` — `recordOrderSales`, shared
  //    with `confirmOrderPayment`.
  const { saleIdByPosition, stockChanges } = await recordOrderSales(
    {
      projectId,
      orderId,
      externalId: payload.externalId,
      number,
      holderId,
      lines: plan.lines.map((l) => ({
        position: l.position,
        productId: l.productId,
        variantId: l.variantId,
        quantity: l.quantity,
        amount: l.lineTotal,
        kindOf: l.kindOf
      })),
      products,
      linkedSales: existing?.attributes?.sales?.data ?? [],
      // On a resume, a sale may exist whose link to the order never landed.
      adoptOrphans: !!existing,
      entryCurrency,
      saleDate: now
    },
    context,
    deps
  );

  // 6b. What the order used of each promotion — once, on the first report
  //     (a resume never counts twice); and each sale says what it was sold under.
  if (promo) {
    if (!existing) await recordPromoUsage(projectId, promo.usage);
    await tagPromoSales(
      plan.lines.map((l) => ({
        saleId: saleIdByPosition.get(l.position),
        listPrice: promoLine.get(l.position)?.listPrice ?? null,
        promotionId: promoLine.get(l.position)?.promotionId ?? null
      }))
    );
  }

  // 7. Tell the rikma — a new order to ship, and loudly if it was oversold.
  //    Wording: UX_COPY_SHOP_SALES §10.1 — "from your site" (in Hebrew a bare
  //    הזמנה is also an invitation), the order's number, items not lines.
  if (notifier && !existing) {
    try {
      const amount = formatMoney(plan.total, currency, 'he');
      const amountEn = formatMoney(plan.total, currency, 'en');
      // Units when they are whole; a line sold by the kilo makes "3.5 items"
      // nonsense, so then the count is of lines.
      const orderedLines = plan.lines.filter((l) => !l.shippingProduct);
      const whole = orderedLines.every((l) => Number.isInteger(l.quantity));
      const items = whole ? orderedLines.reduce((s, l) => s + l.quantity, 0) : orderedLines.length;
      const short = plan.lines.reduce((s, l) => s + l.shortBy, 0);
      const itemsHe = items === 1 ? 'פריט אחד' : `${items} פריטים`;
      const itemsEn = items === 1 ? '1 item' : `${items} items`;
      const shortHe = short === 1 ? 'חסרה יחידה אחת' : `חסרות ${short} יחידות`;
      const shortEn = short === 1 ? '1 unit is missing' : `${short} units are missing`;
      // Sold under the catalog with no promotion that covers it (§5.3, D7).
      const gapHe = promo?.gap
        ? ` נגבו ${formatMoney(promo.gap, currency, 'he')} פחות ממחיר הקטלוג והמבצעים${promo.overArranged ? ' — יותר ממה שהרקמה מאפשרת לסכם לבד, כדאי לברר עם מי שמפעיל את האתר' : ''}.`
        : '';
      const gapEn = promo?.gap
        ? ` ${formatMoney(promo.gap, currency, 'en')} less than the catalog and promotion prices was charged${promo.overArranged ? " — more than the rikma lets a member arrange alone; worth asking whoever runs the site" : ''}.`
        : '';
      await notifier.notify(
        {
          recipients: { type: 'projectMembers', config: { projectIdParam: 'projectId', notifyActorOffSite: true } },
          templates: {
            title: oversold
              ? { he: '🛒 הזמנה מהאתר — חסר במלאי', en: '🛒 Order from your site — short on stock' }
              : { he: '🛒 הזמנה חדשה מהאתר', en: '🛒 New order from your site' },
            body: {
              he: `הזמנה ${number} ב-${amount}, ${itemsHe}, שולמה באתר של "${projectName}".${factsHe}${claimed ? ' הכסף רשום אצל חבר אחר ברקמה, ונספר כשהוא מאשר.' : ''}${oversold ? ` ${shortHe}. אפשר להכין אותן או לתאם עם הקונה מועד אחר.` : ''}${gapHe}`,
              en: `Order ${number} for ${amountEn}, ${itemsEn}, was paid on "${projectName}"'s site.${factsEn}${claimed ? ' The money is recorded with another member of the rikma, and counts once they confirm it.' : ''}${oversold ? ` ${shortEn}. You can make them or agree a later date with the buyer.` : ''}${gapEn}`
            }
          },
          intent: oversold || promo?.overArranged ? 'review' : 'outcome',
          metadata: {
            type: 'paidOrder',
            url: orderUrl,
            projectName,
            priority: oversold || promo?.overArranged ? 'high' : 'normal'
          }
        },
        { projectId },
        null,
        context
      );
    } catch (err) {
      console.warn('[createPaidOrder] notification failed:', err);
    }
  }

  return {
    duplicated: false,
    orderId,
    displayNumber,
    orderRef: ref,
    status: existing ? (existing.attributes?.status ?? 'paid') : delivered ? 'fulfilled' : 'paid',
    // `open` while the named holder has not confirmed (S3) — not counted yet.
    holderStatus: claimed ? 'open' : 'self',
    oversold,
    total: plan.total,
    currency,
    belowCatalog: belowCatalogOf(promo),
    lines: plan.lines.map((l) => ({
      productId: l.productId,
      variantId: l.variantId,
      quantity: l.quantity,
      name: l.nameSnapshot,
      optionLabel: l.optionLabelSnapshot,
      unitPrice: l.unitPrice,
      promotionId: promoLine.get(l.position)?.promotionId ?? null,
      saleId: saleIdByPosition.get(l.position) ?? null
    })),
    stockChanges
  };
};

/** The order's gap below the engine's price, for the storefront's response — null when none. */
function belowCatalogOf(promo: PaidOrderPricing | null) {
  return promo?.gap ? { catalogTotal: promo.catalogTotal, by: promo.gap, pct: promo.gapPct } : null;
}

function belowCatalogNote(promo: PaidOrderPricing, currency: string): string {
  // A marker, not a sentence: the order note is read later, by members who may
  // speak any of the five languages (PLAN_EN_READINESS stage 4.2).
  return noteLine(promo.overArranged ? 'belowCatalogOverArranged' : 'belowCatalog', {
    paid: promo.paidTotal,
    catalog: promo.catalogTotal,
    gap: promo.gap,
    pct: promo.gapPct,
    currency
  });
}

/** A stored order, in the action's result shape. */
function resultOf(view: ReturnType<typeof toOrderView> & {}, id: string | number) {
  return {
    orderId: String(id),
    displayNumber: view.displayNumber,
    orderRef: view.orderRef,
    status: view.status,
    expiresAt: view.expiresAt,
    oversold: view.oversold,
    total: view.total,
    currency: view.currency,
    lines: view.lines
  };
}

export const createPaidOrderConfig: ActionConfig = {
  key: 'createPaidOrder',
  description:
    "Record an order a storefront already charged: an order + lines, and a self-held sale per line through createSale (variant stock, currency). Idempotent and resumable by <rikma>:<externalId>; never refused for stock (oversold is recorded). With payment:'arranged' only the order and its lines are written, in pendingPayment with an expiresAt — no sale and no stock until confirmOrderPayment.",
  graphqlOperation: handler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    order: {
      type: 'object',
      required: true,
      description: 'A validated OrderPayload (validateOrderPayload in $lib/server/ordersApi).'
    }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated to record an order' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Only rikma members can record orders'
    }
  ],
  realtime: {
    scopes: (p, r) =>
      scopeList([
        scope('project', p.projectId),
        ...((r?.lines ?? r?.data?.lines ?? []) as any[]).flatMap((l) => [
          scope('product', l.productId),
          scope('sale', l.saleId)
        ])
      ])
  }
};
