import { describe, expect, it } from 'vitest';
import { priceTag } from './priceTag';

describe('priceTag', () => {
  it('shows a fixed price', () => {
    expect(priceTag({ pricingMode: 'fixed', price: 120 })).toEqual({ kind: 'fixed', amount: 120 });
  });

  it('never prints 0 for a quote product', () => {
    expect(priceTag({ pricingMode: 'quote', price: 0 })).toEqual({ kind: 'quote' });
    expect(priceTag({ pricingMode: 'quote', price: 500 })).toEqual({ kind: 'quote' });
  });

  it('treats a legacy 0 or missing price as a quote', () => {
    expect(priceTag({ price: 0 })).toEqual({ kind: 'quote' });
    expect(priceTag({ price: null })).toEqual({ kind: 'quote' });
    expect(priceTag({})).toEqual({ kind: 'quote' });
  });

  it('keeps a legacy positive price as fixed', () => {
    expect(priceTag({ price: 40 })).toEqual({ kind: 'fixed', amount: 40 });
  });

  it('a fixed mode with 0 is still not a price', () => {
    expect(priceTag({ pricingMode: 'fixed', price: 0 })).toEqual({ kind: 'quote' });
  });

  it('shows an estimate, preferring a real range', () => {
    expect(priceTag({ pricingMode: 'estimated', estimatedPrice: 900, price: 0 })).toEqual({
      kind: 'estimated',
      amount: 900
    });
    expect(priceTag({ pricingMode: 'estimated', priceMin: 500, priceMax: 800, estimatedPrice: 650 })).toEqual({
      kind: 'range',
      min: 500,
      max: 800
    });
    expect(priceTag({ pricingMode: 'estimated', priceMin: 500, priceMax: 500, estimatedPrice: 500 })).toEqual({
      kind: 'estimated',
      amount: 500
    });
    expect(priceTag({ pricingMode: 'estimated' })).toEqual({ kind: 'quote' });
  });
});
