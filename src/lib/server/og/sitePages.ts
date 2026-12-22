/**
 * The words on a fixed page's share card — `/api/og/site/<page>.png`.
 *
 * Read from the page's own translation file, the way hooks.server.js reads
 * home.json for the site-wide title: the card says what the page says, in the
 * reader's language, and a copy edit to the page updates its card with it.
 * Emoji and ornaments are dropped (satori renders neither; see cards.ts).
 */
import type { PluginCardData, SiteCardCopy } from './cards.js';
import type { OgLang } from './labels.js';
import { STORE_PLUGINS } from '$lib/plugins/builtin';
import { storePath } from '$lib/plugins/about';

export const SITE_PAGES = ['home', 'consensus', 'partnership', 'plugins'] as const;
export type SitePage = (typeof SITE_PAGES)[number];

/** Where each card's footer says the page lives (and the page that uses it). */
export const SITE_PAGE_PATH: Record<SitePage, string> = {
  home: '',
  consensus: '/consensus',
  partnership: '/partnership',
  plugins: '/plugins'
};

export const isSitePage = (v: string): v is SitePage => (SITE_PAGES as readonly string[]).includes(v);

type Json = Record<string, any>;
// Only the namespaces the cards read, so the server bundle does not
// carry every translation file.
const ALL = {
  ...import.meta.glob('/src/lib/translations/*/home.json', { eager: true, import: 'default' }),
  ...import.meta.glob('/src/lib/translations/*/consensus.json', { eager: true, import: 'default' }),
  ...import.meta.glob('/src/lib/translations/*/partnership.json', { eager: true, import: 'default' }),
  ...import.meta.glob('/src/lib/translations/*/store.json', { eager: true, import: 'default' })
} as Record<string, Json>;
const read = (lang: OgLang, ns: string): Json =>
  ALL[`/src/lib/translations/${lang}/${ns}.json`] ?? ALL[`/src/lib/translations/en/${ns}.json`] ?? {};

/** `1💗1` reads as the brand's Latin name; other emoji and the ◈ ornament go. */
export function cleanForCard(s: unknown): string {
  return String(s ?? '')
    .replace(/1\s*💗\s*1/g, '1lev1')
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}◈]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** "1לב1 · מרכז ההסכמות שלך: …" → "מרכז ההסכמות שלך: …" — the header already says 1lev1. */
const dropBrandPrefix = (s: string) => s.replace(/^[^·]{0,12}·\s*/, '');

export function siteCopy(page: SitePage, lang: OgLang): SiteCardCopy {
  if (page === 'consensus') {
    const hero = read(lang, 'consensus').hero ?? {};
    return { kicker: cleanForCard(hero.kicker), title: cleanForCard(hero.title), sub: cleanForCard(hero.subtitle) };
  }
  if (page === 'partnership') {
    const p = read(lang, 'partnership');
    return {
      kicker: cleanForCard(p.hero?.eyebrow),
      title: cleanForCard(p.hero?.h1),
      sub: cleanForCard(p.meta?.description)
    };
  }
  if (page === 'plugins') {
    const s = read(lang, 'store');
    return { kicker: '', title: cleanForCard(s.title), sub: cleanForCard(s.intro), gem: { hue: 'knowledge', glyph: 'puzzle' } };
  }
  const h = read(lang, 'home');
  return {
    kicker: dropBrandPrefix(cleanForCard(h.meta?.title)),
    title: cleanForCard(h.hero?.h1),
    sub: cleanForCard(h.hero?.lead)
  };
}

/** A store plugin's card, in the words of its page. Null for a key the store does not have. */
export function pluginCopy(key: string, lang: OgLang): PluginCardData | null {
  const plugin = STORE_PLUGINS.find((p) => p.key === key);
  if (!plugin?.store) return null;
  const s = read(lang, 'store');
  const p = s.p?.[key] ?? {};
  return {
    path: storePath(key),
    store: cleanForCard(s.title),
    title: cleanForCard(p.title),
    tagline: cleanForCard(p.tagline),
    adds: plugin.store.adds.map((a) => cleanForCard(p.adds?.[a]?.title)).filter(Boolean),
    hue: plugin.store.shelf,
    glyph: plugin.store.glyph
  };
}
