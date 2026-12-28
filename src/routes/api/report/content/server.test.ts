import { beforeEach, describe, expect, it, vi } from 'vitest';

const env: Record<string, string> = {};
const { execute } = vi.hoisted(() => ({ execute: vi.fn() }));
vi.mock('$env/dynamic/private', () => ({ env }));
vi.mock('$lib/server/actions/index.js', () => ({ strapiClient: { execute } }));

const { resetReportLimits } = await import('$lib/server/report/limit');
const { POST } = await import('./+server');

const send = (body: unknown, uid: string | false = '12') =>
  (POST as any)({
    request: new Request('https://www.1lev1.com/api/report/content', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }),
    locals: { uid },
    fetch: vi.fn(),
    getClientAddress: () => '203.0.113.7'
  }) as Promise<Response>;
const good = { type: 'user', id: '7', reason: 'spam', words: 'see the last line', page: '/user/7?x=1', lang: 'he', reply: true };
const saved = () => execute.mock.calls.find((c) => c[0] === 'contentReportCreate')?.[1].data;

let telegram: string[];
beforeEach(() => {
  env.CONTENT_REPORTS = 'on';
  env.REPORT_AI_KEY = '';
  resetReportLimits();
  telegram = [];
  execute.mockReset();
  execute.mockImplementation(async (qid: string) => {
    if (qid === 'reportItemUser') return { data: { usersPermissionsUser: { data: { id: '7', attributes: { username: 'Dana', bio: 'the words' } } } } };
    if (qid === 'contentReportCreate') return { data: { createContentReport: { data: { id: '41' } } } };
    return { data: { contentReports: { data: [] } } };
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: RequestInit) => {
      telegram.push(JSON.parse(String(init.body)).text);
      return new Response('{}');
    })
  );
});

describe('/api/report/content', () => {
  it('is not there while it is switched off', async () => {
    env.CONTENT_REPORTS = '';
    expect((await send(good)).status).toBe(404);
    expect(execute).not.toHaveBeenCalled();
  });

  it('saves what the server read, from the session', async () => {
    const res = await send({ ...good, reporterId: '99', authors: ['1'], copy: { text: 'made up' } });
    expect(await res.json()).toEqual({ success: true, id: '41' });
    expect(saved()).toMatchObject({ reporterId: '12', authors: ['7'], copy: { text: 'the words' }, page: '/user/7', held: false, wantsReply: true });
  });

  it('tells Telegram that there is a report, and nothing of it', async () => {
    await send({ ...good, reason: 'danger' });
    expect(telegram).toHaveLength(1);
    expect(telegram[0]).toContain('#41');
    for (const secret of ['Dana', 'the words', 'see the last line', '12', 'user']) expect(telegram[0].includes(secret)).toBe(false);
  });

  it('answers first, and lets the AI look only with a key of its own', async () => {
    env.REPORT_AI_KEY = 'paid';
    const asked: any[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init: RequestInit) => {
        if (String(url).includes('api.telegram.org')) telegram.push(JSON.parse(String(init.body)).text);
        else asked.push(JSON.parse(String(init.body)));
        return Response.json({ candidates: [{ content: { parts: [{ text: '{"kind":"threat","certain":true}' }] } }] });
      })
    );
    const row = { id: '41', attributes: { itemType: 'user', itemId: '7', status: 'new', authors: [], held: false, log: [] } };
    const before = execute.getMockImplementation()!;
    execute.mockImplementation(async (qid: string, ...rest: any[]) => (qid === 'contentReportById' ? { data: { contentReport: { data: row } } } : before(qid, ...rest)));
    expect(await (await send(good)).json()).toEqual({ success: true, id: '41' });
    await vi.waitFor(() => expect(telegram).toHaveLength(2));
    const written = execute.mock.calls.find((c) => c[0] === 'contentReportUpdate')?.[1];
    expect(written).toMatchObject({ id: '41', data: { held: true, heldUntil: null } });
    // What was reported goes to the AI, and what the reporter wrote does not.
    expect(JSON.stringify(asked[0])).toContain('the words');
    expect(JSON.stringify(asked[0]).includes('see the last line')).toBe(false);
    expect(telegram[1].includes('Dana') || telegram[1].includes('the words')).toBe(false);
  });

  it('refuses what is not a report', async () => {
    expect((await send('not json')).status).toBe(400);
    expect((await send({ ...good, reason: 'because' })).status).toBe(400);
    expect((await send({ ...good, type: 'decision' })).status).toBe(400);
    expect((await send({ reason: 'spam', page: '/' })).status).toBe(400);
    expect(saved()).toBeUndefined();
  });

  it('says so when it was not saved', async () => {
    execute.mockRejectedValue(new Error('down'));
    expect((await send(good)).status).toBe(502);
    expect(telegram).toHaveLength(0);
  });

  it('has a limit for a guest too', async () => {
    let last = 200;
    for (let i = 0; i < 12; i++) last = (await send(good, false)).status;
    expect(last).toBe(429);
  });
});
