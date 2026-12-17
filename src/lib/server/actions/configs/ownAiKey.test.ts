/** Who may set, test and delete a member's own AI key, and what may be said about it. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.AI_KEY_SECRET = 'unit-test-secret-unit-test-secret-1234';

const checkOwnKey = vi.fn(async (_a: any): Promise<string | null> => null);
vi.mock('../../../../mastra/lib/ownKeyModel', () => ({ checkOwnKey: (a: any) => checkOwnKey(a) }));
vi.mock('$lib/server/adminToken', () => ({ adminToken: () => 'service' }));

const { saveOwnAiKeyConfig, testOwnAiKeyConfig, deleteOwnAiKeyConfig } = await import('./ownAiKey');
const { AuthorizationEngine } = await import('../AuthorizationEngine.js');
const { openOwnKey } = await import('$lib/server/ai/ownKey/crypto');
const { withoutSealed } = await import('../StrapiClient.js');
const { printableParams } = await import('$lib/client/actionClient');

const KEY = 'sk-ant-not-a-real-key-0123456789';
const configs = [saveOwnAiKeyConfig, testOwnAiKeyConfig, deleteOwnAiKeyConfig];

/** A key store with one row per member. */
const rows = new Map<string, any>();
const execute = vi.fn(async (qid: string, v: any) => {
  const node = (r: any) => ({ id: r.id, attributes: r });
  if (qid === 'ownAiKeyRead') {
    const r = [...rows.values()].find((x) => x.userId === v.userId);
    return { data: { aiKeys: { data: r ? [node(r)] : [] } } };
  }
  if (qid === 'ownAiKeyCreate') {
    const r = { ...v, id: String(rows.size + 1) };
    rows.set(r.id, r);
    return { data: { createAiKey: { data: node(r) } } };
  }
  if (qid === 'ownAiKeyUpdate') {
    rows.set(v.id, { ...rows.get(v.id), ...v });
    return { data: { updateAiKey: { data: node(rows.get(v.id)) } } };
  }
  rows.delete(v.id);
  return { data: { deleteAiKey: { data: { id: v.id } } } };
});
let n = 0;
let me = '';
const run = (config: any, params: any = {}, userId = me) =>
  config.graphqlOperation({ userId, ...params }, { userId, jwt: 'j', lang: 'he' }, { strapi: { execute } });
const codeOf = (p: Promise<unknown>) => p.then(() => 'ok', (e) => e.code);

beforeEach(() => {
  rows.clear();
  execute.mockClear();
  checkOwnKey.mockReset().mockResolvedValue(null);
  me = `m${++n}`; // the pace is counted per member
});

describe('ownership', () => {
  it.each(configs)('$key: the member alone, from their own session', async (config) => {
    expect(config.access).toEqual(['user']);
    const auth = new AuthorizationEngine({ execute } as any);
    const ctx = { userId: '7', jwt: 'j', lang: 'he' } as any;
    expect((await auth.authorize('7', config.authRules, { userId: '7' }, ctx)).authorized).toBe(true);
    expect((await auth.authorize('7', config.authRules, { userId: '8' }, ctx)).authorized).toBe(false);
  });

  it('the row is the session’s, whatever the parameter says', async () => {
    await (saveOwnAiKeyConfig as any).graphqlOperation(
      { userId: 'someone-else', provider: 'anthropic', key: KEY },
      { userId: me, jwt: 'j', lang: 'he' },
      { strapi: { execute } }
    );
    expect([...rows.values()].map((r) => r.userId)).toEqual([me]);
  });
});

describe('saving', () => {
  it('stores it sealed and answers with the last four characters', async () => {
    const res = await run(saveOwnAiKeyConfig, { provider: 'anthropic', key: ` ${KEY} ` });
    const [row] = [...rows.values()];
    expect(JSON.stringify([res, row])).not.toContain(KEY);
    expect(JSON.stringify(res)).toContain(KEY.slice(-4));
    expect(JSON.stringify(res)).not.toContain(row.cipher);
    expect(openOwnKey(row.cipher, me, 'anthropic')).toBe(KEY);
  });

  it('refuses a key that does not work, saying why and not which', async () => {
    checkOwnKey.mockResolvedValue('noCredit');
    const e: any = await run(saveOwnAiKeyConfig, { provider: 'anthropic', key: KEY }).catch((x: any) => x);
    expect([e.code, e.details]).toEqual(['OWN_KEY_NOT_WORKING', { reason: 'noCredit' }]);
    expect(JSON.stringify(e) + e.stack).not.toContain(KEY);
    expect(rows.size).toBe(0);
  });

  it('never hands one provider’s key to another', async () => {
    expect(await codeOf(run(saveOwnAiKeyConfig, { provider: 'openai', key: KEY }))).toBe('INVALID_KEY_PROVIDER');
    expect(await codeOf(run(saveOwnAiKeyConfig, { provider: 'mistral', key: KEY }))).toBe('INVALID_PROVIDER');
    expect(await codeOf(run(saveOwnAiKeyConfig, { provider: 'openai', key: 'short' }))).toBe('INVALID_KEY_SHAPE');
    expect(checkOwnKey).not.toHaveBeenCalled();
  });

  it('a store failure carries neither the key nor the envelope', async () => {
    execute.mockRejectedValue(new Error(`variables: ${KEY}`));
    const e: any = await run(saveOwnAiKeyConfig, { provider: 'anthropic', key: KEY }).catch((x: any) => x);
    execute.mockReset();
    expect(e.code).toBe('OWN_KEY_STORE_FAILED');
    expect(JSON.stringify(e) + e.stack + e.cause).not.toContain(KEY);
  });
});

it('tests are paced', async () => {
  const codes = [];
  for (let i = 0; i < 11; i++) codes.push(await codeOf(run(testOwnAiKeyConfig, { provider: 'anthropic', key: KEY })));
  expect(codes.filter((c) => c === 'ok')).toHaveLength(10);
  expect(codes[10]).toBe('OWN_KEY_TOO_MANY_TESTS');
});

it('neither console prints it: not the browser’s parameters, not the server’s query variables', () => {
  expect(printableParams('saveOwnAiKey', { userId: '7', key: KEY })).toEqual({ userId: '7', key: '[hidden]' });
  expect(printableParams('createTask', { key: 'x' })).toEqual({ key: 'x' });
  expect(withoutSealed({ userId: '7', cipher: 'v1.a.b.c' })).toEqual({ userId: '7', cipher: '[sealed]' });
});
