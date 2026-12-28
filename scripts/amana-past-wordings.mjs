#!/usr/bin/env node
/**
 * Bring the Amana's earlier wordings in as open offers on /he/base
 * (docs/inprogress/PLAN_AMANA_BASE.md §8). The list: src/lib/amana/pastWordings.json.
 *
 *   node scripts/amana-past-wordings.mjs            # dry run: shows what is missing, writes nothing
 *   node scripts/amana-past-wordings.mjs --apply    # writes what is missing
 *
 * Safe to run again. Each row has a key of its own, unique in the database, and a
 * row that is there is never touched: not its words, and not a state someone gave
 * it in the Strapi admin since. They start with no answers, like any offer.
 *
 * Needs Strapi with `key`, `origin` and `source` on amana-proposal, and version 1
 * of the base (the first visit to the page writes it).
 *
 * Reads STRAPI_URL, ADMINMONTHER and STRAPI_GATE_KEY from the environment, falling
 * back to `.env` in the working directory. STRAPI_URL says which Strapi: the
 * default is a local one. Node 22.18 or later (it reads base.ts as it is).
 */
import fs from 'node:fs';
import path from 'node:path';
import { plainText, readOffer } from '../src/lib/amana/base.ts';

const file = path.join(process.cwd(), '.env');
const fileEnv = Object.fromEntries(
  (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '')
    .split(/\r?\n/)
    .map((l) => /^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*(.*?)\s*$/.exec(l))
    .filter(Boolean)
    .map((m) => [m[1], m[2].replace(/^(["'])(.*)\1$/, '$2')])
);
const cfg = (name, fallback = '') => process.env[name] ?? fileEnv[name] ?? fallback;
const secret = (name) => cfg(name).replace(/\s+/g, '').replace(new RegExp(`^${name}=`), '');

const URL_ = cfg('STRAPI_URL', 'http://127.0.0.1:1337').replace(/\/+$/, '');
const TOKEN = secret('ADMINMONTHER');
const GATE = secret('STRAPI_GATE_KEY');
const APPLY = process.argv.includes('--apply');

const stop = (why) => {
  console.error(`\n✖ ${why}`);
  process.exit(1);
};
if (!TOKEN) stop('ADMINMONTHER is not set (env or .env)');

async function gql(query, variables) {
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` };
  if (GATE) headers['x-strapi-gate'] = GATE;
  const res = await fetch(`${URL_}/graphql`, { method: 'POST', headers, body: JSON.stringify({ query, variables }) }).catch((e) => stop(`${URL_} does not answer: ${e.cause?.code ?? e.message}`));
  const body = await res.json().catch(() => null);
  if (!body?.data || body.errors?.length) {
    const why = body?.errors?.map((e) => e.message).join('; ') ?? `HTTP ${res.status}`;
    if (/Cannot query field|is not defined by type/.test(why)) stop(`This Strapi does not have the new fields yet. Deploy it first. (${why})`);
    if (/Forbidden/i.test(why)) stop(`The token may not do this. (${why})`);
    throw new Error(why);
  }
  return body.data;
}

const { version, lang, offers } = JSON.parse(fs.readFileSync(new URL('../src/lib/amana/pastWordings.json', import.meta.url), 'utf8'));
console.log(`${APPLY ? 'APPLY' : 'DRY RUN'} · ${URL_} · version ${version}, ${lang}\n`);

const now = await gql(
  `query ($version: String!, $lang: String!) {
    amanaTexts(filters: { lang: { eq: $lang }, state: { eq: "current" }, version: { key: { eq: $version }, state: { eq: "current" } } }, sort: "id:desc", pagination: { limit: 1 }) {
      data { attributes { parts version { data { id attributes { intentions(pagination: { limit: 20 }) { data { id attributes { key } } } } } } } }
    }
  }`,
  { version, lang }
);
const text = now.amanaTexts.data[0]?.attributes;
if (!text) stop(`No current text of version ${version} in "${lang}". Open the page once, and run this again.`);
const at = text.version.data;
const points = Object.fromEntries(at.attributes.intentions.data.map((p) => [p.attributes.key, p.id]));

const keyOf = (o) => `draft:${version}:${lang}:${o.slug}`;
const there = async (keys) =>
  new Map(
    (
      await gql(`query ($keys: [String]) { amanaProposals(filters: { key: { in: $keys } }, pagination: { limit: 100 }) { data { attributes { key state } } } }`, { keys })
    ).amanaProposals.data.map((r) => [r.attributes.key, r.attributes.state])
  );
const have = await there(offers.map(keyOf));

let added = 0;
let bad = 0;
// One at a time and in order: the page shows them in the order they were written.
for (const o of offers) {
  const key = keyOf(o);
  const o2 = readOffer(o, text.parts);
  if (have.has(key)) console.log(`  =  ${o.slug}  there already (${have.get(key)})`);
  else if (!o2 || o2.point !== o.point || !points[o.point]) {
    bad++;
    console.log(`  ✖  ${o.slug}  does not fit the text as it is now`);
  } else if (!APPLY) {
    added++;
    console.log(`  +  ${o.slug}  ${o.words}`);
  } else {
    try {
      await gql(`mutation ($data: AmanaProposalInput!) { createAmanaProposal(data: $data) { data { id } } }`, {
        data: {
          key, kind: o2.kind, base: at.id, intention: points[o.point], part: o2.part, words: o2.words, lang,
          sameMeaning: o.sameMeaning === true, state: 'open', origin: 'draft', source: o.source
        }
      });
      added++;
      console.log(`  ✔  ${o.slug}  ${o.words}`);
    } catch (e) {
      // Another run may have written it a moment ago: the database refuses the second.
      if (!(await there([key])).size) throw e;
      console.log(`  =  ${o.slug}  there already`);
    }
  }
}
console.log(`\nThe text they are offered on:\n${plainText(text.parts)}\n\n${added} ${APPLY ? 'added' : 'to add'}, ${have.size} there already${bad ? `, ${bad} that do not fit` : ''}.`);
if (!APPLY && added) console.log('Nothing was written. Run again with --apply.');
if (bad) process.exitCode = 1;
