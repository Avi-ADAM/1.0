/**
 * The per-visitor limits, through the real endpoints: two visitors behind the
 * same proxy never share a bucket, and nobody picks their own address.
 */
import { globSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$env/dynamic/private', () => ({
  env: { ADMINMONTHER: 'test-admin-token', SSR_API_BASE: 'http://sveltekit-api:3000' }
}));

const PROXY = '172.18.0.3';

const event = (forwardedFor: string | null, socket: () => string = () => PROXY) =>
  ({
    request: new Request('https://www.1lev1.com/api/ste', {
      method: 'POST',
      headers: forwardedFor ? { 'x-forwarded-for': forwardedFor } : {},
      body: JSON.stringify({ name: 'n', action: 'a', det: 'd' })
    }),
    getClientAddress: socket
  }) as any;

describe('/api/ste behind the proxy', () => {
  let POST: (e: any) => Promise<Response>;
  beforeEach(async () => {
    vi.resetModules();
    ({ POST } = (await import('../../routes/api/ste/+server.js')) as any);
  });

  /** Requests until this caller is refused (429); other answers mean "let through". */
  async function exhaust(next: (i: number) => any): Promise<number> {
    for (let i = 0; i < 200; i++) if ((await POST(next(i))).status === 429) return i;
    return Infinity;
  }

  it('gives each visitor their own allowance', async () => {
    const allowed = await exhaust(() => event('203.0.113.7'));
    expect(allowed).toBeGreaterThan(0);
    expect(allowed).toBeLessThan(200);
    expect((await POST(event('203.0.113.7'))).status).toBe(429);
    expect((await POST(event('198.51.100.2'))).status).not.toBe(429);
  });

  it('a made-up X-Forwarded-For does not buy a fresh bucket', async () => {
    const honest = await exhaust(() => event('203.0.113.7'));
    vi.resetModules();
    ({ POST } = (await import('../../routes/api/ste/+server.js')) as any);
    // nginx appends the real address after whatever the caller sent.
    expect(await exhaust((i) => event(`10.9.8.${i}, 203.0.113.7`))).toBe(honest);
    expect((await POST(event('198.51.100.2'))).status).not.toBe(429);
  });

  it('still limits, and does not fail, when the header is missing', async () => {
    const throws = () => {
      throw new Error('absent from request');
    };
    expect(await exhaust(() => event(null, throws))).toBeLessThan(200);
  });
});

describe('handleFetch', () => {
  it("sends the visitor's address with the server's own /api calls", async () => {
    const { handleFetch } = await import('../../hooks.server.js');
    const sent: Request[] = [];
    const page = event('6.6.6.6, 203.0.113.7');
    const run = (url: string) =>
      handleFetch({
        event: { ...page, url: new URL('https://www.1lev1.com/preview/rikma/k') },
        request: new Request(url),
        fetch: async (r: Request) => (sent.push(r), new Response())
      } as any);
    await run('https://www.1lev1.com/api/assistant/preview?k=k');
    await run('https://elsewhere.example/api/x');
    expect(sent[0].url).toBe('http://sveltekit-api:3000/api/assistant/preview?k=k');
    expect(sent[0].headers.get('x-forwarded-for')).toBe('203.0.113.7');
    // A visitor's address never leaves for another site.
    expect(sent[1].headers.get('x-forwarded-for')).toBeNull();
  });

  it("gives the call the id of the request it serves, and tells no other site", async () => {
    const { handleFetch } = await import('../../hooks.server.js');
    const sent: Request[] = [];
    const page = event('203.0.113.7');
    for (const url of ['https://www.1lev1.com/api/send', 'https://elsewhere.example/api/x'])
      await handleFetch({
        event: { ...page, url: new URL('https://www.1lev1.com/me'), locals: { reqId: 'req-12345678' } },
        request: new Request(url),
        fetch: async (r: Request) => (sent.push(r), new Response())
      } as any);
    expect(sent[0].headers.get('x-request-id')).toBe('req-12345678');
    expect(sent[1].headers.get('x-request-id')).toBeNull();
  });
});

it('no server code keys on the raw socket address', () => {
  const raw = globSync('src/**/*.{js,ts}')
    .filter((f) => !/\.test\.ts$|clientAddress\.ts$/.test(f))
    .filter((f) => /getClientAddress\(\)/.test(readFileSync(f, 'utf8')));
  expect(raw, 'use clientAddressOf from $lib/server/clientAddress').toEqual([]);
});
