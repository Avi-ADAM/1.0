import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({ sendToSer: vi.fn(), startTimer: vi.fn(), stopTimer: vi.fn() }));
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: mocks.sendToSer }));
vi.mock('$lib/func/timers.js', async (orig) => ({
  ...(await orig<any>()),
  startTimer: mocks.startTimer,
  stopTimer: mocks.stopTimer
}));

const { GET, POST } = await import('./+server');

const row = (id: string, timer: any = null) => ({
  id,
  attributes: {
    name: `M${id}`,
    project: { data: { id: '10', attributes: { projectName: 'R' } } },
    activeTimer: { data: timer ? { id: `t${id}`, attributes: timer } : null }
  }
});
const rowsRes = (rows: any[]) => ({ data: { usersPermissionsUser: { data: { attributes: { mesimabetahaliches: { data: rows } } } } } });

const ev = (uid: any, body?: any, type = 'application/json') =>
  ({
    locals: { uid },
    fetch: vi.fn(),
    request: new Request('https://www.1lev1.com/api/timer-widget', {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'content-type': type },
      body: body === undefined ? undefined : JSON.stringify(body)
    })
  }) as any;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.startTimer.mockResolvedValue({ id: 't' });
  mocks.stopTimer.mockResolvedValue({ id: 't' });
});

describe('/api/timer-widget', () => {
  it('a signed-out browser gets 401 and nothing is read', async () => {
    expect((await GET(ev(false))).status).toBe(401);
    expect((await POST(ev(false, { action: 'stop' }))).status).toBe(401);
    expect(mocks.sendToSer).not.toHaveBeenCalled();
  });

  it('reads the member\'s own missions with their cookie, never the service path', async () => {
    mocks.sendToSer.mockResolvedValue(rowsRes([row('1')]));
    const r = await GET(ev(7));
    expect(r.status).toBe(200);
    const [vars, qid, , , isSer] = mocks.sendToSer.mock.calls[0];
    expect(vars).toEqual({ id: '7' });
    expect(qid).toBe('8getMissionsOnProgress');
    expect(isSer).toBe(false);
    expect((await r.json()).missions[0].missionId).toBe('1');
  });

  it('refuses a form post', async () => {
    const r = await POST(ev(7, { action: 'stop' }, 'application/x-www-form-urlencoded'));
    expect(r.status).toBe(415);
  });

  it('starts through the site\'s own startTimer, as the member', async () => {
    mocks.sendToSer.mockResolvedValue(rowsRes([row('1')]));
    const r = await POST(ev(7, { action: 'start', missionId: '1' }));
    expect(r.status).toBe(200);
    const args = mocks.startTimer.mock.calls[0];
    expect(args[1]).toBe('1');
    expect(args[2]).toBe('7');
    expect(args[6]).toBe(false); // not isSer
  });

  it('will not switch missions silently', async () => {
    mocks.sendToSer.mockResolvedValue(rowsRes([row('1', { isActive: true, timers: [{ start: '2026-12-14T09:00:00Z' }] }), row('2')]));
    const r = await POST(ev(7, { action: 'start', missionId: '2' }));
    expect(r.status).toBe(409);
    expect(mocks.startTimer).not.toHaveBeenCalled();

    const s = await POST(ev(7, { action: 'start', missionId: '2', switch: true }));
    expect(s.status).toBe(200);
    expect(mocks.stopTimer).toHaveBeenCalledTimes(1);
    expect(mocks.startTimer).toHaveBeenCalledTimes(1);
  });

  it('cannot touch a mission that is not the member\'s', async () => {
    mocks.sendToSer.mockResolvedValue(rowsRes([row('1')]));
    expect((await POST(ev(7, { action: 'start', missionId: '55' }))).status).toBe(404);
    expect(mocks.startTimer).not.toHaveBeenCalled();
  });
});
