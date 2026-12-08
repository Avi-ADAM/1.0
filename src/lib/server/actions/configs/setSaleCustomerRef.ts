import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { ActionError } from '../errors.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { customerRefOf } from '$lib/server/ordersApi.js';
import { CUSTOMER_REF_RULE } from '$lib/server/salesApi.js';
// `apiPublic/catalog` is loaded inside the handler, never at the top: it imports
// `strapiClient` from the `actions/index` barrel, and this file is pulled in by
// `ActionService` → `configs/index`. A static import closed the loop
// ActionService → configs → here → catalog → actions/index, which then ran
// `new ActionService(…)` before ActionService.ts had finished evaluating
// ("ActionService is not a constructor" on every SSR load in dev).

/**
 * Say whose payment a sale was, after the fact (PLAN_EXTERNAL_SUBSCRIPTIONS S6).
 *
 * `customerRef` is the storefront's own opaque id for its customer — the same
 * handle an order carries since S1. Sales reported by hand, or through
 * `POST /sales` before S6, carry none, so a subscription service cannot tell
 * whose month they paid for. Tagging fixes that without touching the money:
 * the amount, the holder, the claim and the split are never read or written
 * here, so it needs nobody's consent — it is bookkeeping, like a note.
 *
 * A sale that is a line of an order is refused (`SALE_IN_ORDER`): the order
 * carries the customerRef, and a second tag would count the payment twice.
 *
 * Any member of the sale's rikma may tag, re-tag (a correction) or clear it
 * (`customerRef: null`). Through the API the key's owner is that member.
 * Idempotent: the same tag again changes nothing.
 */
export const setSaleCustomerRefHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const projectId = String(params.projectId);
  const saleId = String(params.saleId);

  const clear = params.customerRef == null || params.customerRef === '';
  const customerRef = clear ? null : customerRefOf(params.customerRef);
  if (!clear && !customerRef) throw new ActionError('VALIDATION_FAILED', CUSTOMER_REF_RULE);

  // Without the column the write would be refused by Strapi with a schema
  // error, or — worse — dropped; say plainly that it is not ready yet.
  const { saleCustomerRefSchemaLive, strapiRun } = await import('$lib/server/apiPublic/catalog.js');
  if (!(await saleCustomerRefSchemaLive(strapiRun(context.fetch)))) {
    throw new ActionError('CUSTOMER_REF_NOT_READY', 'This deployment cannot store customerRef on a sale yet');
  }

  const res = await strapi.execute('saleCustomerRefById', { id: saleId }, context.jwt, context.fetch);
  const node = res?.data?.sale?.data;
  // A sale of another rikma is "not found", never "forbidden": the caller
  // learns nothing about sales outside the rikma it is a member of.
  if (!node?.id || String(node.attributes?.project?.data?.id ?? '') !== projectId) {
    throw new ActionError('NOT_FOUND', `No sale ${saleId} in this rikma`);
  }

  const before = typeof node.attributes?.customerRef === 'string' ? node.attributes.customerRef : null;

  // A line of an order belongs to whoever the order says: its customerRef is
  // on the order and GET /orders already counts it. Tagging the sale too would
  // let one payment be counted twice. Clearing a stray tag stays allowed.
  const orderRef = node.attributes?.order?.data?.attributes?.ref ?? null;
  if (customerRef && node.attributes?.order?.data?.id != null) {
    throw new ActionError(
      'SALE_IN_ORDER',
      `Sale ${saleId} is a line of order ${orderRef ?? node.attributes.order.data.id} — its customer is the order's customerRef (GET /orders/{ref}), and the order already counts this payment`,
      { orderRef }
    );
  }
  if (before === customerRef) {
    return { saleId, customerRef, previous: before, changed: false };
  }

  await strapi.execute('saleSetCustomerRef', { id: saleId, customerRef }, context.jwt, context.fetch);
  return { saleId, customerRef, previous: before, changed: true };
};

export const setSaleCustomerRefConfig: ActionConfig = {
  key: 'setSaleCustomerRef',
  description:
    "Tag a sale with the storefront's own customer id (customerRef), change the tag, or clear it (any rikma member). Bookkeeping only — the amount, holder and split are untouched. Idempotent.",
  graphqlOperation: setSaleCustomerRefHandler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    saleId: { type: 'string', required: true },
    customerRef: {
      type: 'string',
      required: false,
      description: 'Up to 64 letters, digits and . _ : @ - — the storefront id, never an email or phone. Empty/absent clears the tag.'
    }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated to tag a sale' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Only rikma members can tag a sale'
    }
  ],
  realtime: {
    scopes: (p) => scopeList([scope('project', p.projectId), scope('sale', p.saleId)])
  }
};
