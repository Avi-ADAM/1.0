import { describe, it, expect, beforeEach } from 'vitest';
import {
  INTENTS,
  INTENT_ROUTES,
  INTENT_MAX,
  SUPPLIER_PREFILL_KEY,
  VISION_PREFILL_KEY,
  looksLikeUrl,
  peekPrefill,
  stashPrefill,
  takePrefill
} from './intentPrefill.js';
import { WISH_PREFILL_KEY } from '$lib/concierge/wishDraft.js';

describe('intentPrefill', () => {
  beforeEach(() => sessionStorage.clear());

  it('routes each chip to a public page that reads its own key', () => {
    expect(INTENTS).toEqual(['need', 'build', 'business']);
    expect(INTENT_ROUTES.need).toEqual({ key: WISH_PREFILL_KEY, href: '/wish/new' });
    expect(INTENT_ROUTES.build).toEqual({ key: VISION_PREFILL_KEY, href: '/vision#try' });
    expect(INTENT_ROUTES.business).toEqual({ key: SUPPLIER_PREFILL_KEY, href: '/join/supplier' });
    const keys = INTENTS.map((i) => INTENT_ROUTES[i].key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('can be looked at without being taken', () => {
    stashPrefill(SUPPLIER_PREFILL_KEY, 'example.co.il');
    expect(peekPrefill(SUPPLIER_PREFILL_KEY)).toBe('example.co.il');
    expect(takePrefill(SUPPLIER_PREFILL_KEY)).toBe('example.co.il');
    expect(peekPrefill(SUPPLIER_PREFILL_KEY)).toBe('');
  });

  it('is read once', () => {
    stashPrefill(VISION_PREFILL_KEY, '  an app for preschool teachers  ');
    expect(takePrefill(VISION_PREFILL_KEY)).toBe('an app for preschool teachers');
    expect(takePrefill(VISION_PREFILL_KEY)).toBe('');
  });

  it('clears an older sentence when the field was emptied', () => {
    stashPrefill(SUPPLIER_PREFILL_KEY, 'bakery');
    stashPrefill(SUPPLIER_PREFILL_KEY, '   ');
    expect(takePrefill(SUPPLIER_PREFILL_KEY)).toBe('');
  });

  it('caps what it stores', () => {
    stashPrefill(WISH_PREFILL_KEY, 'x'.repeat(INTENT_MAX + 50));
    expect(takePrefill(WISH_PREFILL_KEY)).toHaveLength(INTENT_MAX);
  });

  it('tells a link from a sentence', () => {
    for (const url of ['example.com', 'https://studio-or.co.il', 'www.shop.com/about', 'http://a.b/c?d=1']) {
      expect(looksLikeUrl(url), url).toBe(true);
    }
    for (const text of ['', 'a bakery in Haifa', 'example', 'see example.com please', 'קרמיקה.']) {
      expect(looksLikeUrl(text), text).toBe(false);
    }
  });
});
