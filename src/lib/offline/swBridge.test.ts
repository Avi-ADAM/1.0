import { describe, it, expect } from 'vitest';
import { bannerFromSwMessage, updatedKeyFromSwMessage, SW_PAGE } from './swBridge';
import { moachBaseKey } from '$lib/stores/moachRealtime.js';
import { swrRouteOf } from './swReadCache';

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

describe('updatedKeyFromSwMessage', () => {
  it('passes on the rikma layout key the worker names', () => {
    const key = swrRouteOf('/moach/50')!.key;
    expect(key).toBe(moachBaseKey('50'));
    expect(updatedKeyFromSwMessage({ type: 'readcache.updated', key })).toBe(key);
  });
  it('ignores anything else', () => {
    expect(updatedKeyFromSwMessage({ type: 'readcache.updated', key: 'app:everything' })).toBeNull();
    expect(updatedKeyFromSwMessage({ type: 'readcache.updated' })).toBeNull();
    expect(updatedKeyFromSwMessage({ type: 'readcache.fresh', key: moachBaseKey('5') })).toBeNull();
    expect(updatedKeyFromSwMessage(null)).toBeNull();
  });
});
