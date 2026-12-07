/**
 * Chinese glyphs for the share cards, loaded only for the text that needs them.
 *
 * `fonts.ts` embeds Rubik for Latin, Hebrew, Arabic and Cyrillic — a few
 * hundred KB in all. A CJK font is ~10 MB per weight, far too much to inline
 * into the server bundle for the few cards that carry Chinese (the `zh` labels,
 * or a member's own Chinese title). satori asks for a missing script through
 * `loadAdditionalAsset`; this answers with Noto Sans SC subset to exactly the
 * characters of that run, the way `@vercel/og` does it: the Google Fonts CSS
 * API with `text=`, which returns a font of just those glyphs.
 *
 * No user-agent is sent, so Google answers with TrueType — satori reads TTF,
 * OTF and WOFF but not WOFF2. A failed or slow fetch answers `[]`: the card
 * still renders, as it did before, with the Chinese run missing rather than
 * the whole card failing.
 */
import type { OgFont } from './fonts.js';

/** The family name the fetched subsets register under; listed in `OG_FONT_FAMILY`. */
export const CJK_FONT_NAME = 'NotoSansSC';

const CSS_API = 'https://fonts.googleapis.com/css2';
const FAMILY = 'Noto Sans SC';
const TIMEOUT_MS = 3000;
const MAX_MEMO = 500;

/** satori's language codes for a Han run: `zh-CN`, `zh-TW`, `zh-HK`, `ja-JP`, `ko-KR`. */
export function wantsCjk(languageCode: string): boolean {
  return /^(zh|ja|ko)\b/i.test(languageCode);
}

const memo = new Map<string, Promise<OgFont[]>>();

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('cjk font timeout')), TIMEOUT_MS);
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

async function fetchSubset(text: string, fetchImpl: typeof fetch): Promise<OgFont[]> {
  const fonts: OgFont[] = [];
  for (const weight of [400, 700] as const) {
    const url = `${CSS_API}?family=${encodeURIComponent(FAMILY)}:wght@${weight}&text=${encodeURIComponent(text)}`;
    const css = await withTimeout(fetchImpl(url).then((r) => (r.ok ? r.text() : '')));
    const src = /src:\s*url\(([^)]+)\)\s*format\('(?:opentype|truetype)'\)/.exec(css)?.[1];
    if (!src) continue;
    const res = await withTimeout(fetchImpl(src));
    if (!res.ok) continue;
    fonts.push({ name: CJK_FONT_NAME, data: await res.arrayBuffer(), weight, style: 'normal' });
  }
  if (!fonts.length) throw new Error('no cjk font in the answer');
  return fonts;
}

/**
 * Noto Sans SC (regular and bold) holding the characters of `text`.
 * Memoised per character set; a failure is forgotten so the next card retries.
 */
export function loadCjkGlyphs(text: string, fetchImpl: typeof fetch = fetch): Promise<OgFont[]> {
  const chars = [...new Set(text.replace(/\s+/g, ''))].sort().join('');
  if (!chars) return Promise.resolve([]);
  const hit = memo.get(chars);
  if (hit) return hit;
  if (memo.size >= MAX_MEMO) memo.clear();
  const p = fetchSubset(chars, fetchImpl).catch(() => {
    memo.delete(chars);
    return [] as OgFont[];
  });
  memo.set(chars, p);
  return p;
}
