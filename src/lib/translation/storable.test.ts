import { describe, expect, it } from 'vitest';
import {
  Enum_Texttranslation_Srclang,
  Enum_Texttranslation_Tgtlang,
  Enum_Userspermissionsuser_Lang
} from '../../generated/graphql';
import { LOCALES } from '$lib/translations/routes.js';
import { CACHE_LOCALES, PROFILE_LANGS, isCacheLocale, profileLangFor } from './storable.js';

const sorted = (xs: readonly string[]) => [...xs].sort();

describe('what Strapi can store', () => {
  it('the cache locales are exactly the srcLang and tgtLang enums', () => {
    expect(sorted(CACHE_LOCALES)).toEqual(sorted(Object.values(Enum_Texttranslation_Tgtlang)));
    expect(sorted(CACHE_LOCALES)).toEqual(sorted(Object.values(Enum_Texttranslation_Srclang)));
  });

  it('the profile languages are the User.lang enum members the site renders', () => {
    const rendered = Object.values(Enum_Userspermissionsuser_Lang).filter((l) =>
      (LOCALES as string[]).includes(l)
    );
    expect(sorted(PROFILE_LANGS)).toEqual(sorted(rendered));
  });

  it('never claims a locale the site does not render', () => {
    for (const l of CACHE_LOCALES) expect(LOCALES).toContain(l);
    for (const l of PROFILE_LANGS) expect(LOCALES).toContain(l);
    expect(isCacheLocale('fr')).toBe(true);
    expect(isCacheLocale('de')).toBe(false);
  });
});

describe('profileLangFor', () => {
  it('reads the saved language when the device shows one the profile can hold', () => {
    expect(profileLangFor('he', 'en')).toBe('he');
    expect(profileLangFor('ru', 'ru')).toBe('ru');
    expect(profileLangFor(null, 'en')).toBeNull();
  });

  it('reads zh like any other language, now that User.lang holds it', () => {
    expect(profileLangFor('he', 'zh')).toBe('he');
    expect(profileLangFor('zh', 'en')).toBe('zh');
    expect(profileLangFor(null, 'zh')).toBeNull();
  });

  it('reads fr like any other language', () => {
    expect(profileLangFor('he', 'fr')).toBe('he');
    expect(profileLangFor('fr', 'en')).toBe('fr');
  });

  it('reads hi like any other language', () => {
    expect(profileLangFor('he', 'hi')).toBe('he');
    expect(profileLangFor('hi', 'en')).toBe('hi');
    expect(isCacheLocale('hi')).toBe(true);
  });

  it('reads ja like any other language', () => {
    expect(profileLangFor('he', 'ja')).toBe('he');
    expect(profileLangFor('ja', 'en')).toBe('ja');
    expect(isCacheLocale('ja')).toBe(true);
  });

  it('does not take a value that is not a site locale', () => {
    expect(profileLangFor('en', undefined)).toBe('en');
    expect(profileLangFor('en', 'de')).toBe('en');
  });
});
