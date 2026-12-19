import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE, canonicalFor } from './shareMeta.js';

/**
 * The bare host answers every request with a 308 to `www`, so an address we
 * declare to a search engine must already be the `www` one. A canonical typed
 * into a page as a literal also drops `?lang=`, which tells Google that every
 * language variant is a copy of the Hebrew page; hooks.server.js writes the
 * right one for any page that declares none.
 */
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]
  );

const pages = walk('src/routes').filter((f) => f.endsWith('.svelte'));
const read = (f: string) => readFileSync(f, 'utf8');

describe('the public address of the site', () => {
  it('is the www host, with the language kept', () => {
    expect(SITE).toBe('https://www.1lev1.com');
    expect(canonicalFor('/why', 'es')).toBe('https://www.1lev1.com/why?lang=es');
  });

  it('is never written without www where a crawler reads it', () => {
    const files = [
      ...pages,
      'src/app.html',
      'src/hooks.server.js',
      'src/routes/sitemap.xml/+server.js',
      'static/robots.txt',
      'static/llms.txt'
    ];
    expect(files.filter((f) => read(f).includes('https://1lev1.com'))).toEqual([]);
  });

  it('is never a literal canonical in a page', () => {
    // /terms is one English document with no language variants (ugcIndex.js).
    const literal = pages.filter((f) => /rel="canonical"\s+href="/.test(read(f)));
    expect(literal.map((f) => f.replaceAll('\\', '/'))).toEqual(['src/routes/terms/+page.svelte']);
  });
});
