/**
 * What a product card's price tag says.
 *
 * A product priced "by quote" has no number. Strapi still hands back
 * `price: 0` for many of them (the form's default), and the directory used to
 * print that 0 — which reads as "free". This is the one place that turns the
 * stored fields into what the tag may honestly claim.
 *
 *   fixed      → the price
 *   estimated  → "about" the estimated price (or the range, if one was given)
 *   quote      → no number at all: "by quote / to be agreed"
 *
 * A legacy row (no `pricingMode`) with a positive price is fixed; with no
 * price, or 0, it is treated as a quote — a 0 that nobody chose is not a price.
 */

export type PricingMode = 'fixed' | 'estimated' | 'quote';

export type PriceTag =
  | { kind: 'fixed'; amount: number }
  | { kind: 'estimated'; amount: number }
  | { kind: 'range'; min: number; max: number }
  | { kind: 'quote' };

export type PriceFields = {
  price?: number | null;
  pricingMode?: string | null;
  estimatedPrice?: number | null;
  priceMin?: number | null;
  priceMax?: number | null;
};

const positive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

export function priceTag(p: PriceFields): PriceTag {
  const mode = p.pricingMode;

  if (mode === 'quote') return { kind: 'quote' };

  if (mode === 'estimated') {
    if (positive(p.priceMin) && positive(p.priceMax) && p.priceMax > p.priceMin) {
      return { kind: 'range', min: p.priceMin, max: p.priceMax };
    }
    const est = positive(p.estimatedPrice) ? p.estimatedPrice : positive(p.price) ? p.price : null;
    return est !== null ? { kind: 'estimated', amount: est } : { kind: 'quote' };
  }

  // 'fixed' or legacy: only a real, positive price is a price.
  return positive(p.price) ? { kind: 'fixed', amount: p.price } : { kind: 'quote' };
}
