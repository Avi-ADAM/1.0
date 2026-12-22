/**
 * The web app manifest, built per language from `$lib/pwa/registry.js`.
 *
 * Until 2026-12 it was a hand-kept JSON file per language (first on
 * Cloudinary, then in `static/`), with its own copy of the site's description,
 * absolute links nobody checked, and screenshots from 2023. Served by
 * `routes/manifest-[lang].webmanifest`; linked from app.html by hooks.server.js.
 */
import { LOCALE_INFO, type Locale } from '$lib/i18n/locales.js';
import {
  SCREENSHOTS,
  SHORTCUTS,
  SHORTCUT_ICON_SIZES,
  shortcutIconPath,
  shotPath,
  shotSize
} from '$lib/pwa/registry.js';

type Json = Record<string, any>;
const files = import.meta.glob<Json>('/src/lib/translations/*/{common,home,pwa}.json', {
  eager: true,
  import: 'default'
});

/** A string out of the locale's JSON. Throws: a manifest with a blank label is a bug, not a fallback. */
function text(lang: Locale, ns: 'common' | 'home' | 'pwa', key: string): string {
  const value = key
    .split('.')
    .reduce<any>((o, k) => o?.[k], files[`/src/lib/translations/${lang}/${ns}.json`]);
  if (typeof value !== 'string' || !value) throw new Error(`manifest: no ${ns}.${key} in ${lang}`);
  return value;
}

/** The address of a language's manifest. In the path, not `?lang=`: a manifest is fetched without cookies. */
export const manifestHref = (lang: string) => `/manifest-${lang}.webmanifest`;

/**
 * The app's identity on a device that already installed it. A browser that
 * reads another `id` treats the site as a different app and stops updating the
 * installed one, so these two values are frozen: they are what the old Hebrew
 * and English files said, and every other language was served the English one.
 */
const appId = (lang: Locale) => (lang === 'he' ? '/he' : '/en');

export function buildManifest(lang: Locale) {
  const png = (src: string, size: number, purpose: 'any' | 'maskable' = 'any') => ({
    src,
    type: 'image/png',
    sizes: `${size}x${size}`,
    purpose
  });

  return {
    id: appId(lang),
    name: '1💗1',
    short_name: '1💗1',
    description: text(lang, 'home', 'meta.description'),
    lang: LOCALE_INFO[lang].bcp47,
    dir: LOCALE_INFO[lang].dir,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    display_override: ['tabbed', 'window-controls-overlay', 'fullscreen', 'minimal-ui'],
    orientation: 'natural',
    theme_color: '#EEE8AA',
    background_color: '#000000',
    categories: ['business', 'productivity', 'social'],
    icons: [
      { src: '/brand/icon-coin.svg', type: 'image/svg+xml', sizes: 'any', purpose: 'any' },
      png('/brand/icon-coin-192.png', 192),
      png('/brand/icon-coin-512.png', 512),
      png('/brand/icon-maskable-512.png', 512, 'maskable')
    ],
    shortcuts: SHORTCUTS.map((s) => ({
      name: text(lang, 'common', s.label),
      description: text(lang, 'pwa', `shortcuts.${s.key}`),
      url: `${s.path}?source=pwa`,
      icons: SHORTCUT_ICON_SIZES.map((size) => png(shortcutIconPath(s.key, size), size))
    })),
    screenshots: SCREENSHOTS.map((s) => {
      const { width, height } = shotSize(s.form);
      return {
        src: shotPath(lang, s.form, s.key),
        type: 'image/jpeg',
        sizes: `${width}x${height}`,
        form_factor: s.form,
        label: text(lang, 'pwa', `screenshots.${s.key}`)
      };
    })
  };
}
