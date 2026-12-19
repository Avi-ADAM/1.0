/**
 * The chat bot acts as the session user — never as the `userId` in the body.
 *
 * The workflow's tools run with `isInternalBot: true` (ownership checks
 * relaxed, some actions executed in-process under the admin token), so the id
 * in that context is the whole authorization story. These tests pin it to
 * `locals.uid`.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OwnKeyAccess } from '$lib/server/ai/ownKey/access';

const setMcpContext = vi.fn((..._a: unknown[]) => {});
const sendToSer = vi.fn(async (..._a: unknown[]) => ({}));
const runStart = vi.fn(async (..._a: any[]) => ({ status: 'success', result: { reply: 'ok' } }));
const getWorkflow = vi.fn((..._a: unknown[]) => ({ createRun: async () => ({ start: runStart, resume: runStart }) }));
const nonregGenerate = vi.fn(async () => ({ text: 'hi guest', response: { messages: [] } }));

vi.mock('$env/dynamic/private', () => ({ env: { GEMINI_API_KEY: 'test' } }));
vi.mock('$lib/translations', () => ({
  t: { get: (k: string) => k },
  translatorFor: async () => (k: string) => k
}));
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: (...a: unknown[]) => sendToSer(...a) }));
vi.mock('$lib/server/mcpContext', () => ({
  setMcpContext: (...a: unknown[]) => setMcpContext(...a),
  clearMcpContext: vi.fn()
}));
const ownKeyOf = vi.fn(async (_id: string): Promise<OwnKeyAccess | undefined> => undefined);
vi.mock('$lib/server/ai/ownKey/service', () => ({ ownKeyOf: (id: string) => ownKeyOf(id) }));
vi.mock('../../../mastra', () => ({ mastra: { getWorkflow: (...a: unknown[]) => getWorkflow(...a) } }));
vi.mock('../../../mastra/agents/nonreg-bot.js', () => ({
  createUnregisteredBotAgent: () => ({ generate: nonregGenerate })
}));

const { POST } = await import('./+server');
const { modelAccessFor } = await import('$lib/server/ai/ownKey/access');

function call(body: Record<string, unknown>, uid: string | false) {
  const request = new Request('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return POST({ request, fetch: vi.fn(), locals: { uid } } as any);
}

/** Every user id the tools were ever told to act as. */
function contextUserIds() {
  return setMcpContext.mock.calls.map(([ctx]: any[]) => String(ctx.userId));
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  setMcpContext.mockClear();
  sendToSer.mockClear();
  runStart.mockClear();
  getWorkflow.mockClear();
  nonregGenerate.mockClear();
  ownKeyOf.mockReset().mockResolvedValue(undefined);
});

describe('/api/chat identity', () => {
  it('acts as locals.uid when the body names another user', async () => {
    const res = await call({ userId: '99', messages: [{ role: 'user', content: 'שלום' }] }, '7');
    expect(res.status).toBe(200);

    expect(contextUserIds()).toEqual(['7']);
    expect(setMcpContext.mock.calls[0][0]).toMatchObject({ userId: '7', isInternalBot: true });
    expect(runStart).toHaveBeenCalledTimes(1);
    expect(runStart.mock.calls[0][0].inputData.userId).toBe('7');
  });

  it('ignores the legacy user.id the same way', async () => {
    await call({ user: { id: 99 }, payload: { text: 'hello', history: [] } }, '7');
    expect(contextUserIds()).toEqual(['7']);
    expect(runStart.mock.calls[0][0].inputData.userId).toBe('7');
  });

  it('reads the timer-edit missions of the session user, not the body user', async () => {
    await call({ userId: '99', messages: [{ role: 'user', content: 'edit my timer hours' }] }, '7');
    expect(sendToSer).toHaveBeenCalled();
    for (const [vars] of sendToSer.mock.calls as any[]) expect(vars).toEqual({ id: '7' });
  });

  it('a guest who names a user stays a guest', async () => {
    const res = await call({ userId: '99', messages: [{ role: 'user', content: 'hello' }] }, false);
    const body = await res.json();

    expect(body.agentType).toBe('nonregistered');
    expect(getWorkflow).not.toHaveBeenCalled();
    expect(sendToSer).not.toHaveBeenCalled();
    expect(contextUserIds()).toEqual(['anonymous']);
    expect((setMcpContext.mock.calls[0][0] as any).isInternalBot).toBe(false);
  });

  it('a signed-in user who sends no userId is still themselves', async () => {
    await call({ messages: [{ role: 'user', content: 'hello' }] }, '7');
    expect(contextUserIds()).toEqual(['7']);
  });
});

