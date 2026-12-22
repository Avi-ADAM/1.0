/* Sitemap for the public surface of the app.
 *
 * Two rules this file has to keep in step with the rest of the SEO setup:
 *
 * 1. Every <loc> must be the page's own canonical. The site serves all five
 *    locales from the same address and picks one from `?lang=` / cookie /
 *    Accept-Language, so the canonical is the bare path, and the localized
 *    variants are `?lang=` alternates — exactly the hreflang table in
 *    app.html. The old file listed `/he` as the homepage and invented
 *    `/en/consensus`-style paths that were never routes.
 * 2. Nothing behind the login wall. /lev, /moach and /me 303 a guest back to
 *    "/", so a crawler only ever sees the homepage there.
 */

import { loadDiscoveryMapData } from '$lib/server/map/loadMapData.js';
import { CODES } from '$lib/i18n/locales.js';
import { SITE } from '$lib/seo/shareMeta.js';
import { GUIDE_PATHS } from '$lib/guide/registry.js';
import { STORE_PLUGINS } from '$lib/plugins/builtin';
import { storePath } from '$lib/plugins/about';


const LOCALES = CODES;

/** Canonical address of `path` in the default locale. */
const canonical = (path) => `${SITE}${path}`;

/** `?lang=` alternates + x-default, the set the whole site agrees on. */
function alternates(path) {
  const rows = LOCALES.map((l) => {
    const href = l === 'he' ? canonical(path) : `${canonical(path)}?lang=${l}`;
    return `      <xhtml:link rel="alternate" hreflang="${l}" href="${href}" />`;
  });
  rows.push(
    `      <xhtml:link rel="alternate" hreflang="x-default" href="${canonical(path)}" />`
  );
  return rows.join('\n');
}

/**
 * @param {{ path: string, lastmod: string, priority: string,
 *           changefreq: string, i18n?: boolean }} entry
 */
function urlEntry({ path, lastmod, priority, changefreq, i18n = true }) {
  return [
    '    <url>',
    `      <loc>${canonical(path)}</loc>`,
    `      <lastmod>${lastmod}</lastmod>`,
    `      <changefreq>${changefreq}</changefreq>`,
    `      <priority>${priority}</priority>`,
    i18n ? alternates(path) : null,
    '    </url>'
  ]
    .filter(Boolean)
    .join('\n');
}

