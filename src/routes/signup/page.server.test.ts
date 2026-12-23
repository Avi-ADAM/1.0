/**
 * Who is shown the mutual-agreement line on /signup.
 *
 * The agreement on agreement.1lev1.com says nothing about 1💗1, so its
 * signatories take that clause on here, by opening the account. The short
 * agreement of /hascama already holds it, so its signatories see it once.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const sendToSer = vi.fn();
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: (...args: unknown[]) => sendToSer(...args) }));

import { load } from './+page.server.js';

const signedWith = (fullAgreement: boolean) => ({
  data: { chezin: { data: { id: '838', attributes: { email: 'a@b.co', fullAgreement } } } }
});

function run(jar: Record<string, string>, query = '') {
  return load({
    url: new URL(`https://www.1lev1.com/signup${query}`),
    cookies: { get: (k: string) => jar[k], set: vi.fn() },
    fetch: vi.fn()
  } as never) as Promise<{ pledge: boolean; meetings: boolean }>;
}

describe('/signup load: the pledge', () => {
  beforeEach(() => sendToSer.mockReset());

  it('is shown to whoever signed the agreement on the sister site', async () => {
    sendToSer.mockResolvedValueOnce(signedWith(true));
    expect((await run({ fpval: '838' })).pledge).toBe(true);
    expect(sendToSer.mock.calls[0].slice(0, 2)).toEqual([{ id: '838' }, '386getChezinForAgentSign']);
  });

  it('is not repeated to whoever signed the short agreement here', async () => {
    sendToSer.mockResolvedValueOnce(signedWith(false));
    expect((await run({}, '?fp=838')).pledge).toBe(false);
  });

  it('is shown when the signature cannot be read', async () => {
    sendToSer.mockRejectedValueOnce(new Error('down'));
    expect((await run({ fpval: '838' })).pledge).toBe(true);
    sendToSer.mockResolvedValueOnce({ data: { chezin: { data: null } } });
    expect((await run({ fpval: '838' })).pledge).toBe(true);
  });

  it('never asks the server about an id that is not one', async () => {
    expect((await run({ fpval: 'abc' })).pledge).toBe(true);
    expect(sendToSer).not.toHaveBeenCalled();
  });
});
