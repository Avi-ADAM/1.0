import { beforeEach, describe, expect, it, vi } from 'vitest';

const sendToSer = vi.fn();
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: (...args: unknown[]) => sendToSer(...args) }));

import { POST } from './+server';

const UNIQUE = { errors: [{ message: 'This attribute must be unique' }], data: { createChezin: null } };
const CREATED = { data: { createChezin: { data: { id: '900' } } } };

function row(attributes: Record<string, unknown> = {}) {
  return {
    data: {
      chezin: {
        data: {
          id: '838',
          attributes: {
            email: 'a@b.co',
            fullAgreement: false,
            createdAt: '2026-11-09T05:27:45Z',
            users_permissions_user: { data: null },
            assistant_sessions: { data: [] },
            ...attributes
          }
        }
      }
    }
  };
}

function call(body: Record<string, unknown>, jar: Record<string, string> = {}) {
  const set = vi.fn();
  const event = {
    request: new Request('https://www.1lev1.com/api/chezin', {
      method: 'POST',
      body: JSON.stringify({
        action: 'create',
        name: 'Noa',
        email: 'a@b.co',
        countries: ['104'],
        ...body
      })
    }),
    fetch: vi.fn(),
    url: new URL('https://www.1lev1.com/api/chezin'),
    cookies: { get: (k: string) => jar[k], set }
  };
  return Promise.resolve(POST(event as never)).then(async (res) => ({ body: await res.json(), set }));
}

describe('POST /api/chezin create', () => {
  beforeEach(() => sendToSer.mockReset());

  it('seats the cookies for a new signature', async () => {
    sendToSer.mockResolvedValueOnce(CREATED);
    const { body, set } = await call({});
    expect(body).toEqual(CREATED);
    expect(set).toHaveBeenCalledWith('fpval', '900', expect.objectContaining({ httpOnly: true }));
  });

  // The service token may create a chezin but not update one (production
  // answered "Forbidden access" to every updateChezin), so everything the
  // signature carries is written by the one create.
  it('writes a known source and language with the signature itself', async () => {
    sendToSer.mockResolvedValue(CREATED);
    await call({ source: 'agreement_from_main', lang: 'he' });
    expect(sendToSer).toHaveBeenCalledTimes(1);
    expect(sendToSer.mock.calls[0][1]).toBe('280createChezin');
    expect(sendToSer.mock.calls[0][0]).toMatchObject({ source: 'agreement_from_main', signupLang: 'he' });
  });

  it('writes null for an unknown source or language', async () => {
    sendToSer.mockResolvedValue(CREATED);
    await call({ source: 'admin', lang: 'xx' });
    expect(sendToSer.mock.calls[0][0]).toMatchObject({ source: null, signupLang: null });
  });

  it('credits the signatory whose link brought this one, in the same create', async () => {
    sendToSer.mockResolvedValue(CREATED);
    await call({ invitedBy: '77' });
    expect(sendToSer).toHaveBeenCalledTimes(1);
    expect(sendToSer.mock.calls[0][0]).toMatchObject({ invitedBy: '77' });
  });

  it('ignores an invitedBy that is not an id', async () => {
    sendToSer.mockResolvedValue(CREATED);
    await call({ invitedBy: 'x;drop' });
    await call({ invitedBy: 12 });
    expect(sendToSer.mock.calls[0][0]).toMatchObject({ invitedBy: null });
    expect(sendToSer.mock.calls[1][0]).toMatchObject({ invitedBy: '12' });
  });

  it('sends no second write after the create', async () => {
    sendToSer.mockResolvedValue(CREATED);
    await call({ source: 'main', lang: 'en', invitedBy: '77' });
    expect(sendToSer.mock.calls.map((c) => c[1])).toEqual(['280createChezin']);
  });

  it('carries on with the earlier signature this browser holds', async () => {
    sendToSer.mockResolvedValueOnce(UNIQUE).mockResolvedValueOnce(row());
    const { body, set } = await call({}, { fpval: '838' });
    expect(body.errors).toBeUndefined();
    expect(body.data.createChezin.data.id).toBe('838');
    expect(sendToSer.mock.calls[1][1]).toBe('386getChezinForAgentSign');
    expect(set).toHaveBeenCalledWith('fpval', '838', expect.anything());
  });

  it('matches the email without regard to case', async () => {
    sendToSer.mockResolvedValueOnce(UNIQUE).mockResolvedValueOnce(row({ email: 'A@B.co' }));
    const { body } = await call({}, { fpval: '838' });
    expect(body.data.createChezin.data.id).toBe('838');
  });

  it.each([
    ['no cookie', {}, undefined],
    ['a malformed cookie', { fpval: '1 or 1' }, undefined],
    ['a row of another email', { fpval: '838' }, row({ email: 'other@b.co' })],
    ['a row that already has an account', { fpval: '838' }, row({ users_permissions_user: { data: { id: '5' } } })]
  ])('reports alreadySigned and seats nothing with %s', async (_label, jar, found) => {
    sendToSer.mockResolvedValueOnce(UNIQUE);
    if (found) sendToSer.mockResolvedValueOnce(found);
    const { body, set } = await call({}, jar as Record<string, string>);
    expect(body.alreadySigned).toBe(true);
    expect(body.errors[0].message).toBe('This attribute must be unique');
    expect(set).not.toHaveBeenCalled();
  });

  it('does not let a short signature stand in for an extended one', async () => {
    sendToSer.mockResolvedValueOnce(UNIQUE).mockResolvedValueOnce(row({ fullAgreement: false }));
    const { body, set } = await call({ fullAgreement: true }, { fpval: '838' });
    expect(body.alreadySigned).toBe(true);
    expect(set).not.toHaveBeenCalled();
  });

  it('leaves any other Strapi error as it was', async () => {
    const other = { errors: [{ message: 'Forbidden' }], data: { createChezin: null } };
    sendToSer.mockResolvedValueOnce(other);
    const { body } = await call({}, { fpval: '838' });
    expect(body).toEqual(other);
    expect(sendToSer).toHaveBeenCalledTimes(1);
  });
});