const PAGES = [
  // Landing + the agreement/consensus entry points
  { path: '/', lastmod: '2026-08-13T00:00:00+00:00', priority: '1.00', changefreq: 'weekly' },
  { path: '/hascama', lastmod: '2026-08-13T00:00:00+00:00', priority: '0.90', changefreq: 'monthly' },
  { path: '/consensus', lastmod: '2026-07-15T00:00:00+00:00', priority: '0.90', changefreq: 'weekly' },

  // Discovery — the public listings the homepage links into
  { path: '/project', lastmod: '2026-08-13T00:00:00+00:00', priority: '0.95', changefreq: 'daily' },
  { path: '/availableMission', lastmod: '2026-08-13T00:00:00+00:00', priority: '0.95', changefreq: 'daily' },
  { path: '/availiableResorce', lastmod: '2026-08-13T00:00:00+00:00', priority: '0.90', changefreq: 'daily' },
  { path: '/gift', lastmod: '2026-08-13T00:00:00+00:00', priority: '0.90', changefreq: 'daily' },
  { path: '/demand', lastmod: '2026-08-13T00:00:00+00:00', priority: '0.90', changefreq: 'daily' },
  { path: '/quorum', lastmod: '2026-08-13T00:00:00+00:00', priority: '0.80', changefreq: 'weekly' },

  // Explanatory pages
  { path: '/guid', lastmod: '2026-12-18T00:00:00+00:00', priority: '0.85', changefreq: 'monthly' },
  { path: '/guid/how', lastmod: '2026-12-18T00:00:00+00:00', priority: '0.80', changefreq: 'monthly' },
  // One page per guide chapter (/guid/<chapter>) and per "how do I" question
  // (/guid/how/<question>), so a search result or an AI agent can send a
  // member straight to the part they need. Same `?lang=` alternates as the rest.
  ...GUIDE_PATHS.map((path) => ({
    path,
    lastmod: '2026-12-18T00:00:00+00:00',
    priority: path.startsWith('/guid/how/') ? '0.70' : '0.75',
    changefreq: 'monthly'
  })),
  // English-only documents: no `?lang=` alternates (ugcIndex.js SINGLE_LANGUAGE_ROUTES).
  { path: '/guid/ai', lastmod: '2026-08-03T00:00:00+00:00', priority: '0.60', changefreq: 'monthly', i18n: false },
  { path: '/faq', lastmod: '2026-08-13T00:00:00+00:00', priority: '0.80', changefreq: 'monthly' },
  { path: '/about', lastmod: '2026-08-13T00:00:00+00:00', priority: '0.75', changefreq: 'monthly' },
  { path: '/grow', lastmod: '2026-08-13T00:00:00+00:00', priority: '0.75', changefreq: 'monthly' },
  { path: '/love', lastmod: '2026-08-13T00:00:00+00:00', priority: '0.70', changefreq: 'daily' },
  // Written, live, linked from the homepage - and missing from this list until
  // now, so nothing pointed a crawler at roughly 700 lines of copy. /solution
  // and /kir are deliberately NOT here: both are still placeholder drafts, and
  // they carry a noindex of their own so they stop borrowing the homepage's
  // title in search results.
  { path: '/why', lastmod: '2026-09-04T00:00:00+00:00', priority: '0.80', changefreq: 'monthly' },
  { path: '/broken-deal', lastmod: '2026-10-13T00:00:00+00:00', priority: '0.80', changefreq: 'monthly' },
  { path: '/its-yours', lastmod: '2026-10-21T00:00:00+00:00', priority: '0.80', changefreq: 'monthly' },
  // Guides written for what people actually search: how to split profit
  // between partners, and what to do about a partner who isn't contributing.
  { path: '/split-profits', lastmod: '2026-12-12T00:00:00+00:00', priority: '0.80', changefreq: 'monthly' },
  { path: '/partner-not-contributing', lastmod: '2026-12-12T00:00:00+00:00', priority: '0.80', changefreq: 'monthly' },
  { path: '/uses', lastmod: '2026-09-04T00:00:00+00:00', priority: '0.75', changefreq: 'monthly' },
  // One of the three audience tracks the homepage used to walk everyone
  // through in a single scroll. High priority: it is a landing page for its
  // own search intent, not a supporting page.
  { path: '/no-boss', lastmod: '2026-09-04T00:00:00+00:00', priority: '0.85', changefreq: 'monthly' },
  { path: '/partnership', lastmod: '2026-09-05T00:00:00+00:00', priority: '0.85', changefreq: 'monthly' },
  // The animated map of what a rikma is made of and where each reader comes in.
  { path: '/structure', lastmod: '2026-11-28T00:00:00+00:00', priority: '0.80', changefreq: 'monthly' },
  { path: '/vision', lastmod: '2026-10-25T00:00:00+00:00', priority: '0.85', changefreq: 'monthly' },
  { path: '/play', lastmod: '2026-12-11T00:00:00+00:00', priority: '0.8', changefreq: 'monthly' },
  { path: '/join', lastmod: '2026-09-05T00:00:00+00:00', priority: '0.85', changefreq: 'weekly' },
  { path: '/flexible-work', lastmod: '2026-09-05T00:00:00+00:00', priority: '0.85', changefreq: 'monthly' },
  { path: '/freelance', lastmod: '2026-11-14T00:00:00+00:00', priority: '0.85', changefreq: 'monthly' },
  // The concierge, for customers who come to order something made for them.
  { path: '/made-for-you', lastmod: '2026-09-23T00:00:00+00:00', priority: '0.85', changefreq: 'monthly' },
  // People's own AI agents (PLAN_CONCIERGE_AGENT_DISCOVERY A8): asking, and being found.
  { path: '/ask-your-agent', lastmod: '2026-12-21T00:00:00+00:00', priority: '0.85', changefreq: 'monthly' },
  { path: '/get-found-by-ai', lastmod: '2026-12-21T00:00:00+00:00', priority: '0.85', changefreq: 'monthly' },
  // "Supplier in a minute" (PLAN_SUPPLIER_GROWTH SG1): the supplier's public door.
  { path: '/join/supplier', lastmod: '2026-11-23T00:00:00+00:00', priority: '0.80', changefreq: 'monthly' },
  { path: '/shop', lastmod: '2026-10-20T00:00:00+00:00', priority: '0.85', changefreq: 'monthly' },
  // The plugin store: its front, a page for each plugin in it, and the way in for developers.
  { path: '/plugins', lastmod: '2026-12-22T00:00:00+00:00', priority: '0.80', changefreq: 'weekly' },
  ...STORE_PLUGINS.map((p) => ({
    path: storePath(p.key),
    lastmod: '2026-12-22T00:00:00+00:00',
    priority: '0.75',
    changefreq: 'monthly'
  })),
  { path: '/plugins/develop', lastmod: '2026-12-22T00:00:00+00:00', priority: '0.60', changefreq: 'monthly' },
  { path: '/mcp', lastmod: '2026-09-28T00:00:00+00:00', priority: '0.60', changefreq: 'monthly' },
  { path: '/privacy',lastmod: '2026-09-27T00:00:00+00:00', priority: '0.30', changefreq: 'yearly' },
  { path: '/support', lastmod: '2026-12-12T00:00:00+00:00', priority: '0.30', changefreq: 'yearly' },
  { path: '/terms', lastmod: '2026-11-19T00:00:00+00:00', priority: '0.30', changefreq: 'yearly', i18n: false },
  { path: '/download', lastmod: '2026-12-07T00:00:00+00:00', priority: '0.60', changefreq: 'weekly' },

  // Entry points into the product
  { path: '/wish/new', lastmod: '2026-08-13T00:00:00+00:00', priority: '0.85', changefreq: 'monthly' },
  { path: '/login', lastmod: '2026-08-13T00:00:00+00:00', priority: '0.50', changefreq: 'monthly', i18n: false }
];

