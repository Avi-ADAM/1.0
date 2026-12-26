import { beforeEach, describe, expect, it } from 'vitest';
import { parkDraft, shortWayBack, unparkedPath } from './parkedDraft';

const long = `/me?action=createproduct&draft=d1.${'aB-_'.repeat(1200)}`;

describe('a draft on its way through Google', () => {
  beforeEach(() => sessionStorage.clear());

  it('comes back whole after a sign-in whose cookie could not hold it', () => {
    parkDraft(long);
    const way = shortWayBack(long);
    expect(way).toBe('/me?action=createproduct&draft=parked');
    expect(unparkedPath(new URL(way, 'https://1lev1.com'))).toBe(long);
  });

  it('leaves short addresses and ones with no draft alone', () => {
    for (const from of ['', '/me', '/me?action=createproduct&draft=d1.abc', `/lev?q=${'x'.repeat(2000)}`])
      expect(shortWayBack(from)).toBe(from);
    expect(unparkedPath(new URL(long, 'https://1lev1.com'))).toBeNull();
    expect(unparkedPath(new URL('/me?draft=parked', 'https://1lev1.com'))).toBeNull();
  });
});
