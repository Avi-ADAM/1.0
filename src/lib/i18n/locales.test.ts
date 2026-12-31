import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { CODES, LOCALE_INFO, RTL_CODES, isLocale, ogLocaleOf } from './locales.js';

describe('the locale registry', () => {
  it('has one row per code and nothing else', () => {
    expect(Object.keys(LOCALE_INFO).sort()).toEqual([...CODES].sort());
  });

  it('every code has a translations folder, and every folder is a code', () => {
    const dirs = readdirSync('src/lib/translations', { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
    expect(dirs).toEqual([...CODES].sort());
  });

  it('derives direction, og:locale and membership', () => {
    expect([...RTL_CODES].sort()).toEqual(['ar', 'he']);
    expect(ogLocaleOf('fr')).toBe('fr_FR');
    expect(ogLocaleOf('hi')).toBe('hi_IN');
    expect(ogLocaleOf('ja')).toBe('ja_JP');
    expect(isLocale('zh')).toBe(true);
    expect(isLocale('de')).toBe(false);
  });
});
