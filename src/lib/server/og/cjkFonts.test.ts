import { describe, expect, it, vi } from 'vitest';
import { CJK_FONT_NAME, DEVANAGARI_FONT_NAME, loadCjkGlyphs, loadDevanagariGlyphs, wantsCjk, wantsDevanagari } from './cjkFonts.js';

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

describe('wantsCjk', () => {
  it('answers for the Han languages satori names, and nothing else', () => {
    for (const code of ['zh-CN', 'zh-TW', 'ja-JP', 'ko-KR']) expect(wantsCjk(code)).toBe(true);
    for (const code of ['he-IL', 'ar-AR', 'en', 'ru-RU', 'unknown']) expect(wantsCjk(code)).toBe(false);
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
  it('answers satori\'s devanagari runs only', () => {
    expect(wantsDevanagari('devanagari')).toBe(true);
    for (const code of ['zh-CN', 'he-IL', 'en', 'unknown']) expect(wantsDevanagari(code)).toBe(false);
  });

  it('fetches Noto Sans Devanagari under its own name, apart from the Han memo', async () => {
    const { impl, calls } = fakeGoogle();
    const fonts = await loadDevanagariGlyphs('रिक्मा', impl);
    expect(fonts.map((f) => f.name)).toEqual([DEVANAGARI_FONT_NAME, DEVANAGARI_FONT_NAME]);
    expect(calls[0]).toContain(encodeURIComponent('Noto Sans Devanagari'));
  });
});
