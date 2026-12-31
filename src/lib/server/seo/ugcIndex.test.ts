import { describe, expect, it } from 'vitest';
import { isUgcRoute, markTranslated, ugcSeo } from './ugcIndex.js';

describe('ugcSeo', () => {
  it('site pages keep their hreflang table and stay indexable', () => {
    expect(ugcSeo({ routeId: '/why', askedLang: 'fr', translated: false })).toEqual({ hreflang: true, noindex: false });
  });

  it('a member-written page has no alternates; its bare address is indexed', () => {
    const r = ugcSeo({ routeId: '/(regandnon)/wish/[id]', askedLang: null, translated: false });
    expect(r).toEqual({ hreflang: false, noindex: false });
  });

  it('an untranslated ?lang= variant is noindex, a translated one is not', () => {
    const route = '/(regandnon)/availableMission/[id]';
    expect(ugcSeo({ routeId: route, askedLang: 'fr', translated: false }).noindex).toBe(true);
    expect(ugcSeo({ routeId: route, askedLang: 'fr', translated: true }).noindex).toBe(false);
    expect(ugcSeo({ routeId: route, askedLang: 'he', translated: false }).noindex).toBe(false);
  });

  it('a single-language document has no alternates and its variants are noindex', () => {
    expect(ugcSeo({ routeId: '/guid/ai', askedLang: null, translated: false })).toEqual({ hreflang: false, noindex: false });
    expect(ugcSeo({ routeId: '/guid/ai', askedLang: 'fr', translated: true })).toEqual({ hreflang: false, noindex: true });
    expect(ugcSeo({ routeId: '/what-stays-with-you', askedLang: null, translated: false }).hreflang).toBe(false);
  });

  it('knows the rikma and event pages', () => {
    expect(isUgcRoute('/(regandnon)/r/[slug]')).toBe(true);
    expect(isUgcRoute('/(regandnon)/r/[slug]/e/[event]')).toBe(true);
    expect(isUgcRoute('/(regandnon)/project')).toBe(false);
  });
});

describe('markTranslated', () => {
  it('only a real translation counts, never an identity row', () => {
    const locals: Record<string, any> = {};
    markTranslated(locals, { hits: { a: { text: 'x', engine: 'identity' } } });
    expect(locals.ugcTranslated).toBeUndefined();
    markTranslated(locals, { hits: { a: { text: 'x', engine: 'gemini' } } });
    expect(locals.ugcTranslated).toBe(true);
    markTranslated({}, null);
  });
});
