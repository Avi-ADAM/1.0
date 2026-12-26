/** Who is asked to confirm the declaration again, and who never is. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DECLARATION_VERSION } from '$lib/declaration/version.js';

const sendToSer = vi.fn();
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: (...args: unknown[]) => sendToSer(...args) }));

import { WORLDWIDE_VERSION } from '$lib/declaration/worldwide.js';
import { needsDeclaration, resetDeclarationPause } from './declaration';
import { actions, load } from '../../routes/declaration/+page.server.js';
import { load as regLayout } from '../../routes/(reg)/+layout.server.js';

const holds = (declarationVersion: string | null) => ({
  data: { usersPermissionsUser: { data: { id: '7', attributes: { declarationVersion } } } }
});
const REFUSED = { errors: [{ message: 'Cannot query field "declarationVersion"' }] };
const url = new URL('https://www.1lev1.com/lev?tab=2');

function cookiesOf(jar: Record<string, string>) {
  const ages: Record<string, number> = {};
  return {
    jar,
    ages,
    get: (k: string) => jar[k],
    set: (k: string, v: string, o: { maxAge: number }) => {
      jar[k] = v;
      ages[k] = o.maxAge;
    }
  };
}
const ask = (jar: Record<string, string> = {}, uid = '7') =>
  needsDeclaration({ uid, cookies: cookiesOf(jar) as never, url }, fetch);

beforeEach(() => {
  sendToSer.mockReset();
  resetDeclarationPause();
});

describe('needsDeclaration', () => {
  it('asks a member who has not confirmed this wording', async () => {
    sendToSer.mockResolvedValueOnce(holds(null));
    expect(await ask()).toBe(true);
    sendToSer.mockResolvedValueOnce(holds('2020-01-01'));
    expect(await ask()).toBe(true);
  });

  it('does not ask one who has, and remembers it', async () => {
    sendToSer.mockResolvedValueOnce(holds(DECLARATION_VERSION));
    const jar = {};
    expect(await ask(jar)).toBe(false);
    expect(await ask(jar)).toBe(false);
    expect(sendToSer).toHaveBeenCalledTimes(1);
    // The same browser, another account: read again.
    sendToSer.mockResolvedValueOnce(holds(null));
    expect(await ask(jar, '8')).toBe(true);
  });

  it('asks nobody when it cannot tell, and does not repeat the refused read', async () => {
    sendToSer.mockResolvedValue(REFUSED);
    expect(await ask()).toBe(false);
    expect(await ask()).toBe(false);
    expect(sendToSer).toHaveBeenCalledTimes(1);
    resetDeclarationPause();
    sendToSer.mockRejectedValueOnce(new Error('down'));
    expect(await ask()).toBe(false);
  });
});

describe('the way in', () => {
  const enter = (uid: string | undefined) =>
    regLayout({
      locals: { tok: 'x', uid },
      url,
      cookies: cookiesOf({}),
      fetch
    } as never).then(() => null, (e: any) => e.location);

  it('stops a member once, with the way back in full', async () => {
    sendToSer.mockResolvedValueOnce(holds(null));
    expect(await enter('7')).toBe(`/declaration?from=${encodeURIComponent('/lev?tab=2')}`);
    sendToSer.mockResolvedValueOnce(holds(DECLARATION_VERSION));
    expect(await enter('7')).toBeNull();
    // The session could not be checked: nobody to ask about.
    expect(await enter(undefined)).toBeNull();
  });
});

describe('/declaration', () => {
  const event = (from: string, body: Record<string, string> = {}, jar: Record<string, string> = {}) => {
    const form = new FormData();
    for (const [k, v] of Object.entries(body)) form.set(k, v);
    const cookies = cookiesOf(jar);
    return {
      cookies,
      e: {
        request: { formData: async () => form },
        locals: { uid: '7', lang: 'en' },
        url: new URL(`https://www.1lev1.com/declaration?from=${encodeURIComponent(from)}`),
        cookies,
        fetch
      } as any
    };
  };
  const where = (p: Promise<unknown>) => p.then((r) => r, (x: any) => x.location);

  it('is for a signed-in member', async () => {
    const { e } = event('/lev');
    await expect(load({ ...e, locals: {} })).rejects.toMatchObject({ status: 303 });
    expect(await load(e)).toEqual({ name: '', from: '/lev', worldwide: null });
  });

  it('adds the worldwide agreement only when it was ticked, in a language that has it', async () => {
    const STORED = { data: { updateUsersPermissionsUser: { data: { id: '7' } } } };
    const joined = async (body: Record<string, string>) => {
      sendToSer.mockReset().mockResolvedValue(STORED);
      const { e } = event('/lev', { version: DECLARATION_VERSION, ...body });
      expect(await where(actions.confirm(e))).toBe('/lev');
      return sendToSer.mock.calls.filter((c) => c[1] === 'worldwideJoin').map((c) => c[0]);
    };
    expect(await joined({ worldwideAsked: 'he' })).toEqual([]);
    expect(await joined({ worldwideAsked: 'he', worldwide: '2020-01-01' })).toEqual([]);
    expect(await joined({ worldwideAsked: 'en', worldwide: WORLDWIDE_VERSION })).toEqual([]);
    expect(await joined({ worldwideAsked: 'he', worldwide: WORLDWIDE_VERSION })).toEqual([
      expect.objectContaining({ uid: '7', version: WORLDWIDE_VERSION, lang: 'he' })
    ]);
  });

  it('keeps the confirmation and goes on', async () => {
    sendToSer.mockResolvedValueOnce({ data: { updateUsersPermissionsUser: { data: { id: '7' } } } });
    const { e, cookies } = event('/moach/4', { version: DECLARATION_VERSION });
    expect(await where(actions.confirm(e))).toBe('/moach/4');
    expect(sendToSer.mock.calls[0][0]).toMatchObject({ uid: '7', version: DECLARATION_VERSION, lang: 'en' });
    expect(cookies.ages.declaration).toBeGreaterThan(60 * 60 * 24 * 300);
  });

  it('confirms nothing from an older wording', async () => {
    const { e } = event('/lev', { version: '2020-01-01' });
    expect(await actions.confirm(e)).toEqual({ stale: true });
    expect(sendToSer).not.toHaveBeenCalled();
  });

  it('lets a member go on without confirming, and asks again on another day', async () => {
    const { e, cookies } = event('/lev');
    expect(await where(Promise.resolve().then(() => actions.later(e)))).toBe('/lev');
    expect(sendToSer).not.toHaveBeenCalled();
    expect(cookies.ages.declaration).toBe(60 * 60 * 24);
  });

  it('never leaves the site, nor returns to itself', async () => {
    for (const from of ['https://evil.example', '//evil.example', '/declaration?from=/lev', '']) {
      const { e } = event(from);
      expect(await where(Promise.resolve().then(() => actions.later(e)))).toBe('/hub');
    }
  });
});
