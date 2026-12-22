#!/usr/bin/env node
/**
 * check-no-veto — stop a new "no" that closes someone else's proposal.
 *
 * The platform has no absolute "no" (CLAUDE.md §"Consent & decisions",
 * docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md §1.4 / N0). A member answers what
 * needs their consent with approve · chat · counter-proposal. The only "no"
 * that stays is a *sovereign* one — giving up the speaker's own commitment
 * (declineOpenMission, withdrawCandidacy, declineWishOffer, …).
 *
 * Two tripwires, both against a baseline so only *new* vetoes fail:
 *
 *   1. A literal `what: false` written in src/ (a vote object). Each file that
 *      already has one is in WHAT_FALSE with its count and why it is there:
 *      either an objection held against one round only (a counter sits next to
 *      it), or a known debt with the plan step that removes it. A file not in
 *      the list, or a count above the baseline, fails. Comment lines, tests and
 *      the consent test vectors are skipped. A deliberate new one carries
 *      `veto-ok: <why>` on the same line or the line above.
 *
 *   2. An action config named reject* / decline* / veto* / deny* / refuse*.
 *      It must be either SOVEREIGN (the speaker's own commitment) or DEBT (a
 *      veto over someone else, with the step that turns it into a counter).
 *
 * Both lists also fail when an entry no longer matches anything, so paying off
 * a debt means deleting its line here — the list only ever shrinks.
 *
 * Usage: npm run check:no-veto
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOTS = ['src/lib', 'src/routes'];
const SKIP = [/\.test\.[jt]s$/, /\.spec\.[jt]s$/, /[\\/]consent[\\/]vectors[\\/]/];
const CONFIGS = 'src/lib/server/actions/configs';

/** file → [count, why]. Round objections are fine; the rest are debts. */
const WHAT_FALSE = {
    // Objection to the standing round only; the counter (nego) button sits beside it.
    'src/lib/components/lev/pandingMesima.svelte': [1, 'round objection (voteOnPendm), negoM beside it'],
    'src/lib/components/lev/pmas.svelte': [1, 'round objection (voteOnPmash), negoM beside it'],
    'src/lib/components/lev/weget.svelte': [1, 'round objection (voteOnMaap), counter beside it'],
    'src/lib/components/lev/reqtom.svelte': [2, 'round objection (voteOnAskm), request stays open'],
    'src/lib/server/fulfillment/consent.ts': [1, 'asked party pauses a fulfillment round'],
    // Not a vote at all.
    'src/routes/(reg)/moach/[projectId]/sales/manage/promotions/+page.svelte': [2, 'wizard step named "what"'],
    // Debts.
    'src/lib/server/actions/configs/declineAskmRequest.ts': [1, 'N5: outsider "no", only while no member backed it ($lib/nego/outsiderNo)']
};

/** The speaker gives up their own commitment. Allowed for good. */
const SOVEREIGN = new Set([
    'declineOpenMission',
    'declineWishOffer',
    // A candidate turning down a need the matcher suggested for their own
    // resource (mashsuggest) — "not for me", not a veto on anyone.
    'declineSpForMashaabim'
]);

/** A veto over someone else's proposal, kept until its step lands. */
const DEBT = {
    // N5: these answer someone from outside the rikma whom no member backs yet.
    // A counter sits beside each (quote with price/quantity/dates; counterOnAsk;
    // counterOnAskm); whether the outsider-only "no" stays is still open.
    // N5 stage B: an outsider's proposal may be declined only while no member backed it
    // ($lib/nego/outsiderNo, refused server-side with CONFLICT after the first backing).
    rejectSheirutpend: 'N5: counter = quoteSheirutpend; "no" only while no member backed it',
    declineMissionRequest: 'N5: counter = counterOnAsk; "no" only while no member backed it (rikma of one)',
    declineAskmRequest: 'N5: counter = counterOnAskm; "no" only while no member backed it (rikma of one)',
    rejectRatsonProposal: 'N5: hideRatsonProposal replaces it — verify no UI calls it, then delete'
};

const VETO_NAME = /^(reject|decline|veto|deny|refuse)[A-Z]/;
// `(?<![.\w])` keeps a ternary tail (`? vote.what : false`) out of it.
const WHAT_FALSE_RE = /(?<![.\w])what\s*:\s*false\b/;
const OK = /veto-ok\b/;

const problems = [];
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

function walk(dir, out) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, out);
        else if (/\.(svelte|[jt]s)$/.test(e.name) && !SKIP.some((r) => r.test(p))) out.push(p);
    }
    return out;
}

function isComment(line) {
    const t = line.trim();
    return t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || t.startsWith('<!--');
}

// 1. literal what:false
const seen = {};
for (const root of ROOTS) {
    for (const file of walk(path.join(ROOT, root), [])) {
        const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
        lines.forEach((line, i) => {
            if (!WHAT_FALSE_RE.test(line) || isComment(line)) return;
            if (OK.test(line) || OK.test(lines[i - 1] ?? '')) return;
            const r = rel(file);
            (seen[r] ??= []).push(i + 1);
        });
    }
}
for (const [file, at] of Object.entries(seen)) {
    const base = WHAT_FALSE[file];
    if (!base) {
        problems.push(`${file}:${at[0]}  new \`what: false\` — answer with a counter round, not a veto (or mark \`veto-ok: <why>\` if it is the speaker's own commitment)`);
    } else if (at.length > base[0]) {
        problems.push(`${file}:${at.join(',')}  ${at.length} \`what: false\` (baseline ${base[0]}: ${base[1]}) — a new one was added`);
    } else if (at.length < base[0]) {
        problems.push(`${file}  baseline says ${base[0]} \`what: false\`, found ${at.length} — lower the count in WHAT_FALSE`);
    }
}
for (const file of Object.keys(WHAT_FALSE)) {
    if (!seen[file]) problems.push(`${file}  no \`what: false\` left — delete its WHAT_FALSE entry`);
}

// 2. veto-named actions
const actions = fs
    .readdirSync(path.join(ROOT, CONFIGS))
    .filter((f) => /\.ts$/.test(f) && !/\.test\.ts$/.test(f))
    .map((f) => f.replace(/\.ts$/, ''));
for (const name of actions) {
    if (!VETO_NAME.test(name)) continue;
    if (SOVEREIGN.has(name) || name in DEBT) continue;
    problems.push(`${CONFIGS}/${name}.ts  new veto action — a "no" is allowed only on the speaker's own commitment (add to SOVEREIGN) — otherwise make it a counter`);
}
for (const name of [...SOVEREIGN, ...Object.keys(DEBT)]) {
    if (!actions.includes(name)) problems.push(`${name}  no longer exists — delete it from ${SOVEREIGN.has(name) ? 'SOVEREIGN' : 'DEBT'}`);
}

if (problems.length) {
    console.error(`check:no-veto — ${problems.length} problem(s):\n`);
    for (const p of problems) console.error('  ' + p);
    console.error('\nSee docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md §1.4.');
    process.exit(1);
}
const debts = Object.keys(DEBT).length + Object.values(WHAT_FALSE).filter(([, w]) => w.startsWith('DEBT')).length;
console.log(`check:no-veto — ok (${debts} known debts left)`);