/*
 * 3. The objects people share — public wishes, demand pools and the open
 *    missions/resources/products — are pages too, and the ones a search
 *    engine is most likely to be asked about ("CSA box Haifa"). They come
 *    from the same loader as the public /demand map, so the sitemap can
 *    never name something the map would not show a guest: the loader reads
 *    with the service token, applies the privacy normalizers, and leaves
 *    out anything draft, personal or closed. Pools that are over are dropped
 *    here as well — a share card of a closed pool is a dead end.
 */
const DEAD_POOL = new Set(['closed', 'dormant']);
const LIVE_TTL_MS = 60 * 60 * 1000;
/** @type {{ at: number, entries: string[] } | null} */
let liveCache = null;

/** `/wish/12` → `{ path, priority, changefreq }` rows, deduped by path. */
function liveEntries(mapData) {
  const today = new Date().toISOString().slice(0, 10) + 'T00:00:00+00:00';
  /** @type {Map<string, { path: string, lastmod: string, priority: string, changefreq: string }>} */
  const rows = new Map();
  const add = (href, priority, changefreq) => {
    if (!href || !href.startsWith('/') || rows.has(href)) return;
    rows.set(href, { path: href, lastmod: today, priority, changefreq });
  };
  for (const w of mapData.wishes) add(w.href, '0.70', 'daily');
  for (const m of mapData.maagadim) {
    if (DEAD_POOL.has(String(m.meta?.status ?? ''))) continue;
    add(m.href, '0.70', 'daily');
  }
  for (const x of [...mapData.missions, ...mapData.resources, ...mapData.products]) {
    add(x.href, '0.50', 'weekly');
  }
  // No `?lang=` alternates for these: their body is what a member wrote, and
  // the other-language variant is the same text in other chrome unless the
  // UGC cache holds a translation - which hooks.server.js marks per render
  // (ugcIndex.js) and the sitemap cannot know (PLAN_MULTILINGUAL_SEO S0.3).
  return [...rows.values()].map((row) => urlEntry({ ...row, i18n: false }));
}

