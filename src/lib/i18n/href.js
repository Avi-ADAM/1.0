/**
 * Internal links that keep the page's language (PLAN_MULTILINGUAL_SEO S0.2).
 *
 * A language variant lives at `?lang=xx`, and no link inside the site used to
 * carry that parameter. A crawler reading `/why?lang=fr` and following its
 * links landed on bare addresses — which answer a request with no language
 * signal in Hebrew — so every French page was an orphan, reachable only from
 * the sitemap, and every internal link pointed its weight at the Hebrew pages.
 * A person is covered by the `lang` cookie (hooks.server.js sets it from
 * `?lang=`); a crawler keeps no cookies, so the link itself has to say it.
 *
 * `localizeLinks` rewrites the server-rendered HTML once, in hooks, so no
 * component has to remember. `localHref` is the same rule for code that builds
 * an address by hand (a share link, a redirect target).
 */

/** Paths that are not pages, or not this site's public pages. */
const SKIP = /^\/(?:api|_app|\.well-known|og|fonts)\b/;

/**
 * `path` with `lang=xx` added, unless the language is the default (the bare
 * address already is Hebrew), the path is not an internal page, or it already
 * names a language.
 *
 * @param {string} path
 * @param {string | null | undefined} lang
 * @returns {string}
 */
export function localHref(path, lang) {
    if (!lang || lang === 'he') return path;
    if (!path.startsWith('/') || path.startsWith('//') || SKIP.test(path)) return path;
    const hashAt = path.indexOf('#');
    const base = hashAt === -1 ? path : path.slice(0, hashAt);
    const hash = hashAt === -1 ? '' : path.slice(hashAt);
    if (/[?&]lang=/.test(base)) return path;
    // A file (`/cover.png`, `/sitemap.xml`) is not a page in any language.
    if (/\.[a-z0-9]{2,5}$/i.test(base.split('?')[0])) return path;
    return `${base}${base.includes('?') ? '&' : '?'}lang=${lang}${hash}`;
}

/**
 * Every `<a href="/…">` in `html` through `localHref`. Only anchors: a
 * `<link>` or a script's URL is not a link a crawler follows as a page.
 * `&amp;` is the separator inside an attribute that already holds a query.
 *
 * @param {string} html
 * @param {string | null | undefined} lang
 * @returns {string}
 */
export function localizeLinks(html, lang) {
    if (!lang || lang === 'he') return html;
    return html.replace(/(<a\b[^>]*?\shref=")(\/[^"]*)"/g, (_m, head, href) => {
        const out = localHref(href.replaceAll('&amp;', '&'), lang).replaceAll('&', '&amp;');
        return `${head}${out}"`;
    });
}
