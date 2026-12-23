/**
 * Every variable read through `$env/dynamic/*` is declared in `src/env.ts`.
 *
 * SvelteKit 3 leaves an undeclared one out of `env` without a word, so the feature it
 * switches simply stays off in production while its unit tests (which mock `env`) pass.
 */
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { variables } from '../../env';

const SRC = join(process.cwd(), 'src');
const IMPORT = /import\s*\{\s*env(?:\s+as\s+(\w+))?\s*\}\s*from\s*['"]\$env\/dynamic\/(?:private|public)['"]/g;

function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(js|ts|svelte)$/.test(e.name) && !/\.test\.|\.spec\./.test(e.name)) out.push(p);
  }
  return out;
}

/** The variable names one file reads. */
function namesIn(source: string): string[] {
  const aliases = [...source.matchAll(IMPORT)].map((m) => m[1] ?? 'env');
  // A helper that is handed the whole `env` reads it under its parameter's name.
  if (/\benv: Record<string, string \| undefined>\)/.test(source)) aliases.push('env');
  const names: string[] = [];
  for (const alias of new Set(aliases)) {
    for (const m of source.matchAll(new RegExp(`(?<![\\w$.])${alias}\\??\\.([A-Za-z_]\\w*)`, 'g'))) names.push(m[1]);
    // `env[a]`: the names are the capitalised strings of that file.
    if (new RegExp(`(?<![\\w$.])${alias}\\[`).test(source)) {
      for (const m of source.matchAll(/['"]([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+)['"]/g)) names.push(m[1]);
    }
  }
  return names;
}

describe('src/env.ts', () => {
  const read = walk(SRC).flatMap((f) => namesIn(readFileSync(f, 'utf8')).map((name) => ({ name, file: relative(SRC, f) })));

  it('declares every variable the code reads', () => {
    expect(read.length).toBeGreaterThan(200); // the scan itself still finds the readers
    expect(read.filter((r) => !(r.name in variables)).map((r) => `${r.name} (${r.file})`)).toEqual([]);
  });

  it('declares nothing the code stopped reading', () => {
    const used = new Set(read.map((r) => r.name));
    expect(Object.keys(variables).filter((name) => !used.has(name))).toEqual([]);
  });

  it('sends only PUBLIC_* names to the browser', () => {
    const sent = Object.entries(variables).filter(([, v]) => v.public).map(([name]) => name);
    expect(sent.filter((name) => !name.startsWith('PUBLIC_'))).toEqual([]);
  });
});
