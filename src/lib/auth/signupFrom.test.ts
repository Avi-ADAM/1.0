import { describe, expect, it } from 'vitest';
import { signupFromOf } from './signupFrom.js';

describe('signupFromOf', () => {
  it('sends a track page to its onboarding branch', () => {
    expect(signupFromOf('/freelance')).toEqual({ track: 'provider', landing: '/onboard/provider' });
    expect(signupFromOf('/join')).toEqual({ track: 'provider', landing: '/onboard/provider' });
    expect(signupFromOf('/vision')).toEqual({ track: 'founder', landing: '/onboard/business' });
    expect(signupFromOf('/shop')).toEqual({ track: 'business', landing: '/onboard/business' });
  });

  it('ignores a trailing slash, a query and a hash on a track page', () => {
    expect(signupFromOf('/partnership/?utm=x#top')?.track).toBe('founder');
  });

  it('returns to a public page, keeping its query', () => {
    expect(signupFromOf('/project/1?lang=en')).toEqual({ track: 'return', landing: '/project/1?lang=en' });
    expect(signupFromOf('/project/1/join')).toEqual({ track: 'return', landing: '/project/1/join' });
    expect(signupFromOf('/availiableResorce/66')).toEqual({ track: 'return', landing: '/availiableResorce/66' });
    // Whoever joined for a plugin comes back to it, to add it.
    expect(signupFromOf('/plugins/promo')).toEqual({ track: 'return', landing: '/plugins/promo' });
  });

  it('opens an open mission on its application for the new member (joined=1)', () => {
    expect(signupFromOf('/availableMission/291')).toEqual({ track: 'return', landing: '/availableMission/291?joined=1' });
    expect(signupFromOf('/availableMission/291?lang=en#apply')).toEqual({
      track: 'return',
      landing: '/availableMission/291?lang=en&joined=1#apply'
    });
    expect(signupFromOf('availableMission/7')?.landing).toBe('/availableMission/7?joined=1');
  });

  it('accepts the older form without a leading slash', () => {
    expect(signupFromOf('gift/12')).toEqual({ track: 'return', landing: '/gift/12' });
  });

  it('refuses urls, protocol-relative and backslash tricks', () => {
    expect(signupFromOf('https://evil.example/project/1')).toBeNull();
    expect(signupFromOf('//evil.example/project/1')).toBeNull();
    expect(signupFromOf('/\\evil.example')).toBeNull();
    expect(signupFromOf('javascript:alert(1)')).toBeNull();
  });

  it('leaves everything else to the ordinary onboarding', () => {
    expect(signupFromOf(undefined)).toBeNull();
    expect(signupFromOf('')).toBeNull();
    expect(signupFromOf('/')).toBeNull();
    expect(signupFromOf('main')).toBeNull();
    expect(signupFromOf('/lev/3')).toBeNull();
    expect(signupFromOf('/project/')).toBeNull();
    expect(signupFromOf('/joinery')).toBeNull();
  });
});
