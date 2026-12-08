import { describe, it, expect } from 'vitest';
import { bannerFromSwMessage, SW_PAGE } from './swBridge';

describe('bannerFromSwMessage', () => {
  it('a served page raises the banner with its date', () => {
    expect(bannerFromSwMessage({ type: 'readcache.served', savedAt: 5 }, null)).toEqual({
      savedAt: 5,
      queId: SW_PAGE
    });
  });

  it('fresh lowers only a banner the worker raised', () => {
    expect(bannerFromSwMessage({ type: 'readcache.fresh' }, { savedAt: 5, queId: SW_PAGE })).toBeNull();
    expect(bannerFromSwMessage({ type: 'readcache.fresh' }, { savedAt: 5, queId: '23myUserMeeting' })).toBeUndefined();
  });

  it('ignores other messages and malformed dates', () => {
    expect(bannerFromSwMessage({ type: 'consent.sign' }, null)).toBeUndefined();
    expect(bannerFromSwMessage({ type: 'readcache.served', savedAt: 'x' }, null)).toBeUndefined();
    expect(bannerFromSwMessage(null, null)).toBeUndefined();
  });
});
