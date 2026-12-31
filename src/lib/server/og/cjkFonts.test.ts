import { describe, expect, it, vi } from 'vitest';
import { CJK_FONT_NAME, DEVANAGARI_FONT_NAME, JAPANESE_FONT_NAME, loadCjkGlyphs, loadDevanagariGlyphs, loadScriptFonts, needsFetchedFont } from './cjkFonts.js';
import { OG_FONT_FAMILY } from './fonts.js';

const css = (url: string) =>
  `@font-face { font-family: 'Noto Sans SC'; src: url(${url}) format('truetype'); }`;

/** A fake Google Fonts: the CSS call answers with a font url, the font call with bytes. */
function fakeGoogle() {
  const calls: string[] = [];
  const impl = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    if (url.startsWith('https://fonts.googleapis.com/css2')) {
      const weight = /wght@(\d+)/.exec(url)?.[1];
      return new Response(css(`https://fonts.gstatic.com/s/sc-${weight}.ttf`));
    }
    return new Response(new Uint8Array([1, 2, 3]));
  });
  return { impl: impl as unknown as typeof fetch, calls };
}

const askedText = (url: string) => decodeURIComponent(/text=([^&]+)/.exec(url)![1]);

describe('loadScriptFonts', () => {
  it('makes one subset per script of all the words, punctuation included', async () => {
    const { impl, calls } = fakeGoogle();
    const fonts = await loadScriptFonts('1lev1 您的约定：伙伴，客户。 שלום कोई बॉस नहीं।', impl);
    expect(fonts.map((f) => f.name)).toEqual([CJK_FONT_NAME, CJK_FONT_NAME, DEVANAGARI_FONT_NAME, DEVANAGARI_FONT_NAME]);
    const asked = calls.filter((u) => u.includes('/css2') && u.includes('wght@400')).map(askedText);
    expect(asked).toHaveLength(2);
    const sorted = (s: string) => [...new Set(s)].sort().join('');
    expect(asked).toEqual([sorted('您的约定：伙伴，客户。'), sorted('कोईबॉसनहीं।')]);
  });

  it('asks for a Japanese card in Noto Sans JP, with the Chinese font behind it', async () => {
    const { impl, calls } = fakeGoogle();
    const fonts = await loadScriptFonts('需要グループ · 为邻居们', impl);
    expect(fonts.map((f) => f.name)).toEqual([JAPANESE_FONT_NAME, JAPANESE_FONT_NAME, CJK_FONT_NAME, CJK_FONT_NAME]);
    expect(calls.some((u) => u.includes(encodeURIComponent('Noto Sans JP')))).toBe(true);
    // The long-vowel mark and the middle dot belong to no script of their own.
    const asked = calls.filter((u) => u.includes('/css2')).map(askedText);
    for (const text of asked) expect(text).toContain('ー');
    // A card with no kana is not a Japanese one.
    const chinese = await loadScriptFonts('需求池 · 为邻居们', impl);
    expect(new Set(chinese.map((f) => f.name))).toEqual(new Set([CJK_FONT_NAME]));
    // The Japanese family is looked in first: the two draw some Han differently.
    const order = OG_FONT_FAMILY.split(', ');
    expect(order.indexOf(JAPANESE_FONT_NAME)).toBeLessThan(order.indexOf(CJK_FONT_NAME));
    expect(order).toContain(JAPANESE_FONT_NAME);
  });

  it('asks nothing for text the embedded fonts hold', async () => {
    const { impl, calls } = fakeGoogle();
    expect(await loadScriptFonts('1lev1 · שלום, мир — “ok” مرحبا', impl)).toEqual([]);
    expect(calls).toHaveLength(0);
    expect(needsFetchedFont('שלום, мир')).toBe(false);
  });
});

describe('loadCjkGlyphs', () => {
  it('asks for a subset of exactly the characters of the run, in two weights', async () => {
    const { impl, calls } = fakeGoogle();
    const fonts = await loadCjkGlyphs('里克玛 里克', impl);
    expect(fonts.map((f) => [f.name, f.weight])).toEqual([
      [CJK_FONT_NAME, 400],
      [CJK_FONT_NAME, 700]
    ]);
    const cssCalls = calls.filter((u) => u.includes('/css2'));
    expect(cssCalls).toHaveLength(2);
    // unique, sorted, no whitespace — so the same text in another order is one memo entry
    const text = decodeURIComponent(/text=([^&]+)/.exec(cssCalls[0])![1]);
    expect(text).toBe([...new Set('里克玛')].sort().join(''));
  });

  it('fetches once for the same characters', async () => {
    const { impl, calls } = fakeGoogle();
    await loadCjkGlyphs('心页', impl);
    await loadCjkGlyphs('页心', impl);
    expect(calls.filter((u) => u.includes('/css2'))).toHaveLength(2);
  });

  it('answers [] when the fetch fails, and tries again next time', async () => {
    const failing = vi.fn(async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    expect(await loadCjkGlyphs('同意', failing)).toEqual([]);
    const { impl } = fakeGoogle();
    expect(await loadCjkGlyphs('同意', impl)).toHaveLength(2);
  });

  it('tries a failed fetch once more before giving up', async () => {
    const { impl } = fakeGoogle();
    let failed = false;
    const flaky = (async (u: string) => {
      if (!failed) {
        failed = true;
        throw new Error('reset');
      }
      return impl(u);
    }) as unknown as typeof fetch;
    expect(await loadCjkGlyphs('重试', flaky)).toHaveLength(2);
  });

  it('answers [] for an answer that holds no font, and does not keep it', async () => {
    const empty = vi.fn(async () => new Response('/* nothing */')) as unknown as typeof fetch;
    expect(await loadCjkGlyphs('沉默', empty)).toEqual([]);
    const { impl } = fakeGoogle();
    expect(await loadCjkGlyphs('沉默', impl)).toHaveLength(2);
  });

  it('answers [] without a request for a run of whitespace', async () => {
    const { impl, calls } = fakeGoogle();
    expect(await loadCjkGlyphs('  \n', impl)).toEqual([]);
    expect(calls).toHaveLength(0);
  });
});

describe('Devanagari', () => {
  it('fetches Noto Sans Devanagari under its own name, apart from the Han memo', async () => {
    const { impl, calls } = fakeGoogle();
    const fonts = await loadDevanagariGlyphs('रिक्मा', impl);
    expect(fonts.map((f) => f.name)).toEqual([DEVANAGARI_FONT_NAME, DEVANAGARI_FONT_NAME]);
    expect(calls[0]).toContain(encodeURIComponent('Noto Sans Devanagari'));
  });
});
