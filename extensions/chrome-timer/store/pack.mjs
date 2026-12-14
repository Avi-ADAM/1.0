// Builds the Chrome Web Store upload: dist/1lev1-timer-<version>.zip, holding
// only what the extension runs (no README, no store/ folder), with the
// manifest at the zip's root and forward-slash paths.
//
//   node extensions/chrome-timer/store/pack.mjs
//
// It refuses to pack when a locale is missing a key that `en` has, or a file
// the manifest names is missing, since the store would reject either.
import { zipSync } from 'fflate';
import { readFile, readdir, writeFile, mkdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const EXT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DIST = path.join(EXT, 'dist');
const SKIP = new Set(['store', 'dist', 'README.md', '.DS_Store', 'Thumbs.db']);

async function walk(dir, rel = '') {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name) || e.name.startsWith('.')) continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...(await walk(path.join(dir, e.name), r)));
    else out.push(r);
  }
  return out;
}

const fail = (msg) => {
  console.error(`pack: ${msg}`);
  process.exit(1);
};

const manifest = JSON.parse(await readFile(path.join(EXT, 'manifest.json'), 'utf8'));
const files = await walk(EXT);

// Every file the manifest points at is in the package.
const named = [
  ...Object.values(manifest.icons ?? {}),
  ...Object.values(manifest.action?.default_icon ?? {}),
  manifest.action?.default_popup,
  manifest.background?.service_worker,
  manifest.options_page
].filter(Boolean);
for (const f of named) if (!files.includes(f)) fail(`manifest names ${f}, which is missing`);

// Every locale has exactly the keys `en` has, and the store limits hold.
const en = JSON.parse(await readFile(path.join(EXT, '_locales', 'en', 'messages.json'), 'utf8'));
for (const loc of await readdir(path.join(EXT, '_locales'))) {
  const m = JSON.parse(await readFile(path.join(EXT, '_locales', loc, 'messages.json'), 'utf8'));
  const missing = Object.keys(en).filter((k) => !(k in m));
  const extra = Object.keys(m).filter((k) => !(k in en));
  if (missing.length || extra.length) fail(`_locales/${loc}: missing [${missing}] extra [${extra}]`);
  if (m.extName.message.length > 75) fail(`_locales/${loc}: extName over 75 characters`);
  if (m.extDescription.message.length > 132) fail(`_locales/${loc}: extDescription over 132 characters`);
}

const entries = {};
for (const f of files.sort()) entries[f] = [await readFile(path.join(EXT, f)), { level: 9 }];
const zip = zipSync(entries);

await mkdir(DIST, { recursive: true });
const out = path.join(DIST, `1lev1-timer-${manifest.version}.zip`);
await writeFile(out, zip);
console.log(`${path.relative(process.cwd(), out)}  ${files.length} files, ${((await stat(out)).size / 1024).toFixed(1)} KB`);
for (const f of files) console.log(`  ${f}`);
