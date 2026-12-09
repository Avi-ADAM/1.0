import { describe, expect, it } from 'vitest';
import { homeRedirectFor } from './homeRedirect.js';

describe('homeRedirectFor', () => {
  it('sends a signed-in member on a bare / to their home', () => {
    expect(homeRedirectFor({ loggedIn: true, search: '' }, '/hub')).toBe('/hub');
    expect(homeRedirectFor({ loggedIn: true, search: '?' }, '/concierge')).toBe('/concierge');
  });

  it('renders the public page for a guest (and so for every crawler)', () => {
    expect(homeRedirectFor({ loggedIn: false, search: '' }, '/hub')).toBeNull();
  });

  it('keeps the page whenever a query string asks for it', () => {
    expect(homeRedirectFor({ loggedIn: true, search: '?home=1' }, '/hub')).toBeNull();
    expect(homeRedirectFor({ loggedIn: true, search: '?from=%2Fproject%2F5' }, '/hub')).toBeNull();
  });
});
