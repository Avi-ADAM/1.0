/**
 * A whole chat turn on a member's own key, through the real workflow and agents:
 * only that provider is called, whatever happens, and the key is in none of what
 * Mastra keeps, returns or prints (PLAN_OWN_AI_KEY).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Mastra } from '@mastra/core/mastra';
import { LibSQLStore } from '@mastra/libsql';

vi.mock('$env/dynamic/private', () => ({ env: {} }));

import { OwnKeyAccess, runWithModelAccess } from '../../lib/server/ai/ownKey/access';
import type { OwnKeyProvider } from '../../lib/ai/ownKey';
import { createModelChain } from './createModel';
import { checkOwnKey, ownKeyBaseUrl } from './ownKeyModel';
import { buildChatMemoryScope } from './chatMemory';
import { chatWorkflow } from '../workflows/chat-workflow';
import { delegateToAgentTool } from '../tools/delegateToAgentTool';
import { runWithMcpContext } from '../../lib/server/mcpContext';

const RAW = 'sk-own-0123456789-secret-tail';
const INTENT = '{"type":"general","confidence":0.9,"details":{"action":"help"}}';
const HOSTS: Record<OwnKeyProvider, string> = {
  openai: 'api.openai.com',
  anthropic: 'api.anthropic.com',
  google: 'generativelanguage.googleapis.com'
};

const answer = (host: string, text: string) =>
  host === HOSTS.openai
    ? {
        id: 'x', object: 'chat.completion', created: 0, model: 'm',
        choices: [{ index: 0, message: { role: 'assistant', content: text }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 }
      }
    : host === HOSTS.anthropic
      ? {
          id: 'x', type: 'message', role: 'assistant', model: 'm', content: [{ type: 'text', text }],
          stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }
        }
      : {
          candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason: 'STOP', index: 0 }],
          usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 }
        };

let calls: { host: string; key: string }[] = [];
let printed: string[] = [];
/** Status for the n-th call; 200 when absent. */
let statuses: (n: number) => number = () => 200;

