/**
 * ConsensusMyPlaces reads the member's Chezin, which no role may read in Strapi.
 * It is asked with the service token, so who may ask is settled here alone.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$env/dynamic/private', () => ({ env: { ADMINMONTHER: 'service-token' } }));

import { POST } from './+server.js';

const asked = vi.fn();

const send = (uid: string, me?: string, extra: Record<string, unknown> = {}) =>
  (POST as any)({
    request: new Request('https://x.test/api/send', {
      method: 'POST',
      body: JSON.stringify({ data: { queId: 'ConsensusMyPlaces', arg: { uid } }, ...extra })
    }),
    cookies: { get: (k: string) => (me && k === 'jwt' ? 'member-token' : undefined) },
    locals: { uid: me }
  });

const statusOf = (p: Promise<Response>) => p.then((r) => r.status, (e) => e.status);

describe('ConsensusMyPlaces', () => {
  beforeEach(() => {
    asked.mockReset().mockImplementation(async () =>
      new Response(JSON.stringify({ data: { usersPermissionsUser: { data: { id: '7' } } } }))
    );
    vi.stubGlobal('fetch', asked);
  });

  it("asks for the member's own places with the service token", async () => {
    expect(await statusOf(send('7', '7'))).toBe(200);
    expect(asked).toHaveBeenCalledTimes(1);
    expect(asked.mock.calls[0][1].headers.Authorization).toBe('Bearer service-token');
  });

  it("never asks for somebody else's", async () => {
    expect(await statusOf(send('8', '7'))).toBe(403);
    expect(asked).not.toHaveBeenCalled();
  });

  it('never asks for a visitor with no session, isSer or not', async () => {
    expect([401, 403]).toContain(await statusOf(send('7')));
    expect([401, 403]).toContain(await statusOf(send('7', undefined, { isSer: true })));
    expect(asked).not.toHaveBeenCalled();
  });
});
