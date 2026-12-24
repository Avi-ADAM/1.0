/**
 * What a site says about itself: a name and a picture for a link a member adds.
 *
 * Two pictures are looked for, because they serve different sizes: the site's
 * icon (made to be read small) and its share picture (`og:image`, the one that
 * search engines and social networks show). Each one returned was downloaded and
 * checked, so whatever the member picks can be saved.
 *
 * The address is a member's, so every fetch goes through `safePublicUrl`: public
 * hosts only, by name and by every address the name resolves to, on every hop.
 */
import { checkImage, sniffImage } from '$lib/media/imagePolicy';
import { MediaRefused, fetchPublicImage, safePublicUrl, storeImage, type StoredMedia } from '$lib/server/media/mediaStore';
import { decodeEntities, fetchSiteHtml } from '$lib/server/planning/siteContext';
import { normalizeExternalUrl } from '$lib/links/externalUrl';
import { LINK_NAME_MAX, linkHost } from '$lib/rikmaLinks/rikmaLinks';

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;
type Resolver = (host: string) => Promise<string[]>;
export interface PreviewDeps {
  fetch?: FetchLike;
  resolve?: Resolver;
}

export const PICTURE_MAX_BYTES = 4 * 1024 * 1024;
const PICTURE_TIMEOUT_MS = 6000;

/**
 * Tools that answer a signed-out reader with a bare login page. Their public page
 * is read instead, for the picture; the address the member gave is what is saved.
 */
const PUBLIC_PAGE: Record<string, { page: string; name: string }> = {
  'analytics.google.com': { page: 'https://marketingplatform.google.com/about/analytics/', name: 'Google Analytics' },
  'tagmanager.google.com': { page: 'https://marketingplatform.google.com/about/tag-manager/', name: 'Google Tag Manager' }
};

export interface LinkHead {
  title: string;
  siteName: string;
  /** Best first. */
  icons: string[];
  share: string;
}

/** The value of one attribute of a tag. Not `data-href` when `href` is asked for. */
function attr(tag: string, name: string): string {
  const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return m ? decodeEntities(m[1] ?? m[2] ?? m[3] ?? '').trim() : '';
}

const absolute = (href: string, base: string): string => {
  try {
    return href ? new URL(href, base).href : '';
  } catch {
    return '';
  }
};

