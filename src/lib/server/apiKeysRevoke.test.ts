import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  process.env.API_KEY_NONCE = 'n'.repeat(40);
});
const { generateApiKey, verifyApiKeyDetailed, markApiKeyDeleted, forgetApiKey } = await import('./apiKeys');

const row = (id: string) => ({
  data: { apiKeys: { data: [{ id, attributes: { name: 'k', users_permissions_user: { data: { id: '12' } } } }] } }
});
const answer = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
const gone = { data: { apiKeys: { data: [] } } };

beforeEach(() => void vi.spyOn(console, 'log').mockImplementation(() => {}));
afterEach(() => vi.unstubAllGlobals());

describe('a deleted key', () => {
  it('stops working at once, not after the cache TTL', async () => {
    const { raw } = generateApiKey(12);
    const f = vi.fn(async () => answer(row('501')));
    vi.stubGlobal('fetch', f);
    expect(await verifyApiKeyDetailed(raw)).not.toBeNull();
    await verifyApiKeyDetailed(raw);
    expect(f).toHaveBeenCalledTimes(1); // cached
    markApiKeyDeleted(501);
    f.mockImplementation(async () => answer(gone));
    expect(await verifyApiKeyDetailed(raw)).toBeNull();
  });

  it('is not cached again by a verification that was in flight', async () => {
    const { raw } = generateApiKey(12);
    let release!: (r: Response) => void;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((r) => (release = r))));
    const pending = verifyApiKeyDetailed(raw);
    markApiKeyDeleted('502');
    release(answer(row('502')));
    expect(await pending).toBeNull();
  });

  it('a changed key is read again', async () => {
    const { raw } = generateApiKey(12);
    const f = vi.fn(async () => answer(row('503')));
    vi.stubGlobal('fetch', f);
    await verifyApiKeyDetailed(raw);
    forgetApiKey('503');
    expect(await verifyApiKeyDetailed(raw)).not.toBeNull();
    expect(f).toHaveBeenCalledTimes(2);
  });
});
