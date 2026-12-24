import { describe, expect, it } from 'vitest';
import { SIGNUP_COUNTRIES, countryFromTyped, countryIdsOf } from './signupCountries.js';

describe('countryIdsOf', () => {
  it('reads English (any case), Hebrew and ids; drops what it does not know', () => {
    expect(countryIdsOf(['israel', 'ארצות הברית של אמריקה', 'Mars', 104, ' 230 '])).toEqual([104, 230]);
  });

  it('the list the agreement offers is intact', () => {
    expect(SIGNUP_COUNTRIES.length).toBeGreaterThan(200);
    expect(SIGNUP_COUNTRIES[0]).toEqual({ value: 104, label: 'Israel', heb: 'ישראל' });
  });
});

describe('countryFromTyped', () => {
  it('takes a whole name in any of the languages the list holds', () => {
    expect(countryFromTyped('ישראל')?.value).toBe(104);
    expect(countryFromTyped('  israel ')?.value).toBe(104);
  });

  it('takes the start of a name when only one country starts that way', () => {
    expect(countryFromTyped('ישר')?.value).toBe(104);
    expect(countryFromTyped('isr')?.value).toBe(104);
  });

  it('makes no guess when the text fits more than one country, or is too short', () => {
    expect(countryFromTyped('united')).toBeNull();
    expect(countryFromTyped('a')).toBeNull();
    expect(countryFromTyped('')).toBeNull();
    expect(countryFromTyped('Atlantis')).toBeNull();
  });
});
