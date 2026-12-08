/**
 * The guest-presence record is written with the admin token on the say-so of
 * the meetings server, so the same two gates as /api/guest/message are pinned
 * here — plus that a reload is not announced twice.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

const executeMock = vi.fn();
const notifyMock = vi.fn();
const isMeetingsRequestMock = vi.fn();
const verifyInviteTokenMock = vi.fn();

vi.mock('$env/dynamic/private', () => ({ env: { ADMINMONTHER: 'test-admin-token' } }));
vi.mock('$lib/server/strapiUrl.js', () => ({
  STRAPI_URL: 'http://strapi.test',
  STRAPI_GRAPHQL: 'http://strapi.test/graphql'
}));
vi.mock('$lib/server/actions/StrapiClient.js', () => ({
  StrapiClient: class {
    execute = executeMock;
  }
}));
vi.mock('$lib/server/notifications/NotificationOrchestrator.js', () => ({
  NotificationOrchestrator: class {
    notify = notifyMock;
  }
}));
vi.mock('$lib/server/meetingsProxy.js', () => ({
  isMeetingsRequest: (r: Request) => isMeetingsRequestMock(r)
}));
vi.mock('$lib/server/guestInvite.js', () => ({
  verifyInviteToken: (t: unknown) => verifyInviteTokenMock(t)
}));

const { POST } = await import('./+server.js');

const SID = '0f8c2a3e-1111-4c22-9a33-123456789abc';
const goodBody = { inviteToken: 'signed.token', displayName: 'Dana', sessionId: SID };

const meeting = {
  data: {
    pgisha: {
      data: {
        id: '42',
        attributes: {
          name: 'Standup',
          pgishausers: { data: [{ attributes: { users_permissions_user: { data: { id: '11' } } } }] }
        }
      }
    }
  }
};

function call(body: Record<string, unknown>) {
  const request = new Request('http://localhost/api/guest/presence', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return POST({ request, fetch: globalThis.fetch } as any);
}

async function statusOf(promise: unknown) {
  try {
    await promise;
    return 0;
  } catch (e: any) {
    return e?.status ?? -1;
  }
}

function storedGuests(value: unknown) {
  executeMock.mockImplementation(async (qid: string) => {
    if (qid === '59GetMeetingDetails') return meeting;
    if (qid === '491meetingGuests') return { data: { pgisha: { data: { attributes: { guests: value } } } } };
    if (qid === '492setMeetingGuests') return { data: { updatePgisha: { data: { id: '42' } } } };
    throw new Error('unexpected qid ' + qid);
  });
}

describe('POST /api/guest/presence', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isMeetingsRequestMock.mockReturnValue(true);
    verifyInviteTokenMock.mockReturnValue({ valid: true, payload: { meetingId: '42' } });
    notifyMock.mockResolvedValue(undefined);
    storedGuests(null);
  });

  it('refuses a caller that is not the meetings server', async () => {
    isMeetingsRequestMock.mockReturnValue(false);
    expect(await statusOf(call(goodBody))).toBe(401);
    expect(executeMock).not.toHaveBeenCalled();
  });

  it('refuses an invalid invitation', async () => {
    verifyInviteTokenMock.mockReturnValue({ valid: false, error: 'bad_signature' });
    expect(await statusOf(call(goodBody))).toBe(403);
    expect(executeMock).not.toHaveBeenCalled();
  });

  it('refuses a missing or odd session id', async () => {
    expect(await statusOf(call({ ...goodBody, sessionId: '../x' }))).toBe(400);
  });

  it('records a first visit on the meeting the token names, and tells its participants', async () => {
    const res = await call({ ...goodBody, meetingId: '999' });
    expect(await res.json()).toEqual({ success: true, isNew: true });

    const write = executeMock.mock.calls.find(([qid]) => qid === '492setMeetingGuests');
    expect(write?.[1].id).toBe('42');
    expect(write?.[1].guests).toMatchObject([{ sid: SID, name: 'Dana' }]);

    expect(notifyMock).toHaveBeenCalledTimes(1);
    const [notification, params] = notifyMock.mock.calls[0];
    expect(notification.metadata).toMatchObject({ type: 'guestJoined', meetingId: '42', guestName: 'Dana', sessionId: SID });
    expect(params.participants).toEqual(['11']);
  });

  it('a reload updates the record but tells nobody', async () => {
    storedGuests([{ sid: SID, name: 'Dana', joinedAt: '2026-12-08T10:00:00.000Z', lastSeenAt: '2026-12-08T10:00:00.000Z' }]);
    const res = await call(goodBody);
    expect(await res.json()).toEqual({ success: true, isNew: false });
    expect(notifyMock).not.toHaveBeenCalled();
  });
});
