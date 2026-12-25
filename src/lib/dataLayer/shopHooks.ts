/**
 * What the shop's tables do by themselves around a write: the lifecycles of
 * `matanot` and `product-variant` in the Strapi repo, on our own engine.
 *
 *  - a product's derived fields (`priceMin`, `stockTotal`, `variantAxes`…) follow
 *    its own price and stock, or its variants' when it is sold by variant;
 *  - a price that moved closes its open `price-point` and opens the next. The
 *    "was" price of a promotion is read from there, so it has to be one the item
 *    was really sold at.
 *
 * There a failure of either is logged and swallowed. Here it fails the write,
 * which is taken back whole: a catalog that lies quietly is worse.
 */
import { deriveProductFields } from '$lib/shop/derived';
import { decode } from './dialect';
import { isScalar, modelOf } from './model';
import type { Data, Hook, Writer } from './write';

const PRODUCT = 'api::matanot.matanot';
const VARIANT = 'api::product-variant.product-variant';
const OPTION = 'api::product-option.product-option';
const PRICE = 'api::price-point.price-point';
const STOCK = ['price', 'quant', 'unlimited'];

/** A row's fields as the rest of the code reads them. */
async function read(w: Writer, uid: string, id: number, keys: string[]): Promise<Data | null> {
  const row = await w.peek(uid, id, keys);
  const { attrs } = modelOf(uid);
  return row && Object.fromEntries(keys.map((k) => {
    const a = attrs[k];
    return [k, isScalar(a) ? decode(a.t, row[k]) : null];
  }));
}
async function all(w: Writer, uid: string, ids: number[], keys: string[]): Promise<Data[]> {
  const out: Data[] = [];
  for (const id of ids) {
    const row = await read(w, uid, id, keys);
    if (row) out.push(row);
  }
  return out;
}

/** One open row for a product without variants, or for a variant. */
async function recordPrice(w: Writer, product: number | null, variant: number | null, price: unknown) {
  if (!product && !variant) return;
  const value = price === null || price === undefined ? null : Number(price);
  const [open] = await w.ids(PRICE, {
    ...(variant ? { variant: { id: { eq: variant } } } : { matanot: { id: { eq: product } }, variant: { id: { null: true } } }),
    to: { null: true }, source: { eq: 'approved' }
  }, 'from:desc');
  if (open && (await read(w, PRICE, open, ['price']))?.price === value) return;
  const now = new Date();
  if (open) await w.set(PRICE, open, { to: now });
  if (value !== null) await w.add(PRICE, { matanot: product, variant, price: value, from: now, source: 'approved' });
}

const mirror = (data: Data, product: Data) => {
  const { priceMin, priceMax, stockTotal, stockUnlimited } = deriveProductFields(product, []);
  Object.assign(data, { priceMin, priceMax, stockTotal, stockUnlimited });
};

const product: Hook = {
  async before({ op, id, data }, w) {
    if (op === 'delete') return;
    if (op === 'create') {
      if (data.hasVariants !== true) mirror(data, data);
      return;
    }
    // A write that names `hasVariants` is the variants' own, and already derived.
    if ('hasVariants' in data || !STOCK.some((k) => k in data)) return;
    const now = await read(w, PRODUCT, id!, [...STOCK, 'hasVariants']);
    if (now && now.hasVariants !== true) mirror(data, { ...now, ...Object.fromEntries(STOCK.filter((k) => k in data).map((k) => [k, data[k]])) });
  },
  async after({ op, id, data }, w) {
    if (op === 'delete' || !('price' in data)) return;
    const now = await read(w, PRODUCT, id, ['price', 'hasVariants']);
    if (now?.hasVariants !== true) await recordPrice(w, id, null, now?.price);
  }
};

async function recompute(w: Writer, id: number | undefined) {
  const own = id && (await read(w, PRODUCT, id, STOCK));
  if (!id || !own) return;
  const variants = await all(w, VARIANT, await w.linked(PRODUCT, id, 'variants'), [...STOCK, 'active', 'position', 'optionValues']);
  const options = await all(w, OPTION, await w.linked(PRODUCT, id, 'options'), ['key', 'name', 'position']);
  await w.set(PRODUCT, id, { ...deriveProductFields(own, variants, options as never) });
}
const productOf = async (w: Writer, id: number) => (await w.linked(VARIANT, id, 'matanot'))[0] as number | undefined;

const variant: Hook = {
  async before({ op, id, state }, w) {
    if (op !== 'create') state.product = await productOf(w, id!);
  },
  async after({ op, id, data, state }, w) {
    const was = state.product as number | undefined;
    if (op === 'delete') return recompute(w, was);
    const now = await productOf(w, id);
    await recompute(w, now);
    if ('price' in data) await recordPrice(w, now ?? null, id, (await read(w, VARIANT, id, ['price']))?.price);
    if (was && was !== now) await recompute(w, was);
  }
};

export const shopHooks: Record<string, Hook> = { [PRODUCT]: product, [VARIANT]: variant };