describe("/api/chat on the member's own key", () => {
  const KEY = 'sk-ant-not-a-real-key-0123456789';
  const mine = () => new OwnKeyAccess('anthropic', KEY);
  const ask = (extra: Record<string, unknown> = {}, uid: string | false = '7') =>
    call({ messages: [{ role: 'user', content: 'hello' }], ...extra }, uid);
  const input = () => (runStart.mock.calls as any[])[0][0].inputData;

  it('runs the turn on that key, which is in neither the input nor the answer', async () => {
    const key = mine();
    ownKeyOf.mockResolvedValue(key);
    let held: unknown;
    runStart.mockImplementationOnce(async () => {
      held = modelAccessFor('own');
      return { status: 'success', result: { reply: 'ok' } };
    });
    const text = await (await ask()).text();

    expect(ownKeyOf).toHaveBeenCalledWith('7');
    expect(held).toBe(key);
    expect(input().modelSource).toBe('own');
    expect(JSON.stringify(runStart.mock.calls) + JSON.stringify(setMcpContext.mock.calls) + text).not.toContain(KEY);
    expect(JSON.parse(text).ai).toEqual({ source: 'own', provider: 'Anthropic (Claude)' });
  });

  it('a key that cannot be read stops before any model', async () => {
    ownKeyOf.mockRejectedValue(new Error('store down'));
    const body = await (await ask()).json();
    expect(getWorkflow).not.toHaveBeenCalled();
    expect(body).toMatchObject({
      content: 'bot.ownKey.fail.unreadable',
      components: [{ type: 'own_key_stopped', props: { text: 'hello' } }]
    });
  });

  it.each([
    ['fails', { status: 'failed', error: new Error('x'), input: { message: 'private' } }],
    ['comes back empty', { status: 'success', result: { reply: '' } }]
  ])('a refused key stops when the run %s, with its reason and nothing else', async (_n, outcome) => {
    const key = mine();
    ownKeyOf.mockResolvedValue(key);
    runStart.mockImplementationOnce(async () => {
      key.failure = 'noCredit';
      return outcome as any;
    });
    const body = await (await ask()).json();
    expect(runStart).toHaveBeenCalledTimes(1);
    expect(body.content).toBe('bot.ownKey.fail.noCredit');
    expect(JSON.stringify(body)).not.toContain('private');
  });

  it('"through the site\'s model" sends that one message, alone, on the platform', async () => {
    ownKeyOf.mockResolvedValue(mine());
    await ask({
      platformOnce: true,
      messages: [
        { role: 'user', content: 'a secret', own: true },
        { role: 'user', content: 'hello' }
      ]
    });
    expect(input()).toMatchObject({ message: 'hello', history: [], modelSource: 'platform', standalone: true });
  });

  it('what was said on the own key stays off the platform after it is deleted', async () => {
    await ask({
      messages: [
        { role: 'user', content: 'older' },
        { role: 'user', content: 'a secret', own: true },
        { role: 'user', content: 'hello' }
      ]
    });
    expect(JSON.stringify(input().history)).toContain('older');
    expect(JSON.stringify(input())).not.toContain('a secret');
  });

  it('a failed platform run does not hand its input to the browser', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    runStart.mockResolvedValueOnce({ status: 'failed', input: { message: 'private' }, steps: {} } as any);
    expect(await (await ask()).text()).not.toContain('private');
  });

  it('a guest is never looked up', async () => {
    await ask({}, false);
    expect(ownKeyOf).not.toHaveBeenCalled();
  });
});
