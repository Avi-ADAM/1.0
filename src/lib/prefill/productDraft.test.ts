import { describe, expect, it } from 'vitest';
import { encodeDraftParam } from './draftCodec';
import {
  decodeProductDraft,
  encodeProductDraft,
  isDraftKey,
  productDraftKey,
  sanitizeProductDraft
} from './productDraft';

const full = {
  name: 'שעה אישית עם Claude Code',
  descrip: '<p>שעה אחת על אחת, עם שיתוף מסך &amp; הקלטה</p>',
  price: 120,
  quant: -1,
  kindOf: 'total' as const,
  location: { location_mode: 'online' as const },
  coverUrl: 'https://example.com/a.jpg?w=1&h=2',
  rikmaName: 'הסטודיו'
};

describe('product draft', () => {
  it('survives the link, also when the link was decoded on the way', async () => {
    const draft = await encodeProductDraft(full);
    const url = `https://1lev1.com/me?${new URLSearchParams({ action: 'createproduct', draft })}`;
    expect(await decodeProductDraft(new URL(decodeURIComponent(url)).searchParams.get('draft'))).toEqual(full);
  });

  it('keeps "without a limit" and drops a quantity nobody could buy', () => {
    expect(sanitizeProductDraft({ name: 'x', quant: -1 })?.quant).toBe(-1);
    expect(sanitizeProductDraft({ name: 'x', quant: 7 })?.quant).toBe(7);
    for (const quant of [0, -2, 1.5, NaN, '5', null])
      expect(sanitizeProductDraft({ name: 'x', quant })).toEqual({ name: 'x' });
  });

  it('takes a picture only from an https address', () => {
    for (const coverUrl of ['http://a.com/x.jpg', 'javascript:alert(1)', 'data:image/png;base64,AA', 'https://u:p@a.com/x', 'x'])
      expect(sanitizeProductDraft({ name: 'x', coverUrl })).toEqual({ name: 'x' });
  });

  it('cleans a description a stranger wrote, and gives plain text its paragraphs', () => {
    const html = sanitizeProductDraft({
      name: 'x',
      descrip: '<p onclick="a()">שלום</p><script>alert(1)</script><a href="javascript:x">ק</a>'
    })?.descrip;
    expect(html).toBe('<p>שלום</p><a>ק</a>');
    expect(sanitizeProductDraft({ name: 'x', descrip: 'שורה\n\nעוד אחת' })?.descrip).toBe('<p>שורה</p><p>עוד אחת</p>');
  });

  it('names a place the way Strapi does', () => {
    expect(sanitizeProductDraft({ name: 'x', location: { location_mode: 'physical', lat: 31, lng: 35, radius: 2.4 } })?.location).toEqual({
      lat: 31, lng: 35, radius: 2, location_mode: 'onsite'
    });
  });

  it('drops wrong types and refuses a draft with no name', async () => {
    expect(sanitizeProductDraft({ name: ' x ', price: -5, kindOf: 'weekly', picId: '1;2', location: { lat: 31 } })).toEqual({ name: 'x' });
    expect(sanitizeProductDraft({ price: 5 })).toBeNull();
    expect(await decodeProductDraft(await encodeDraftParam({ price: 5 }))).toBeNull();
    expect(await decodeProductDraft('d1.broken')).toBeNull();
  });

  it('gives one link one key', async () => {
    const a = await productDraftKey('d1.abc');
    expect(isDraftKey(a)).toBe(true);
    expect(await productDraftKey(' d1.abc ')).toBe(a);
    expect(await productDraftKey('d1.abd')).not.toBe(a);
    expect(isDraftKey('draft-x')).toBe(false);
  });
});
