import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MEMBER_TTL_MS, _resetRelayAccess, relayDenial, rikmaOfSpace } from './access';
import { GET, POST } from '../../../routes/api/relay/[spaceId]/+server';

const noFetch = (async () => new Response('', { status: 500 })) as any;

beforeEach(() => _resetRelayAccess());

describe('rikmaOfSpace', () => {
  it('knows the rikma log and its vault, and nothing else', () => {
    expect(rikmaOfSpace('project:43')).toBe('43');
    expect(rikmaOfSpace('vault:43')).toBe('43');
    for (const s of ['43', 'project:', 'project:4a', 'personal:43', 'xproject:43', 'project:43:1']) {
      expect(rikmaOfSpace(s)).toBeNull();
    }
  });
});

describe('relayDenial', () => {
  it('refuses a caller with no verified identity before asking anything', async () => {
    const lookup = vi.fn();
    expect((await relayDenial('project:43', false, noFetch, lookup))?.status).toBe(401);
    expect(lookup).not.toHaveBeenCalled();
  });

  it('refuses a non-member, and does not remember the no', async () => {
    const lookup = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    expect((await relayDenial('project:43', '7', noFetch, lookup))?.status).toBe(403);
    expect(await relayDenial('project:43', '7', noFetch, lookup)).toBeNull();
  });

  it('remembers a yes for the window, for that member and rikma only', async () => {
    const lookup = vi.fn().mockResolvedValue(true);
    await relayDenial('project:43', '7', noFetch, lookup, 1000);
    await relayDenial('vault:43', '7', noFetch, lookup, 1000 + MEMBER_TTL_MS - 1);
    expect(lookup).toHaveBeenCalledTimes(1);
    await relayDenial('project:44', '7', noFetch, lookup, 1001);
    await relayDenial('project:43', '8', noFetch, lookup, 1001);
    expect(lookup).toHaveBeenCalledTimes(3);
    await relayDenial('project:43', '7', noFetch, lookup, 1000 + MEMBER_TTL_MS);
    expect(lookup).toHaveBeenCalledTimes(4);
  });

  it('fails closed when membership cannot be checked', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const lookup = vi.fn().mockRejectedValue(new Error('down'));
    expect((await relayDenial('project:43', '7', noFetch, lookup))?.status).toBe(503);
    quiet.mockRestore();
  });

  it('refuses a space no rikma owns', async () => {
    expect((await relayDenial('personal:7', '7', noFetch, vi.fn()))?.status).toBe(403);
  });
});

describe('the route', () => {
  // A jwt cookie that did not verify: hooks leaves locals.uid false.
  const event = (method: string) =>
    ({
      url: new URL('https://www.1lev1.com/api/relay/project%3A43?since=0'),
      params: { spaceId: 'project:43' },
      cookies: { get: () => 'made-up' },
      locals: { uid: false },
      fetch: noFetch,
      request: new Request('https://www.1lev1.com/x', { method, body: method === 'POST' ? '{}' : undefined })
    }) as any;

  it('answers 401 to a forged cookie on both methods', async () => {
    await expect((async () => GET(event('GET')))()).rejects.toMatchObject({ status: 401 });
    await expect((async () => POST(event('POST')))()).rejects.toMatchObject({ status: 401 });
  });
});
