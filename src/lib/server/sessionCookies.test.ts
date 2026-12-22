// The page reads `id` to know whose key signs. A session that lost it stays
// signed in on the server and signs nothing in the browser.

import { describe, it, expect, vi } from 'vitest';
import { restoreIdCookie } from './sessionCookies.js';

function jar(id?: string) {
  return { get: vi.fn(() => id), set: vi.fn(), delete: vi.fn() } as any;
}
const PROD = new URL('https://www.1lev1.com/lev');

describe('restoreIdCookie', () => {
  it('leaves a right cookie alone', () => {
    const c = jar('7');
    expect(restoreIdCookie(c, PROD, 7)).toBe(false);
    expect(c.set).not.toHaveBeenCalled();
    expect(c.delete).not.toHaveBeenCalled();
  });

  it('puts back a missing one, and corrects one that names someone else', () => {
    for (const id of [undefined, '8']) {
      const c = jar(id);
      expect(restoreIdCookie(c, PROD, '7')).toBe(true);
      expect(c.set).toHaveBeenCalledWith('id', '7', expect.objectContaining({ httpOnly: false, path: '/', domain: '.1lev1.com' }));
      // never a delete on the scope just set: it would wipe the cookie
      for (const [, scope] of c.delete.mock.calls) expect(scope.domain ?? '').not.toMatch(/^\.?1lev1\.com$/);
    }
  });

  it('is host-only outside our domain', () => {
    const c = jar();
    restoreIdCookie(c, new URL('http://localhost:5173/lev'), '7');
    expect(c.set.mock.calls[0][2].domain).toBeUndefined();
  });
});