beforeEach(() => {
  calls = [];
  printed = [];
  statuses = () => 200;
  // The platform's keys are all there, so a fallback would show as a call.
  vi.stubEnv('GEMINI_API_KEY', 'platform-gemini');
  vi.stubEnv('GROQ_API_KEY', 'platform-groq');
  vi.stubEnv('NVIDIA_API_KEY', 'platform-nvidia');
  vi.stubEnv('OWN_KEY_STUB_URL', '');
  for (const m of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    vi.spyOn(console, m).mockImplementation((...a: unknown[]) => void printed.push(a.map((x) => (x instanceof Error ? x.stack : JSON.stringify(x))).join(' ')));
  }
  vi.stubGlobal('fetch', async (input: any, init: any) => {
    const url = new URL(typeof input === 'string' ? input : (input.url ?? input));
    const h = new Headers(init?.headers);
    const key = h.get('x-api-key') || h.get('x-goog-api-key') || (h.get('authorization') ?? '').replace(/^Bearer /i, '');
    expect(url.href).not.toContain(RAW);
    const status = statuses(calls.push({ host: url.host, key }) - 1);
    if (status !== 200)
      return new Response(JSON.stringify({ error: { message: `Incorrect API key provided: ${key}` } }), { status });
    return new Response(JSON.stringify(answer(url.host, calls.length === 1 ? INTENT : 'hello back')), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function turn(access: OwnKeyAccess | undefined, modelSource: 'own' | 'platform' = 'own') {
  const storage = new LibSQLStore({ id: 't', url: ':memory:' });
  const mastra = new Mastra({ workflows: { chatWorkflow }, storage, logger: false });
  const run = await mastra.getWorkflow('chatWorkflow').createRun();
  const result: any = await runWithModelAccess(access, () =>
    run.start({ inputData: { message: 'hi', history: [], userId: '7', language: 'en', modelSource } })
  );
  const kept = await (await storage.getStore('workflows'))!.listWorkflowRuns({});
  return { result, kept };
}

describe.each(Object.keys(HOSTS) as OwnKeyProvider[])('a chat turn on a %s key', (provider) => {
  it('is answered by that provider alone, with the member’s key', async () => {
    const { result } = await turn(new OwnKeyAccess(provider, RAW));
    expect(result.status).toBe('success');
    expect(result.result.reply).toBe('hello back');
    expect(calls.length).toBeGreaterThanOrEqual(2);
    for (const c of calls) expect(c).toEqual({ host: HOSTS[provider], key: RAW });
  });

  it('a refused key stops the turn: no platform model is called', async () => {
    statuses = () => 401;
    const access = new OwnKeyAccess(provider, RAW);
    const { result } = await turn(access);
    expect(result.status).toBe('failed');
    expect(access.failure).toBe('invalidKey');
    expect(calls.length).toBeGreaterThan(0);
    expect(new Set(calls.map((c) => c.host))).toEqual(new Set([HOSTS[provider]]));
  });

  it('failing after the intent step stops the turn as well', { timeout: 60_000 }, async () => {
    statuses = (n) => (n === 0 ? 200 : 503);
    const access = new OwnKeyAccess(provider, RAW);
    const { result } = await turn(access);
    expect(result.status).toBe('failed');
    expect(access.failure).toBe('providerDown');
    expect(new Set(calls.map((c) => c.host))).toEqual(new Set([HOSTS[provider]]));
  });

  it('leaves the key in nothing that is stored, returned or printed', async () => {
    for (const s of [200, 401]) {
      statuses = () => s;
      const { result, kept } = await turn(new OwnKeyAccess(provider, RAW));
      expect(kept.total).toBe(1);
      expect(JSON.stringify(kept)).not.toContain(RAW);
      expect(JSON.stringify(result)).not.toContain(RAW);
      expect(String(result.error?.message ?? '')).not.toContain(RAW);
    }
    expect(printed.join('\n')).not.toContain(RAW);
  });
});

describe('no silent fallback', () => {
  it('a turn marked "own" with no key at hand fails without calling anyone', async () => {
    const { result } = await turn(undefined);
    expect(result.status).toBe('failed');
    expect(calls).toEqual([]);
  });

  it('a delegated agent does not reach for the platform key', async () => {
    const out: any = await runWithMcpContext({ userId: '7', fetchInstance: fetch, modelSource: 'own' } as any, () =>
      (delegateToAgentTool as any).execute({ agentType: 'navigation', userMessage: 'go home' }, {})
    );
    expect(out.success).toBe(false);
    expect(calls).toEqual([]);
  });

  it('the chain of an own key holds that provider only; without one it is the platform’s', () => {
    const own = createModelChain(new OwnKeyAccess('openai', RAW)).map((m: any) => m.model.provider);
    expect(own).toEqual(['openai.chat']);
    const platform = createModelChain().map((m: any) => m.model.provider);
    expect(platform.length).toBeGreaterThan(1);
    expect(platform.join()).toContain('google');
  });
});

describe('the platform turn', () => {
  it('runs as before for a member with no key', async () => {
    const { result } = await turn(undefined, 'platform');
    expect(result.status).toBe('success');
    expect(calls[0]).toEqual({ host: HOSTS.google, key: 'platform-gemini' });
  });
});

describe('testing a key', () => {
  it('null when it answers, our own code when it does not', async () => {
    expect(await checkOwnKey(new OwnKeyAccess('anthropic', RAW))).toBeNull();
    statuses = () => 401;
    expect(await checkOwnKey(new OwnKeyAccess('anthropic', RAW))).toBe('invalidKey');
  });
});

describe('where a key may be sent', () => {
  it('the stub is for this machine, outside production', () => {
    vi.stubEnv('OWN_KEY_STUB_URL', 'http://127.0.0.1:4899');
    expect(ownKeyBaseUrl('openai')).toBe('http://127.0.0.1:4899/openai');
    vi.stubEnv('OWN_KEY_STUB_URL', 'https://evil.example');
    expect(ownKeyBaseUrl('openai')).toBe('https://api.openai.com/v1');
    vi.stubEnv('OWN_KEY_STUB_URL', 'http://127.0.0.1:4899');
    vi.stubEnv('NODE_ENV', 'production');
    expect(ownKeyBaseUrl('openai')).toBe('https://api.openai.com/v1');
  });
});

describe('memory', () => {
  it('a conversation on an own key has its own thread and profile', async () => {
    vi.resetModules();
    vi.stubEnv('MASTRA_DB_URL', 'file::memory:?cache=shared');
    const mod = await import('./chatMemory');
    const own = mod.buildChatMemoryScope('7', 'abcdefgh', undefined, 'own')!;
    const platform = mod.buildChatMemoryScope('7', 'abcdefgh')!;
    expect(own.thread.id).not.toBe(platform.thread.id);
    expect(own.resource).not.toBe(platform.resource);
    expect(mod.buildChatMemoryScope('7', '.own-abcdefgh')!.thread.id).toBe('u7-default');
  });
  it('is off without a durable store', () => expect(buildChatMemoryScope('7', 'abcdefgh')).toBeUndefined());
});
