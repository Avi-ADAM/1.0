/**
 * Every character of a Chinese, Japanese or Hindi card has a glyph.
 *
 * Runs the real satori over a fake Google Fonts that behaves like the real one:
 * the font it answers with holds the characters it was asked for and no others.
 * A character satori cannot find is drawn from `.notdef` — the empty box — so
 * the card is rendered twice with a differently shaped `.notdef`, and the two
 * pictures are equal only if not one box was drawn.
 */
import { describe, expect, it, vi } from 'vitest';
import { siteCard } from './cards.js';
import { cardText, renderCardSvg } from './render.js';
import { SITE_PAGE_PATH, SITE_PAGES, siteCopy } from './sitePages.js';

const u16 = (...v: number[]) => v.flatMap((n) => [(n >> 8) & 255, n & 255]);
const u32 = (...v: number[]) => v.flatMap((n) => u16(n >>> 16, n & 0xffff));

/** The smallest TrueType font with one square glyph for all of `chars`, and a `.notdef` of `box` units. */
function fontOf(chars: string, box: number): ArrayBuffer {
  const square = (n: number) =>
    // one contour of four on-curve points, coordinates as 16-bit deltas; padded to 36 bytes
    [...u16(1, 0, 0, n, n, 3, 0), 1, 1, 1, 1, ...u16(0, n, 0, -n), ...u16(0, 0, n, 0), 0, 0];
  const codes = [...new Set(chars)].map((c) => c.codePointAt(0)!).sort((x, y) => x - y);
  const tables: Record<string, number[]> = {
    cmap: [
      ...u16(0, 1, 3, 10), ...u32(12),
      ...u16(12, 0), ...u32(16 + 12 * codes.length, 0, codes.length), ...codes.flatMap((c) => u32(c, c, 1))
    ],
    glyf: [...square(box), ...square(500)],
    head: [
      ...u32(0x10000, 0x10000, 0, 0x5f0f3cf5), ...u16(0, 1000), ...u32(0, 0, 0, 0),
      ...u16(0, 0, 700, 700, 0, 8, 2, 1, 0)
    ],
    hhea: [...u32(0x10000), ...u16(800, -200, 0, 600, 0, 0, 700, 1, 0, 0, 0, 0, 0, 0, 0, 2)],
    hmtx: u16(600, 0, 600, 0),
    loca: u32(0, 36, 72),
    maxp: [...u32(0x10000), ...u16(2, 4, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)],
    name: u16(0, 0, 6),
    post: [...u32(0x30000, 0), ...u16(0, 0), ...u32(0, 0, 0, 0, 0)]
  };
  const names = Object.keys(tables);
  let at = 12 + 16 * names.length;
  const directory: number[] = [];
  const body: number[] = [];
  for (const name of names) {
    const data = tables[name];
    directory.push(...[...name].map((c) => c.charCodeAt(0)), ...u32(0, at, data.length));
    const padded = [...data, ...Array((4 - (data.length % 4)) % 4).fill(0)];
    body.push(...padded);
    at += padded.length;
  }
  return new Uint8Array([...u32(0x10000), ...u16(names.length, 128, 3, 16), ...directory, ...body]).buffer;
}

function fakeGoogle(box: number): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (!url.startsWith('https://fonts.googleapis.com/')) return new Response(fontOf(decodeURIComponent(url.split('#')[1]), box));
    const text = /text=([^&]+)/.exec(url)![1];
    return new Response(`@font-face { src: url(https://fonts.gstatic.com/f.ttf#${text}) format('truetype'); }`);
  }) as typeof fetch;
}

const offline = (async () => {
  throw new Error('offline');
}) as unknown as typeof fetch;

describe.each(['zh', 'ja', 'hi'] as const)('%s share cards', (lang) => {
  const card = (page: (typeof SITE_PAGES)[number]) => siteCard(siteCopy(page, lang), SITE_PAGE_PATH[page], lang);

  // One after the other in one process, as on the server: a card must not be
  // left with the glyphs of the card before it.
  it('draw no empty box on any site page', async () => {
    const drawAll = async (box: number) => {
      vi.resetModules(); // the font memo: each box shape needs its own fonts
      const { renderCardSvg } = await import('./render.js');
      const svgs: string[] = [];
      for (const page of SITE_PAGES) {
        const { svg, complete } = await renderCardSvg(card(page), fakeGoogle(box));
        expect(complete, page).toBe(true);
        svgs.push(svg);
      }
      return svgs;
    };
    const small = await drawAll(300);
    const large = await drawAll(700);
    SITE_PAGES.forEach((page, i) => expect(small[i] === large[i], `${page}: ${cardText(card(page))}`).toBe(true));
  });

  it('are reported incomplete when the font cannot be fetched', async () => {
    const tree = siteCard({ kicker: '', title: { zh: '断网了', ja: 'オフライン', hi: 'ऑफ़लाइन' }[lang], sub: '' }, '', lang);
    expect((await renderCardSvg(tree, offline)).complete).toBe(false);
  });
});
