import { beforeEach, describe, expect, it, vi } from 'vitest';

// Who may read the consent endpoints that answer with the admin token or the
// mirror. All of them used to accept any `jwt` cookie, a made-up one included.

const { isRikmaMember, strapiGet } = vi.hoisted(() => ({ isRikmaMember: vi.fn(), strapiGet: vi.fn() }));
vi.mock('$lib/server/p2p/membership.js', () => ({ isRikmaMember: (...a: unknown[]) => isRikmaMember(...a) }));
vi.mock('$lib/server/consent/strapiRest', () => ({ adminToken: () => 't', strapiGet }));
vi.mock('$lib/server/consent/rikmaBalancesExport', () => ({ fetchRikmaSplitRows: async () => [], settledPhases: () => [] }));
const ev = (id: string, actor: string) => ({ id, actor });
vi.mock('$lib/server/consent/store', () => ({
  consentStore: {
    eventsForSubject: async () => [ev('a', '7'), ev('b', '8')],
    getEvent: async (id: string) => (id === 'a' ? ev('a', '7') : undefined)
  }
}));

import { _resetRelayAccess } from '$lib/server/relay/access';
import { GET as genesis } from '../../../routes/api/consent/genesis/[projectId]/+server';
import { GET as timers } from '../../../routes/api/consent/timers/[projectId]/+server';
import { GET as settlements } from '../../../routes/api/consent/settlements/[projectId]/+server';
import { GET as value } from '../../../routes/api/consent/value/[projectId]/+server';
import { GET as events } from '../../../routes/api/consent/events/+server';
import { GET as eventById } from '../../../routes/api/consent/events/[id]/+server';

const call = async (handler: any, uid: string | false, params = {}, query = '') =>
  handler({
    url: new URL(`https://www.1lev1.com/x?${query}`),
    params,
    locals: { uid },
    cookies: { get: () => 'made-up' },
    fetch: (async () => new Response('')) as any
  }) as Promise<Response>;

beforeEach(() => {
  _resetRelayAccess();
  strapiGet.mockReset().mockResolvedValue({
    data: { attributes: { projectName: 'R', user_1s: { data: [{ id: 7 }] } } }
  });
  isRikmaMember.mockReset().mockImplementation(async (_f, _p, uid) => uid === '7');
});

describe('a cookie that did not verify', () => {
  it('reads nothing', async () => {
    await expect(call(genesis, false, { projectId: '43' })).rejects.toMatchObject({ status: 401 });
    await expect(call(timers, false, { projectId: '43' }, 'ids=1')).rejects.toMatchObject({ status: 401 });
    await expect(call(settlements, false, { projectId: '43' })).rejects.toMatchObject({ status: 401 });
    await expect(call(value, false, { projectId: '43' })).rejects.toMatchObject({ status: 401 });
    await expect(call(events, false, {}, 'subjectType=decision&subjectId=1')).rejects.toMatchObject({ status: 401 });
    await expect(call(eventById, false, { id: 'a' })).rejects.toMatchObject({ status: 401 });
  });
});

describe('balances and timers', () => {
  it('refuse someone outside the rikma before reading Strapi', async () => {
    await expect(call(genesis, '9', { projectId: '43' })).rejects.toMatchObject({ status: 403 });
    await expect(call(timers, '9', { projectId: '43' }, 'ids=1')).rejects.toMatchObject({ status: 403 });
    await expect(call(settlements, '9', { projectId: '43' })).rejects.toMatchObject({ status: 403 });
    await expect(call(value, '9', { projectId: '43' })).rejects.toMatchObject({ status: 403 });
    expect(strapiGet).not.toHaveBeenCalled();
  });

  it('answer a member', async () => {
    const body = await (await call(genesis, '7', { projectId: '43' })).json();
    expect(body.members).toEqual([{ id: '7', hervachti: 0 }]);
  });
});

describe('mirrored events', () => {
  it('give a caller only what they signed', async () => {
    const body = await (await call(events, '7', {}, 'subjectType=decision&subjectId=1')).json();
    expect(body.events.map((e: any) => e.id)).toEqual(['a']);
    expect((await call(eventById, '7', { id: 'a' })).status).toBe(200);
    await expect(call(eventById, '8', { id: 'a' })).rejects.toMatchObject({ status: 404 });
  });

  it('keep a user subject whole for its owner and closed to others', async () => {
    const own = await (await call(events, '7', {}, 'subjectType=user&subjectId=7')).json();
    expect(own.events).toHaveLength(2);
    await expect(call(events, '8', {}, 'subjectType=user&subjectId=7')).rejects.toMatchObject({ status: 403 });
  });
});
