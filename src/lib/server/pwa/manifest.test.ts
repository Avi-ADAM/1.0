import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CODES } from '$lib/i18n/locales.js';
import { buildManifest, manifestHref } from './manifest';

const ROOT = process.cwd();

/** Every address with a page of its own, route groups removed: `(reg)/lev` → `/lev`. */
function pages(dir = join(ROOT, 'src/routes'), at = ''): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return pages(join(dir, e.name), /^\(.*\)$/.test(e.name) ? at : `${at}/${e.name}`);
    return e.name === '+page.svelte' ? [at || '/'] : [];
  });
}

/** Pixel size of a PNG or JPEG, read from its own header. */
function pixels(file: string): string {
  const b = readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504e47) return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`;
  for (let i = 2; i < b.length; i += 2 + b.readUInt16BE(i + 2)) {
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) {
      return `${b.readUInt16BE(i + 7)}x${b.readUInt16BE(i + 5)}`;
    }
  }
  throw new Error(`no size in ${file}`);
}

describe('the web app manifest', () => {
  const known = pages();

  it.each([...CODES])('%s: every shortcut opens a page that exists', (lang) => {
    const m = buildManifest(lang);
    expect(m.shortcuts.length).toBeGreaterThan(0);
    for (const s of m.shortcuts) {
      expect(known, `${s.name} → ${s.url}`).toContain(s.url.split('?')[0]);
    }
  });

  it.each([...CODES])('%s: every picture is in static/, at the size declared for it', (lang) => {
    const m = buildManifest(lang);
    for (const i of [...m.icons, ...m.screenshots, ...m.shortcuts.flatMap((s) => s.icons)]) {
      const file = join(ROOT, 'static', i.src);
      expect(existsSync(file), i.src).toBe(true);
      if (i.sizes !== 'any') expect(pixels(file), i.src).toBe(i.sizes);
    }
  });

  it('screenshots are ones Chrome accepts, for a phone and for a computer', () => {
    const { screenshots } = buildManifest('he');
    for (const form of ['narrow', 'wide']) {
      expect(screenshots.filter((s) => s.form_factor === form).length).toBeGreaterThan(0);
    }
    for (const s of screenshots) {
      const [w, h] = s.sizes.split('x').map(Number);
      expect(Math.min(w, h)).toBeGreaterThanOrEqual(320);
      expect(Math.max(w, h)).toBeLessThanOrEqual(3840);
      expect(Math.max(w, h) / Math.min(w, h)).toBeLessThanOrEqual(2.3);
    }
  });

  it('keeps the identity already-installed apps were installed under', () => {
    // Changing an id orphans every installed copy: the browser takes it for another app.
    for (const lang of CODES) expect(buildManifest(lang).id).toBe(lang === 'he' ? '/he' : '/en');
  });

  it('has an address per language', () => {
    expect(manifestHref('fr')).toBe('/manifest-fr.webmanifest');
  });
});