/** Read a page's head: names, icons (largest first, `.ico` last) and the share picture. */
export function parseLinkHead(html: string, base: string): LinkHead {
  const meta = (key: string): string => {
    for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
      if ((attr(tag, 'property') || attr(tag, 'name')).toLowerCase() === key) {
        const v = attr(tag, 'content').replace(/\s+/g, ' ');
        if (v) return v;
      }
    }
    return '';
  };

  const icons: { href: string; size: number }[] = [];
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = attr(tag, 'rel').toLowerCase().split(/\s+/);
    const touch = rel.some((r) => r.startsWith('apple-touch-icon'));
    if (!touch && !rel.includes('icon')) continue;
    const href = absolute(attr(tag, 'href'), base);
    // An SVG can carry a script, and the media library refuses it.
    if (!href || /svg/i.test(attr(tag, 'type')) || /\.svg(?:[?#]|$)/i.test(href)) continue;
    const declared = Math.max(0, ...[...attr(tag, 'sizes').matchAll(/(\d+)x\d+/gi)].map((m) => Number(m[1])));
    const size = /\.ico(?:[?#]|$)/i.test(href) ? 1 : declared || (touch ? 180 : 32);
    if (!icons.some((i) => i.href === href)) icons.push({ href, size });
  }

  const title = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '';
  return {
    title: meta('og:title') || decodeEntities(title).replace(/\s+/g, ' ').trim(),
    siteName: meta('og:site_name'),
    icons: icons.sort((a, b) => b.size - a.size).map((i) => i.href),
    share: absolute(meta('og:image') || meta('og:image:url') || meta('twitter:image'), base)
  };
}

/** Titles of a page that is not the page: a redirect, a login wall, a bot check. */
const NOT_A_NAME =
  /^(redirecting|loading|sign[ -]?in|log[ -]?in|just a moment|attention required|access denied|unsupported|error\b|40[134]\b|page not found)/i;

/** Invisible direction marks some sites wrap their title in; in a name they turn the line around. */
const DIRECTION_MARKS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

/**
 * The name to suggest: a home page is its site, an inner page is its own title.
 * A home page that names no site often has a slogan for a title; its address
 * says more than that.
 */
export function suggestName(head: Pick<LinkHead, 'title' | 'siteName'> | null, url: string): string {
  const tidy = (s = '') => s.replace(DIRECTION_MARKS, '').trim();
  const isHome = new URL(url).pathname.replace(/\/+$/, '') === '';
  const [title, site] = [tidy(head?.title), tidy(head?.siteName)];
  const usable = NOT_A_NAME.test(title) || (isHome && title.length > 40) ? '' : title;
  const name = (isHome ? site || usable : usable || site) || linkHost(url);
  return name.length > LINK_NAME_MAX ? `${name.slice(0, LINK_NAME_MAX - 1).trimEnd()}…` : name;
}

/**
 * The largest PNG inside an `.ico`, or null. Many sites offer their icon only as
 * `favicon.ico`, which is a small archive: newer ones hold ready PNG files.
 */
export function pngFromIco(bytes: Uint8Array): Uint8Array | null {
  if (bytes.length < 22 || bytes[0] || bytes[1] || bytes[2] !== 1 || bytes[3]) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let best: { bytes: Uint8Array; width: number } | null = null;
  for (let i = 0; i < view.getUint16(4, true); i++) {
    const entry = 6 + i * 16;
    if (entry + 16 > bytes.length) break;
    const width = bytes[entry] || 256;
    const start = view.getUint32(entry + 12, true);
    const png = bytes.subarray(start, start + view.getUint32(entry + 8, true));
    if (sniffImage(png) === 'image/png' && (!best || width > best.width)) best = { bytes: png, width };
  }
  return best?.bytes ?? null;
}

/** Download one picture and check it by its bytes. Throws `MediaRefused`. */
async function fetchLinkPicture(url: string, deps: PreviewDeps): Promise<{ bytes: Uint8Array; fileName: string }> {
  const got = await fetchPublicImage(url, { ...deps, maxBytes: PICTURE_MAX_BYTES, timeoutMs: PICTURE_TIMEOUT_MS });
  const bytes = pngFromIco(got.bytes) ?? got.bytes;
  // Sites label icons carelessly (an .ico sent as image/png), so only the bytes count.
  const refusal = checkImage(bytes, PICTURE_MAX_BYTES);
  if (refusal) throw new MediaRefused(refusal.code, refusal.message);
  return { bytes, fileName: got.fileName };
}

/** Copy the picture at `url` into our media library, so readers never load it from that site. */
export async function storeLinkPicture(url: string, deps: PreviewDeps = {}): Promise<StoredMedia> {
  const { bytes, fileName } = await fetchLinkPicture(url, deps);
  return storeImage({ bytes, mime: sniffImage(bytes)!, fileName });
}

export interface LinkPreview {
  url: string;
  name: string;
  pictures: { kind: 'icon' | 'share'; url: string }[];
}

/** Null when the address is not one we link to. An unreadable site still gives a name. */
export async function readLinkPreview(raw: string, deps: PreviewDeps = {}): Promise<LinkPreview | null> {
  const url = normalizeExternalUrl(raw);
  if (!url) return null;
  const known = PUBLIC_PAGE[new URL(url).hostname];
  const page = await fetchSiteHtml(known?.page ?? url, {
    fetchImpl: deps.fetch as typeof fetch | undefined,
    vet: (href) => safePublicUrl(href, deps.resolve)
  });
  const head = page.ok ? parseLinkHead(page.html, page.url) : null;

  const usable = async (href: string): Promise<string> => {
    if (!href) return '';
    try {
      await fetchLinkPicture(href, deps);
      return href;
    } catch {
      return '';
    }
  };
  // A page that names no icon still usually has one at the usual address.
  const candidates = [...(head?.icons.slice(0, 3) ?? []), new URL('/favicon.ico', page.ok ? page.url : url).href];
  const [share, ...icons] = await Promise.all([usable(head?.share ?? ''), ...[...new Set(candidates)].map(usable)]);
  const icon = icons.find(Boolean);

  return {
    url,
    name: known?.name ?? suggestName(head, url),
    pictures: [
      ...(icon ? [{ kind: 'icon' as const, url: icon }] : []),
      ...(share ? [{ kind: 'share' as const, url: share }] : [])
    ]
  };
}
