import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({ sendToSer: vi.fn() }));
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: mocks.sendToSer }));

const { GET, POST } = await import('./+server');

const mine = (meetingId: string, available = false) => ({
  id: `me-${meetingId}`,
  attributes: {
    available,
    availableUntil: available ? new Date(Date.now() + 3600_000).toISOString() : null,
    pgishas: { data: [{ id: meetingId, attributes: { name: `M${meetingId}`, pgishausers: { data: [] } } }] }
  }
});
const rows = (...r: any[]) => ({ data: { pgishausers: { data: r } } });

const ev = (uid: any, body?: any, type = 'application/json') => {
  const fetch = vi.fn(async () => new Response(JSON.stringify({ success: true, data: {} }), { status: 200 }));
  return {
    locals: { uid, lang: 'en' },
    fetch,
    request: new Request('https://www.1lev1.com/api/meeting-widget', {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'content-type': type },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
    })
  } as any;
};
const sent = (e: any) => e.fetch.mock.calls.map(([url, init]: any) => ({ url, ...JSON.parse(init.body) }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.sendToSer.mockResolvedValue(rows(mine('31')));
});

describe('/api/meeting-widget', () => {
  it('a signed-out browser gets 401 and nothing is read or switched', async () => {
    const e = ev(false, { action: 'on' });
    expect((await GET(ev(false))).status).toBe(401);
    expect((await POST(e)).status).toBe(401);
    expect(mocks.sendToSer).not.toHaveBeenCalled();
    expect(e.fetch).not.toHaveBeenCalled();
  });

  it('reads the session member\'s meetings with their cookie, never the service path', async () => {
    const r = await GET(ev(101));
    expect(r.status).toBe(200);
    const [vars, qid, , , isSer] = mocks.sendToSer.mock.calls[0];
    expect(vars).toEqual({ id: '101' });
    expect(qid).toBe('23myUserMeeting');
    expect(isSer).toBe(false);
  });

  it('switches through toggleOnline, and passes on nothing but the time', async () => {
    const e = ev(102, { action: 'on', durationMinutes: 120, userId: '999', meetingId: '77', isSer: true, autoExpired: true });
    expect((await POST(e)).status).toBe(200);
    expect(sent(e)).toEqual([{ url: '/api/action', actionKey: 'toggleOnline', params: { status: true, durationMinutes: 120 } }]);
    expect(mocks.sendToSer.mock.calls.every(([vars]) => vars.id === '102')).toBe(true);
  });

  it('refuses a form post, an unknown action and a nonsense time', async () => {
    expect((await POST(ev(103, 'action=on', 'application/x-www-form-urlencoded'))).status).toBe(415);
    expect((await POST(ev(103, { action: 'toggle' }))).status).toBe(400);
    expect((await POST(ev(103, 'null'))).status).toBe(400);
    expect((await POST(ev(103, { action: 'on', durationMinutes: '60' }))).status).toBe(400);
  });

  it('says so when there is no meeting to be available for', async () => {
    mocks.sendToSer.mockResolvedValue(rows());
    const e = ev(104, { action: 'on' });
    const r = await POST(e);
    expect(r.status).toBe(409);
    expect((await r.json()).error).toBe('noMeetings');
    expect(e.fetch).not.toHaveBeenCalled();
  });

  it('reports a switch that did not happen', async () => {
    const e = ev(105, { action: 'on' });
    e.fetch.mockResolvedValue(new Response(JSON.stringify({ success: false }), { status: 500 }));
    expect((await POST(e)).status).toBe(502);
  });

  it('a failed read is an error, not "no meetings"', async () => {
    mocks.sendToSer.mockResolvedValue({ errors: [{ message: 'x' }], data: null });
    expect((await GET(ev(106))).status).toBe(502);
  });

  it('stops a loop: every switch notifies other people', async () => {
    for (let i = 0; i < 20; i++) expect((await POST(ev(107, { action: 'on' }))).status).toBe(200);
    expect((await POST(ev(107, { action: 'on' }))).status).toBe(429);
    expect((await POST(ev(108, { action: 'on' }))).status).toBe(200);
  });
});
