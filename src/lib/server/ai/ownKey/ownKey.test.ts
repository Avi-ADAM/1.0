/**
 * The member's own AI key: sealed at rest, opened only for its owner, never
 * printed, and never replaced by the platform's models (PLAN_OWN_AI_KEY).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { inspect } from 'node:util';
import { openOwnKey, ownKeysEnabled, sealOwnKey } from './crypto';
import { classifyFailure, modelAccessFor, OwnKeyAccess, runWithModelAccess } from './access';
import { deleteOwnKey, loadOwnKey, ownKeyStatus, saveOwnKey } from './store';
import { providerOfKey } from '$lib/ai/ownKey';

const RAW = 'sk-test-0123456789abcdefWXYZ';
const SECRET = 's'.repeat(40);

/** Strapi's ai-key collection, as the store's qids see it. */
function fakeStrapi() {
  const rows = new Map<string, any>();
  let next = 1;
  const calls: [string, any][] = [];
  const run = async (qid: string, v: any) => {
    calls.push([qid, v]);
    if (qid === 'ownAiKeyRead')
      return { data: { aiKeys: { data: [...rows.values()].filter((r) => r.attributes.userId === v.userId) } } };
    if (qid === 'ownAiKeyCreate') {
      const id = String(next++);
      rows.set(id, { id, attributes: { ...v } });
    } else if (qid === 'ownAiKeyUpdate') {
      const { id, ...rest } = v;
      Object.assign(rows.get(id).attributes, rest);
    } else if (qid === 'ownAiKeyDelete') rows.delete(v.id);
    return { data: {} };
  };
  return { run, rows, calls };
}

beforeEach(() => {
  vi.stubEnv('AI_KEY_SECRET', SECRET);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllEnvs());

describe('sealing', () => {
  it('opens for the same member and provider only', () => {
    const sealed = sealOwnKey(RAW, '7', 'openai');
    expect(sealed).not.toContain(RAW);
    expect(openOwnKey(sealed, '7', 'openai')).toBe(RAW);
    expect(() => openOwnKey(sealed, '8', 'openai')).toThrow();
    expect(() => openOwnKey(sealed, '7', 'google')).toThrow();
  });

  it('does not open when changed, or under another secret', () => {
    const sealed = sealOwnKey(RAW, '7', 'openai');
    const [v, iv, ct, tag] = sealed.split('.');
    expect(() => openOwnKey([v, iv, (ct[0] === 'A' ? 'B' : 'A') + ct.slice(1), tag].join('.'), '7', 'openai')).toThrow();
    expect(() => openOwnKey([v, iv, ct, tag.slice(0, 6)].join('.'), '7', 'openai')).toThrow();
    vi.stubEnv('AI_KEY_SECRET', 'x'.repeat(40));
    expect(() => openOwnKey(sealed, '7', 'openai')).toThrow();
  });

  it('is never the same twice', () => {
    expect(sealOwnKey(RAW, '7', 'openai')).not.toBe(sealOwnKey(RAW, '7', 'openai'));
  });

  it('a short secret is an error, not "off"', async () => {
    vi.stubEnv('AI_KEY_SECRET', 'short');
    expect(ownKeysEnabled()).toBe(true);
    expect(() => sealOwnKey(RAW, '7', 'openai')).toThrow();
  });
});

describe('the store', () => {
  it('keeps the envelope and the last four characters, never the key', async () => {
    const { run, rows, calls } = fakeStrapi();
    const status = await saveOwnKey(run, '7', 'openai', RAW);
    expect(status).toMatchObject({ provider: 'openai', last4: 'WXYZ' });
    expect(JSON.stringify([...rows.values()])).not.toContain(RAW);
    expect(JSON.stringify(calls)).not.toContain(RAW);
    expect(JSON.stringify(await ownKeyStatus(run, '7'))).not.toMatch(/v1\.|cipher/);
  });

  it('replaces in place and deletes the row', async () => {
    const { run, rows } = fakeStrapi();
    await saveOwnKey(run, '7', 'openai', RAW);
    await saveOwnKey(run, '7', 'anthropic', 'sk-ant-another-key-of-mine-1234');
    expect(rows.size).toBe(1);
    expect((await loadOwnKey(run, '7'))?.reveal()).toBe('sk-ant-another-key-of-mine-1234');
    await deleteOwnKey(run, '7');
    expect(rows.size).toBe(0);
    expect(await loadOwnKey(run, '7')).toBeUndefined();
  });

  it("one member never reaches another's key", async () => {
    const { run, rows } = fakeStrapi();
    await saveOwnKey(run, '7', 'openai', RAW);
    expect(await loadOwnKey(run, '8')).toBeUndefined();
    await deleteOwnKey(run, '8');
    expect(rows.size).toBe(1);
    // The envelope moved onto another member's row does not open there.
    rows.get('1').attributes.userId = '8';
    await expect(loadOwnKey(run, '8')).rejects.toMatchObject({ code: 'unreadable' });
  });

  it('a store that fails stops the turn instead of reading as "no key"', async () => {
    await expect(loadOwnKey(async () => ({ errors: [{}] }), '7')).rejects.toMatchObject({ code: 'unreadable' });
    await expect(
      loadOwnKey(async () => {
        throw new Error('down');
      }, '7')
    ).rejects.toMatchObject({ code: 'unreadable' });
  });

  it('without AI_KEY_SECRET nothing is asked and nothing changes', async () => {
    vi.stubEnv('AI_KEY_SECRET', '');
    const run = vi.fn();
    expect(await loadOwnKey(run, '7')).toBeUndefined();
    expect(run).not.toHaveBeenCalled();
  });
});

describe('the key in memory', () => {
  const access = new OwnKeyAccess('openai', RAW);

  it('prints and serialises without itself', () => {
    for (const text of [JSON.stringify({ access }), String(access), inspect({ access }, { depth: 9, showHidden: true })]) {
      expect(text).not.toContain(RAW);
    }
  });

  it('is at hand only inside its own turn, and its absence is an error', async () => {
    expect(() => modelAccessFor('own')).toThrow('own-key:unreadable');
    expect(modelAccessFor('platform')).toBeUndefined();
    const [a, b] = await Promise.all([
      runWithModelAccess(access, async () => {
        await new Promise((r) => setTimeout(r, 5));
        return modelAccessFor('own');
      }),
      runWithModelAccess(undefined, async () => modelAccessFor('platform'))
    ]);
    expect(a).toBe(access);
    expect(b).toBeUndefined();
  });
});

describe('reading a refusal', () => {
  it.each([
    [401, '', 'invalidKey'],
    [400, '{"error":{"message":"API key not valid. Please pass a valid API key."}}', 'invalidKey'],
    [429, '{"error":{"code":"insufficient_quota"}}', 'noCredit'],
    [400, 'Your credit balance is too low to access the Anthropic API', 'noCredit'],
    [429, '', 'rateLimited'],
    [403, '', 'notAllowed'],
    [404, '', 'modelUnavailable'],
    [529, '', 'providerDown'],
    [0, '', 'providerDown'],
    [400, 'max_tokens too large', 'rejected']
  ])('%i %s → %s', (status, body, code) => expect(classifyFailure(status, body)).toBe(code));

  it('knows whose key a key is', () => {
    expect(providerOfKey('sk-ant-x')).toBe('anthropic');
    expect(providerOfKey('sk-proj-x')).toBe('openai');
    expect(providerOfKey('AIzaX')).toBe('google');
    expect(providerOfKey('AQ.something')).toBeNull();
  });
});
