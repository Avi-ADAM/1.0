/**
 * The three lines people may add to their declaration: the Hebrew is the shared
 * base's first version word for word, and an approved language does not change
 * without a new version.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FIRST_HE, plainText } from '$lib/amana/base';
import { CODES } from '$lib/i18n/locales.js';
import { DECLARATION_KEYS } from './version.js';
import { WORLDWIDE_LANGS, WORLDWIDE_VERSION, joinsWorldwide } from './worldwide.js';

const textIn = (lang: string): string =>
  JSON.parse(readFileSync(`src/lib/translations/${lang}/declaration.json`, 'utf8')).worldwide.text;
const print = (lang: string) => createHash('sha256').update(textIn(lang)).digest('hex').slice(0, 12);

/** Changed the wording, or approved a language? Move WORLDWIDE_VERSION for the first, then update these. */
const FINGERPRINTS: Record<string, Record<string, string>> = {
  '2026-12-26': { he: '97f0b5e8a1e9' }
};

describe('the worldwide agreement in the declaration', () => {
  it('is the shared base, word for word', () => {
    expect(textIn('he')).toBe(plainText(FIRST_HE).replace('___', '{{name}}').replaceAll('\n', ' '));
  });

  it.each([...CODES])('has the name in it once in %s', (lang) => {
    expect(textIn(lang).match(/\{\{name\}\}/g)).toHaveLength(1);
  });

  it('stays as it was approved', () => {
    expect(Object.fromEntries(WORLDWIDE_LANGS.map((l) => [l, print(l)]))).toEqual(FINGERPRINTS[WORLDWIDE_VERSION]);
  });

  it('is no part of the declaration itself, so it never asks anyone to confirm that again', () => {
    expect(DECLARATION_KEYS.filter((k) => k.startsWith('worldwide'))).toEqual([]);
  });

  it('is joined only in its current version, in a language that has it', () => {
    expect(joinsWorldwide(WORLDWIDE_VERSION, 'he')).toBe(true);
    for (const v of ['', null, undefined, 'on', true, '2020-01-01']) expect(joinsWorldwide(v, 'he')).toBe(false);
    for (const lang of ['en', '', null, undefined, 'xx']) expect(joinsWorldwide(WORLDWIDE_VERSION, lang)).toBe(false);
  });
});