/** @param {typeof globalThis.fetch} fetch */
async function liveSection(fetch) {
  if (liveCache && Date.now() - liveCache.at < LIVE_TTL_MS) return liveCache.entries;
  try {
    const entries = liveEntries(await loadDiscoveryMapData(fetch, true));
    liveCache = { at: Date.now(), entries };
    return entries;
  } catch {
    // Strapi is down or the collections are missing in this deployment: the
    // static pages are still a correct sitemap, just a shorter one.
    return liveCache?.entries ?? [];
  }
}

export async function GET({ fetch }) {
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...PAGES.map(urlEntry),
    ...(await liveSection(fetch)),
    '</urlset>'
  ].join('\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600'
    }
  });
}
  /* return {
        headers: {
            'Content-Type': 'application/xml'
        },
        body: `
      <?xml version="1.0" encoding="UTF-8" ?>
      <urlset
        xmlns="https://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="https://www.w3.org/1999/xhtml"
        xmlns:mobile="https://www.google.com/schemas/sitemap-mobile/1.0"
        xmlns:news="https://www.google.com/schemas/sitemap-news/0.9"
        xmlns:image="https://www.google.com/schemas/sitemap-image/1.1"
        xmlns:video="https://www.google.com/schemas/sitemap-video/1.1"  
      >
            <url>
            <loc>https://www.1lev1.com/</loc>
            <lastmod>2023-06-29T20:57:22+00:00</lastmod>
            <priority>1.00</priority>
            <changefreq>weekly</changefreq>
            </url>
            <url>
            <loc>https://www.1lev1.com/login</loc>
            <lastmod>2023-06-29T20:57:22+00:00</lastmod>
            <changefreq>weekly</changefreq>
            <priority>0.99</priority>
            </url>
            <url>
            <loc>https://www.1lev1.com/love</loc>
            <lastmod>2023-06-29T20:57:22+00:00</lastmod>
            <priority>0.85</priority>
            <changefreq>daily</changefreq>
            </url>
            <url>
            <loc>https://www.1lev1.com/about</loc>
            <lastmod>2023-06-29T20:57:22+00:00</lastmod>
            <priority>0.95</priority>
            <changefreq>weekly</changefreq>
            </url>
            <url>
            <loc>https://www.1lev1.com/lev</loc>
            <lastmod>2023-06-29T20:57:22+00:00</lastmod>
            <priority>0.96</priority>
            <changefreq>always</changefreq>
            </url>     
            <url>
            <loc>https://www.1lev1.com/moach</loc>
            <lastmod>2023-06-29T20:57:22+00:00</lastmod>
            <priority>0.96</priority>
            <changefreq>always</changefreq>
            </url>  
            <url>
            <loc>https://www.1lev1.com/me</loc>
            <lastmod>2023-06-29T20:57:22+00:00</lastmod>
            <priority>1.00</priority>
            <changefreq>always</changefreq>
            </url>         
            <url>
            <loc>https://www.1lev1.com/en</loc>
            <lastmod>2023-06-29T20:57:22+00:00</lastmod>
            <priority>0.96</priority>
            <changefreq>always</changefreq>
            </url>    
            <url>
            <loc>https://www.1lev1.com/ar</loc>
            <lastmod>2023-06-29T20:57:22+00:00</lastmod>
            <priority>1.00</priority>
            <changefreq>always</changefreq>
            </url>                                                            
            <url>
            <loc>https://shalom.1lev1.world/</loc>
            <lastmod>2023-06-12T23:42:27+00:00</lastmod>
            <priority>0.98</priority>
            </url>
            <url>
            <loc>https://shalom.1lev1.world/1-0/</loc>
            <lastmod>2023-06-12T23:42:27+00:00</lastmod>
            <priority>0.90</priority>
            </url>
            <url>
            <loc>https://shalom.1lev1.world/l/</loc>
            <lastmod>2023-06-12T23:42:27+00:00</lastmod>
            <priority>0.80</priority>
            </url>
            <url>
            <loc>https://shalom.1lev1.world/1/</loc>
            <lastmod>2023-06-12T23:42:27+00:00</lastmod>
            <priority>0.80</priority>
            </url>
            <url>
            <loc>https://shalom.1lev1.world/harmoni/</loc>
            <lastmod>2023-06-12T23:42:27+00:00</lastmod>
            <priority>0.80</priority>
            </url>
      </urlset>
    `.trim()
    };
}*/
