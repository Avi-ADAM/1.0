import { describe, expect, it } from 'vitest';
import { guestLoginPath } from './memberRoutes.js';

describe('guestLoginPath', () => {
  it('sends a guest on a members-only page to sign in, with a way back', () => {
    expect(guestLoginPath({ routeId: '/(reg)/me/offerings', tok: false, pathname: '/me/offerings' })).toBe(
      '/login?from=/me/offerings'
    );
  });

  it('leaves a signed-in member alone, also when the identity check did not answer', () => {
    expect(guestLoginPath({ routeId: '/(reg)/me', tok: 'jwt', pathname: '/me' })).toBeNull();
  });

  it('leaves public pages, endpoints and unknown addresses alone', () => {
    for (const routeId of ['/(regandnon)/project/[id=integer]', '/login', '/api/send', '/registry', null, undefined]) {
      expect(guestLoginPath({ routeId, tok: false, pathname: '/x' })).toBeNull();
    }
  });
});
