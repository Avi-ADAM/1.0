import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { buildWishLink, parseWishLink, WISH_LINK_TEXT_MAX } from './wishLink';

const roundTrip = (input: Parameters<typeof buildWishLink>[0]) => parseWishLink(new URL(buildWishLink(input)));

describe('wish link', () => {
  it('carries a Hebrew wish there and back', () => {
    const text = 'יום הולדת 60 לאמא, 40 איש.\n\nבצפון, עד 8,000 ₪ (כולל אוכל) & מוזיקה #שמח + ריקודים';
    expect(roundTrip({ title: 'יום הולדת לאמא', text, lang: 'he', via: 'mcp' })).toEqual({
      title: 'יום הולדת לאמא',
      text,
      via: 'mcp'
    });
  });

  it('keeps the words out of everything the server sees', () => {
    const url = new URL(buildWishLink({ title: 'secret title', text: 'secret text', lang: 'en' }));
    expect(url.pathname + url.search).toBe('/wish/new?lang=en&via=agent');
  });

  it('has no bare bracket or quote for a chat client to end the link at', () => {
    expect(buildWishLink({ text: "it's (really) *big*!" })).not.toMatch(/[()'*!\s]/);
  });

  it('reads a link an agent wrote by hand, with + for spaces', () => {
    expect(parseWishLink({ search: '?via=whatever', hash: '#text=a+cake%20for+ten' })).toEqual({
      title: '',
      text: 'a cake for ten',
      via: 'agent'
    });
  });

  it('is null for an ordinary visit', () => {
    expect(parseWishLink({ search: '', hash: '' })).toBeNull();
    expect(parseWishLink({ search: '?seed=gift', hash: '#how' })).toBeNull();
    expect(parseWishLink({ search: '', hash: '#text=%20%20' })).toBeNull();
  });

  it('caps the length', () => {
    expect(roundTrip({ text: 'x'.repeat(9000) })?.text).toHaveLength(WISH_LINK_TEXT_MAX);
  });

  it('never throws and never changes on a second trip', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'grapheme' }), (text) => {
        const once = roundTrip({ text });
        if (once) expect(roundTrip({ text: once.text })).toEqual(once);
      })
    );
    expect(() => buildWishLink({ text: `${'x'.repeat(WISH_LINK_TEXT_MAX - 1)}😀` })).not.toThrow();
  });
});
