/**
 * The models a member's own key runs on (docs/inprogress/PLAN_OWN_AI_KEY.md).
 * Only the provider the key belongs to is ever called.
 */
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import type { OwnKeyFailure, OwnKeyProvider } from '../../lib/ai/ownKey';
import { classifyFailure, type OwnKeyAccess } from '../../lib/server/ai/ownKey/access';

/**
 * Walked in order, all on the member's key. The member pays for every call and
 * one answer takes two to six of them, so these are the providers' small models.
 * `OWN_KEY_MODEL_OPENAI` / `_ANTHROPIC` / `_GOOGLE` (comma list) replaces a row.
 */
const DEFAULT_MODELS: Record<OwnKeyProvider, readonly string[]> = {
  openai: ['gpt-5.4-mini'],
  anthropic: ['claude-haiku-5-5'],
  google: ['gemini-3-flash-preview', 'gemini-3.1-flash-lite']
};

/** Written out so an env such as OPENAI_BASE_URL can never send a member's key elsewhere. */
const BASE_URL: Record<OwnKeyProvider, string> = {
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com/v1',
  google: 'https://generativelanguage.googleapis.com/v1beta'
};

const TIMEOUT_MS = 60_000;

export function ownKeyModelIds(provider: OwnKeyProvider): string[] {
  const ids = (process.env[`OWN_KEY_MODEL_${provider.toUpperCase()}`] ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return ids.length ? ids : [...DEFAULT_MODELS[provider]];
}

/**
 * Where the provider is called. `OWN_KEY_STUB_URL` points local development at
 * a stand-in (scripts/own-key-stub.mjs); ignored in production and for any
 * address that is not this machine.
 */
export function ownKeyBaseUrl(provider: OwnKeyProvider): string {
  const stub = process.env.OWN_KEY_STUB_URL;
  if (stub && process.env.NODE_ENV !== 'production') {
    try {
      const u = new URL(stub);
      if (['localhost', '127.0.0.1'].includes(u.hostname)) return `${u.origin}/${provider}`;
    } catch {
      /* not an address — the real provider */
    }
  }
  return BASE_URL[provider];
}

/**
 * Notes why a call failed, and replaces the provider's error with ours before
 * the SDK, Mastra or a logger sees it: OpenAI quotes the ends of a wrong key in
 * its message, and that text would reach the logs.
 */
export function ownKeyFetch(access: OwnKeyAccess, fetchFn: typeof fetch = (i, o) => globalThis.fetch(i, o)): typeof fetch {
  return async (input, init) => {
    const deadline = AbortSignal.timeout(TIMEOUT_MS);
    const signal = init?.signal ? AbortSignal.any([init.signal, deadline]) : deadline;
    let res: Response;
    try {
      res = await fetchFn(input, { ...init, signal });
    } catch {
      access.failure = 'providerDown';
      throw new Error('own-key:providerDown');
    }
    if (res.ok) {
      access.failure = null;
      return res;
    }
    const code = classifyFailure(res.status, await res.text().catch(() => ''));
    access.failure = code;
    return new Response(
      JSON.stringify({ type: 'error', error: { type: code, message: `own-key:${code}`, code: res.status, status: code } }),
      { status: res.status, headers: { 'content-type': 'application/json' } }
    );
  };
}

function ownKeyModel(access: OwnKeyAccess, modelId: string) {
  const settings = {
    apiKey: access.reveal(),
    baseURL: ownKeyBaseUrl(access.provider),
    fetch: ownKeyFetch(access)
  };
  switch (access.provider) {
    case 'openai':
      // Chat Completions, not Responses: the latter keeps each answer at OpenAI by default.
      return createOpenAI(settings).chat(modelId);
    case 'anthropic':
      return createAnthropic(settings)(modelId);
    case 'google':
      return createGoogleGenerativeAI(settings)(modelId);
  }
}

export function createOwnKeyChain(access: OwnKeyAccess) {
  return ownKeyModelIds(access.provider).map((id) => ({ model: ownKeyModel(access, id), maxRetries: 1 }));
}

/**
 * "Test this key": one tiny real call on each model in turn until one answers —
 * listing models would pass for a key with no credit. Null = it works.
 */
export async function checkOwnKey(access: OwnKeyAccess): Promise<OwnKeyFailure | null> {
  let reason: OwnKeyFailure = 'providerDown';
  for (const { model } of createOwnKeyChain(access)) {
    try {
      await model.doGenerate({
        prompt: [{ role: 'user', content: [{ type: 'text', text: 'Reply with the word OK.' }] }],
        maxOutputTokens: 64
      } as any);
      return null;
    } catch {
      reason = access.failure ?? 'rejected';
      // The same key fails the same way on the next model.
      if (reason === 'invalidKey' || reason === 'noCredit') return reason;
    }
  }
  return reason;
}
