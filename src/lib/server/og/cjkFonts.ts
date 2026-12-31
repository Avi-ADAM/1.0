/**
 * Chinese glyphs for the share cards, loaded only for the text that needs them.
 *
 * `fonts.ts` embeds Rubik for Latin, Hebrew, Arabic and Cyrillic — a few
 * hundred KB in all. A CJK font is ~10 MB per weight, far too much to inline
 * into the server bundle for the few cards that carry Chinese (the `zh` labels,
 * or a member's own Chinese title). So `loadScriptFonts` reads the words of the
 * whole card before satori runs and fetches Noto Sans SC subset to exactly those
 * characters: the Google Fonts CSS API with `text=`, which returns a font of
 * just those glyphs. Devanagari (the `hi` labels, or a member's Hindi title)
 * takes the same path with Noto Sans Devanagari.
 *
 * A card with kana in it is a Japanese one (the `ja` labels always hold some), so
 * its Han is asked for in Noto Sans JP, which draws `直` and `海` the Japanese way.
 * Noto Sans SC is fetched beside it for what JP does not hold — a member's title in
 * simplified Chinese — and stands after it in `OG_FONT_FAMILY`.
 *
 * One subset per family per card, never one per run of text: satori picks a
 * font by family *name*, so of two subsets under one name only the first is
 * ever read and every character of the second is drawn as an empty box. That is
 * why this does not answer satori's `loadAdditionalAsset`: it asks separately
 * for 汉字 and for `，：`, and it keeps what it was given for the next cards too.
 *
 * No user-agent is sent, so Google answers with TrueType — satori reads TTF,
 * OTF and WOFF but not WOFF2. A failed fetch is tried once more, then logged and
 * answered with `[]`: the card still renders, with boxes for that script, and
 * `renderCard` reports it as incomplete so it is not cached for long.
 */
import type { OgFont } from './fonts.js';

/** The family name the fetched subsets register under; listed in `OG_FONT_FAMILY`. */
export const CJK_FONT_NAME = 'NotoSansSC';

/** The family name Japanese subsets register under; listed in `OG_FONT_FAMILY`, before the Chinese one. */
export const JAPANESE_FONT_NAME = 'NotoSansJP';

/** The family name Devanagari subsets register under; listed in `OG_FONT_FAMILY`. */
export const DEVANAGARI_FONT_NAME = 'NotoSansDeva';

const CSS_API = 'https://fonts.googleapis.com/css2';
const FAMILY = 'Noto Sans SC';
const JAPANESE_FAMILY = 'Noto Sans JP';
const DEVANAGARI_FAMILY = 'Noto Sans Devanagari';
const TIMEOUT_MS = 3000;
const MAX_MEMO = 500;

/**
 * Han, kana, hangul, and the punctuation and full-width forms set with them. Kana by
 * block and not only by `Script=`: `ー` and `・` are shared, so their script is Common.
 */
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u30FF\uFF00-\uFFEF]/u;
/** The syllables only Japanese is written with. */
const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}ー]/u;
/** By block, not `Script=`: the danda `।` is shared by the Indic scripts, so its script is Common. */
const DEVANAGARI = /[\u0900-\u097F\uA8E0-\uA8FF]/u;

const pick = (text: string, script: RegExp) => [...text].filter((c) => script.test(c)).join('');

/** Does this text hold a character that only a fetched font can draw? */
export const needsFetchedFont = (text: string): boolean => CJK.test(text) || DEVANAGARI.test(text);

/** The fonts for every Chinese, Japanese and Hindi character of a card, given all of its words. */
export async function loadScriptFonts(text: string, fetchImpl: typeof fetch = fetch): Promise<OgFont[]> {
  const cjk = pick(text, CJK);
  const sets = await Promise.all([
    loadJapaneseGlyphs(KANA.test(cjk) ? cjk : '', fetchImpl),
    loadCjkGlyphs(cjk, fetchImpl),
    loadDevanagariGlyphs(pick(text, DEVANAGARI), fetchImpl)
  ]);
  return sets.flat();
}

const memo = new Map<string, Promise<OgFont[]>>();

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('font timeout')), TIMEOUT_MS);
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      }
    );
  });
}

async function fetchSubset(
  text: string,
  fetchImpl: typeof fetch,
  family = FAMILY,
  name = CJK_FONT_NAME
): Promise<OgFont[]> {
  return Promise.all(
    ([400, 700] as const).map(async (weight) => {
      const url = `${CSS_API}?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`;
      const css = await withTimeout(fetchImpl(url).then((r) => (r.ok ? r.text() : '')));
      const src = /src:\s*url\(([^)]+)\)\s*format\('(?:opentype|truetype)'\)/.exec(css)?.[1];
      if (!src) throw new Error('no font in the answer');
      const data = await withTimeout(
        fetchImpl(src).then((r) => {
          if (!r.ok) throw new Error(`font answered ${r.status}`);
          return r.arrayBuffer();
        })
      );
      return { name, data, weight, style: 'normal' as const };
    })
  );
}

/**
 * Noto Sans SC (regular and bold) holding the characters of `text`.
 * Memoised per character set; a failure is forgotten so the next card retries.
 */
export function loadCjkGlyphs(text: string, fetchImpl: typeof fetch = fetch): Promise<OgFont[]> {
  return loadGlyphs(text, fetchImpl, FAMILY, CJK_FONT_NAME);
}

/** Noto Sans JP (regular and bold) holding the characters of `text`. */
export function loadJapaneseGlyphs(text: string, fetchImpl: typeof fetch = fetch): Promise<OgFont[]> {
  return loadGlyphs(text, fetchImpl, JAPANESE_FAMILY, JAPANESE_FONT_NAME);
}

/** Noto Sans Devanagari (regular and bold) holding the characters of `text`. */
export function loadDevanagariGlyphs(text: string, fetchImpl: typeof fetch = fetch): Promise<OgFont[]> {
  return loadGlyphs(text, fetchImpl, DEVANAGARI_FAMILY, DEVANAGARI_FONT_NAME);
}

function loadGlyphs(text: string, fetchImpl: typeof fetch, family: string, name: string): Promise<OgFont[]> {
  const chars = [...new Set(text.replace(/\s+/g, ''))].sort().join('');
  if (!chars) return Promise.resolve([]);
  const key = `${name}:${chars}`;
  const hit = memo.get(key);
  if (hit) return hit;
  if (memo.size >= MAX_MEMO) memo.clear();
  const attempt = () => fetchSubset(chars, fetchImpl, family, name);
  const p = attempt().catch(attempt).catch((e) => {
    console.error('[og] no font for', family, e);
    memo.delete(key);
    return [] as OgFont[];
  });
  memo.set(key, p);
  return p;
}
