#!/usr/bin/env node
/**
 * check-locales — the site's languages come from one registry
 * (`src/lib/i18n/locales.js`, docs/inprogress/PLAN_MULTILINGUAL_SEO.md L0).
 *
 * Adding a language used to mean finding ~90 hand-written lists of locale
 * codes; the ones nobody found kept working, silently, in the old set. This
 * fails on what would bring that back:
 *
 *   1. A hand-written list of every locale — a line naming all of the
 *      registry's codes, quoted (`['he', 'en', …]`, `'he' | 'en' | …`) — anywhere
 *      in src/ outside the registry. Derive it: `CODES`, `isLocale`, the
 *      `Locale` type. Tests are skipped (they pin behaviour on purpose).
 *   2. A translations folder that is not a registry code, or a code with no
 *      folder; a namespace file one locale has and another lacks; a key
 *      `en` has that another locale lacks (or the reverse). Top-level keys
 *      starting with `_` (`_review`) are file markers and are not compared.
 *   3. A code missing from the "rikma in every language" table in CLAUDE.md,
 *      which every new language has to fill in.
 *
 * Usage: npm run check:locales
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CODES } from '../src/lib/i18n/locales.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const problems = [];

// ── 1. hand-written lists ────────────────────────────────────────────────
const REGISTRY = 'src/lib/i18n/locales.js';
const SKIP = [/\.test\.[jt]s$/, /\.spec\.[jt]s$/, /[\\/]generated[\\/]/, /[\\/]translations[\\/][a-z]{2}[\\/]/];
const quoted = CODES.map((c) => new RegExp(`['"\`]${c}['"\`]`));

function* walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) yield* walk(p);
        else if (/\.(js|mjs|ts|svelte|html)$/.test(e.name)) yield p;
    }
}

for (const file of walk(path.join(ROOT, 'src'))) {
    const r = rel(file);
    if (r === REGISTRY || SKIP.some((re) => re.test(r))) continue;
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
        if (quoted.every((re) => re.test(line))) {
            problems.push(`${r}:${i + 1} — a hand-written list of every locale; derive it from ${REGISTRY} (CODES / isLocale / Locale)`);
        }
    });
}

// ── 2. translation folders, namespaces, keys ─────────────────────────────
const TDIR = path.join(ROOT, 'src/lib/translations');
const folders = fs
    .readdirSync(TDIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
for (const f of folders) if (!CODES.includes(f)) problems.push(`src/lib/translations/${f}/ — not a code in ${REGISTRY}`);
for (const c of CODES) if (!folders.includes(c)) problems.push(`src/lib/translations/${c}/ — missing for registry code '${c}'`);

/** @returns {Set<string>} every leaf key, dotted */
function keysOf(obj, prefix = '', out = new Set()) {
    for (const [k, v] of Object.entries(obj ?? {})) {
        // `_review`, `_note`, …: a translator's marker on the file, not a key.
        if (!prefix && k.startsWith('_')) continue;
        const key = prefix ? `${prefix}.${k}` : k;
        if (v && typeof v === 'object' && !Array.isArray(v)) keysOf(v, key, out);
        else out.add(key);
    }
    return out;
}

const nsOf = (c) =>
    fs.existsSync(path.join(TDIR, c))
        ? fs.readdirSync(path.join(TDIR, c)).filter((f) => f.endsWith('.json'))
        : [];
const base = nsOf('en');
const MAX_KEYS_SHOWN = 5;
for (const c of CODES) {
    if (c === 'en' || !folders.includes(c)) continue;
    const mine = nsOf(c);
    for (const ns of base) if (!mine.includes(ns)) problems.push(`src/lib/translations/${c}/${ns} — missing (en has it)`);
    for (const ns of mine) if (!base.includes(ns)) problems.push(`src/lib/translations/${c}/${ns} — en has no such namespace`);
    for (const ns of base.filter((n) => mine.includes(n))) {
        const read = (l) => JSON.parse(fs.readFileSync(path.join(TDIR, l, ns), 'utf8'));
        const en = keysOf(read('en'));
        const other = keysOf(read(c));
        const missing = [...en].filter((k) => !other.has(k));
        const extra = [...other].filter((k) => !en.has(k));
        if (missing.length)
            problems.push(`${c}/${ns} — ${missing.length} key(s) en has and ${c} lacks: ${missing.slice(0, MAX_KEYS_SHOWN).join(', ')}${missing.length > MAX_KEYS_SHOWN ? ', …' : ''}`);
        if (extra.length)
            problems.push(`${c}/${ns} — ${extra.length} key(s) only ${c} has: ${extra.slice(0, MAX_KEYS_SHOWN).join(', ')}${extra.length > MAX_KEYS_SHOWN ? ', …' : ''}`);
    }
}

// ── 3. the rikma table in CLAUDE.md ──────────────────────────────────────
const claude = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8');
const header = claude.split('\n').find((l) => /^\|\s*he\s*\|\s*en\s*\|/.test(l));
if (!header) problems.push('CLAUDE.md — the "rikma in every language" table header (| he | en | …) not found');
else {
    const cols = header.split('|').map((s) => s.trim()).filter(Boolean);
    for (const c of CODES) if (!cols.includes(c)) problems.push(`CLAUDE.md — no '${c}' column in the "rikma in every language" table`);
}

if (problems.length) {
    console.error(`check:locales — ${problems.length} problem(s):\n`);
    for (const p of problems) console.error('  ' + p);
    console.error('\nSee docs/HOWTO_ADD_LOCALE.md.');
    process.exit(1);
}
console.log(`check:locales — ${CODES.length} locales, one registry, every namespace and key in step.`);
