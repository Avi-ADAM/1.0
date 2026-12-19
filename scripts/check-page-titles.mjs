#!/usr/bin/env node
/**
 * check-page-titles — does every public page have a title of its own, in
 * every language? (docs/inprogress/PLAN_MULTILINGUAL_SEO.md, S0.6)
 *
 * A page that declares no <title> inherits the homepage's (hooks.server.js
 * fills `%seoFallback%`), so in search results it reads as a second homepage —
 * in each of the site's languages. Which pages do so cannot be read off the
 * source (titles come from layouts, shared components and `svead`), so this
 * asks a running site: every static page of its sitemap, in every locale.
 *
 * Reports, per locale:
 *   - fallback   — the page's title is the homepage's;
 *   - untranslated — a non-Hebrew variant shows the Hebrew title;
 *   - duplicate  — two different pages share one title.
 *
 * Usage:
 *   npm run check:titles                         # against https://www.1lev1.com
 *   npm run check:titles -- http://localhost:5173
 * Exit code 1 when anything is found, so it can gate a deploy later; today it
 * is a report.
 */
import { CODES } from '../src/lib/i18n/locales.js';

const BASE = (process.argv[2] ?? 'https://www.1lev1.com').replace(/\/$/, '');
const CONCURRENCY = 6;

const decode = (s) =>
    s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();

async function titleOf(path, lang) {
    const url = `${BASE}${path}${lang === 'he' ? '' : `${path.includes('?') ? '&' : '?'}lang=${lang}`}`;
    try {
        const res = await fetch(url, { redirect: 'follow', headers: {
                'user-agent': 'check-page-titles',
                // Node's fetch sends `Accept-Language: *`, which the site answers
                // in English; the bare address must be read as a crawler sees it.
                'accept-language': 'he'
            } });
        if (res.status !== 200) return { url, status: res.status, title: null };
        const html = await res.text();
        const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
        return { url, status: 200, title: m ? decode(m[1]) : '' };
    } catch (e) {
        return { url, status: 'error', title: null };
    }
}

async function pool(items, fn) {
    const out = new Array(items.length);
    let i = 0;
    await Promise.all(
        Array.from({ length: CONCURRENCY }, async () => {
            while (i < items.length) {
                const n = i++;
                out[n] = await fn(items[n]);
            }
        })
    );
    return out;
}

const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
// Static pages only: the live objects (wishes, missions…) carry no alternates
// and their titles are what members wrote.
const paths = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)]
    .filter(([, body]) => body.includes('hreflang'))
    .map(([, body]) => new URL(/<loc>([^<]+)<\/loc>/.exec(body)[1]).pathname)
    // An older deploy listed the live objects with alternates too.
    .filter((p) => !/\/\d+$/.test(p));

const jobs = CODES.flatMap((lang) => paths.map((path) => ({ lang, path })));
const results = await pool(jobs, async (j) => ({ ...j, ...(await titleOf(j.path, j.lang)) }));

const at = (lang, path) => results.find((r) => r.lang === lang && r.path === path);
const findings = [];
for (const lang of CODES) {
    const home = at(lang, '/')?.title;
    const seen = new Map();
    for (const path of paths) {
        const r = at(lang, path);
        if (r.status !== 200) {
            findings.push(`${lang} ${path} — HTTP ${r.status}`);
            continue;
        }
        if (!r.title) findings.push(`${lang} ${path} — no <title>`);
        else if (path !== '/' && r.title === home) findings.push(`${lang} ${path} — fallback: the homepage's title`);
        else if (lang !== 'he' && r.title === at('he', path)?.title) findings.push(`${lang} ${path} — untranslated: the Hebrew title`);
        if (r.title && path !== '/') {
            if (seen.has(r.title) && r.title !== home) findings.push(`${lang} ${path} — duplicate of ${seen.get(r.title)}: "${r.title}"`);
            else seen.set(r.title, path);
        }
    }
}

console.log(`check:titles — ${paths.length} pages × ${CODES.length} locales against ${BASE}`);
if (findings.length) {
    console.log(`\n${findings.length} finding(s):`);
    for (const f of findings) console.log('  ' + f);
    process.exit(1);
}
console.log('every page has its own title in every language.');
