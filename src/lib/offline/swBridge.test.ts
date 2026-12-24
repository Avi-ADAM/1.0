import { afterEach, describe, it, expect, vi } from 'vitest';
import { askPageAgain, pageCopyFromSwMessage, updatedKeyFromSwMessage } from './swBridge';
import { moachBaseKey } from '$lib/stores/moachRealtime.js';
import { PROBE_HEADER, swrRouteOf } from './swReadCache';

describe('pageCopyFromSwMessage', () => {
  it('a served page is a copy from its date, a fresh one is none', () => {
    expect(pageCopyFromSwMessage({ type: 'readcache.served', savedAt: 5 })).toBe(5);
    expect(pageCopyFromSwMessage({ type: 'readcache.fresh' })).toBeNull();
  });

  it('ignores other messages and malformed dates', () => {
    expect(pageCopyFromSwMessage({ type: 'consent.sign' })).toBeUndefined();
    expect(pageCopyFromSwMessage({ type: 'readcache.served', savedAt: 'x' })).toBeUndefined();
    expect(pageCopyFromSwMessage(null)).toBeUndefined();
  });
});

describe('askPageAgain', () => {
  afterEach(() => vi.unstubAllGlobals());
  const answers = (body: string, status = 200) => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => new Response(body, { status }));
    vi.stubGlobal('fetch', fetch);
    return fetch;
  };
  const loaded = JSON.stringify({ type: 'data', nodes: [{ type: 'data', data: [] }] });

  it('asks for the data of the page on screen, past the worker', async () => {
    const fetch = answers(loaded);
    expect(await askPageAgain()).toBe('new');
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(`${location.pathname.replace(/\/$/, '')}/__data.json${location.search}`);
    expect(init.headers).toHaveProperty(PROBE_HEADER);
  });

  it('reads a streamed answer by its first line', async () => {
    answers(loaded + '\n' + JSON.stringify({ type: 'chunk', id: 1, data: [] }) + '\n');
    expect(await askPageAgain()).toBe('new');
  });

  it('a 5xx, or a load that failed inside a 200, is still down', async () => {
    answers('bad gateway', 502);
    expect(await askPageAgain()).toBe('down');
    answers(JSON.stringify({ type: 'data', nodes: [{ type: 'error', error: {} }] }));
    expect(await askPageAgain()).toBe('down');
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
