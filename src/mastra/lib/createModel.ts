import { config as loadDotenv } from 'dotenv';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import { createOpenAI } from '@ai-sdk/openai';
import { IMPORT_MODELS } from '../../lib/ai/importModels.js';
import { isOwnKeyAccess, type ModelAccess } from '../../lib/server/ai/ownKey/access';
import { createOwnKeyChain } from './ownKeyModel';

/**
 * Per-call deadline for the import-only models (see createGoogleModel): long
 * enough for the starter plan, the larger of the two calls; short enough that a
 * hung model still leaves the fallback time to answer.
 */
export const IMPORT_MODEL_TIMEOUT_MS = 25_000;

loadDotenv();

function getEnvValue(key: string) {
  return process.env[key];
}

function resolveGoogleApiKey(apiKey?: string) {
  return (
    apiKey ||
    getEnvValue('GEMINI_API_KEY') ||
    getEnvValue('GOOGLE_GENERATIVE_AI_API_KEY') ||
    getEnvValue('GOOGLE_API') ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.GOOGLE_API ||
    ''
  );
}

function resolveGroqApiKey(apiKey?: string) {
  return (
    apiKey ||
    getEnvValue('GROQ_API_KEY') ||
    getEnvValue('GROQ') ||
    process.env.GROQ_API_KEY ||
    process.env.GROQ ||
    ''
  );
}

function resolveNvidiaApiKey(apiKey?: string) {
  return (
    apiKey ||
    getEnvValue('NVIDIA_API_KEY') ||
    getEnvValue('TOGETHER_API_KEY') ||
    process.env.NVIDIA_API_KEY ||
    process.env.TOGETHER_API_KEY ||
    ''
  );
}

export function hasNvidiaModelConfig(apiKey?: string) {
  return Boolean(resolveNvidiaApiKey(apiKey));
}

export function createNvidiaModel(
  apiKey?: string,
  modelId: string = 'meta/llama-3.1-8b-instruct'
) {
  const resolvedApiKey = resolveNvidiaApiKey(apiKey);

  if (!resolvedApiKey) {
    throw new Error(
      'Missing NVIDIA API key. Set NVIDIA_API_KEY or TOGETHER_API_KEY.'
    );
  }

  // Using NVIDIA API via OpenAI-compatible endpoint (chat/completions, not responses)
  const nvidia = createOpenAI({
    apiKey: resolvedApiKey,
    baseURL: 'https://integrate.api.nvidia.com/v1',
    // (`compatibility: 'compatible'` was here; the installed @ai-sdk/openai no longer has the option.)
  });
  // Use .chat() explicitly to avoid the new Responses API endpoint
  return nvidia.chat(modelId);
}

export function hasGroqModelConfig(apiKey?: string) {
  return Boolean(resolveGroqApiKey(apiKey));
}

export function hasGoogleModelConfig(apiKey?: string) {
  return Boolean(resolveGoogleApiKey(apiKey));
}

export function createGoogleModel(
  apiKey?: string,
  modelId: string = 'gemini-flash-lite-latest',
  options?: { thinkingBudget?: number; timeoutMs?: number }
) {
  const resolvedApiKey = resolveGoogleApiKey(apiKey);

  if (!resolvedApiKey) {
    throw new Error(
      'Missing Google AI API key. Set GEMINI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY.'
    );
  }

  // A busy free-tier model does not always answer 503 quickly — measured
  // 2026-12-01, gemini-4-hydrogen / 3.8-flash sometimes held the request for
  // 60-160s before failing. A per-call deadline turns that hang into an error
  // the fallback chain can move past.
  const timeoutMs = options?.timeoutMs;
  const google = createGoogleGenerativeAI({
    apiKey: resolvedApiKey,
    ...(timeoutMs
      ? {
          fetch: (input: RequestInfo | URL, init?: RequestInit) => {
            const deadline = AbortSignal.timeout(timeoutMs);
            const signal = init?.signal ? AbortSignal.any([init.signal, deadline]) : deadline;
            return globalThis.fetch(input, { ...init, signal });
          }
        }
      : {})
  });

  // Pass providerOptions to disable thinking (thinkingBudget=0) to avoid
  // errors when the model returns thinking tokens alongside tool calls
  const providerOptions = options?.thinkingBudget !== undefined
    ? {
        google: {
          thinkingConfig: {
            thinkingBudget: options.thinkingBudget,
          },
        },
      }
    : undefined;

  // NOTE: the installed @ai-sdk/google takes the model id only, so this second
  // argument (and the thinking budget in it) is ignored today. Kept as it was;
  // passing providerOptions at call time is what would make it count.
  return (google as any)(modelId, providerOptions ? { providerOptions } : undefined);
}

/**
 * The Gemini models an agent walks through, in order. The primary is the
 * strongest; it is also the one Google most often answers with
 * 503 "This model is currently experiencing high demand". The second is a
 * different model family, so it is rarely overloaded at the same moment —
 * measured on 2026-10-06/07: while 3-flash-preview returned 503, 3.1-flash-lite
 * answered in ~1s and called tools correctly.
 */
export const CHAT_GEMINI_MODELS = ['gemini-3-flash-preview', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'] as const;

type ModelChain = Array<{ model: ReturnType<typeof createGoogleModel>; maxRetries: number }>;

/**
 * An ordered fallback chain for a Mastra `Agent`'s `model`. Mastra moves to the
 * next entry when a call fails, so a busy model costs one quick retry, not the
 * user's answer.
 *
 * Pass the chain, never a single model: creating a model never throws — only
 * calling it does — so a `try/catch` around `createGoogleModel` falls back
 * from nothing.
 *
 * A member's own key (`OwnKeyAccess`) gets a chain of that provider alone: none
 * of the platform's keys may stand behind it, or a failure would quietly send
 * the conversation where the member asked it not to go.
 */
export function createModelChain(
  apiKey?: ModelAccess,
  options: {
    nvidiaModel?: string;
    /** Gemini ids to walk instead of CHAT_GEMINI_MODELS (e.g. only the fast lite models). */
    geminiModels?: readonly string[];
    /** Per-call deadline on each Gemini model, so a hung model falls through instead of holding the answer. */
    timeoutMs?: number;
    /** Retries per Gemini model (default 1). */
    maxRetries?: number;
    /** Leave out the Groq / NVIDIA tail — for a caller that must answer fast or not at all. */
    geminiOnly?: boolean;
  } = {}
): ModelChain {
  if (isOwnKeyAccess(apiKey)) return createOwnKeyChain(apiKey) as unknown as ModelChain;
  const chain: ModelChain = [];
  if (hasGoogleModelConfig(apiKey)) {
    // One retry each: a 503 comes back fast, and the next model is the better retry.
    for (const id of options.geminiModels ?? CHAT_GEMINI_MODELS) {
      chain.push({
        model: createGoogleModel(apiKey, id, { thinkingBudget: 0, timeoutMs: options.timeoutMs }),
        maxRetries: options.maxRetries ?? 1
      });
    }
  }
  if (options.geminiOnly && chain.length) return chain;
  if (hasGroqModelConfig()) {
    chain.push({ model: createGroqModel() as any, maxRetries: 1 });
  }
  if (hasNvidiaModelConfig(apiKey)) {
    chain.push({ model: createNvidiaModel(apiKey, options.nvidiaModel) as any, maxRetries: 1 });
  }
  if (chain.length === 0) {
    throw new Error('No AI model provider configured. Set GEMINI_API_KEY, GROQ_API_KEY or NVIDIA_API_KEY.');
  }
  return chain;
}

/**
 * The chain for drafting a rikma from a business (`/api/analyze-business`):
 * the strongest free models first (`IMPORT_MODELS`), then the whole chat chain.
 * Kept apart from `createModelChain` on purpose — the import is a one-off the
 * owner waits on and is worth ~20s for a better draft; a chat reply is not.
 * No retries on the import models: a 503 / 429 there means "busy" or "today's
 * free quota is spent", and the next model is the better retry.
 */
export function createImportModelChain(apiKey?: string): ModelChain {
  const override = (getEnvValue('IMPORT_GEMINI_MODELS') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  // The chat chain already starts with the fallback the screens name, so only
  // the import-only head is added here.
  const chat = new Set<string>(CHAT_GEMINI_MODELS);
  const ids = (override.length ? override : IMPORT_MODELS.map((m) => m.id)).filter((id) => !chat.has(id));
  const head: ModelChain = hasGoogleModelConfig(apiKey)
    ? ids.map((id) => ({ model: createGoogleModel(apiKey, id, { timeoutMs: IMPORT_MODEL_TIMEOUT_MS }), maxRetries: 0 }))
    : [];
  return [...head, ...createModelChain(apiKey)];
}

/**
 * The Groq model behind every platform fallback. Groq retires models: the one
 * here before (llama-3.3-70b-versatile) stopped answering on 2026-08-16, so
 * check https://console.groq.com/docs/deprecations when this tail goes quiet.
 */
export const GROQ_MODEL = 'openai/gpt-oss-120b';

export function createGroqModel(
  apiKey?: string,
  modelId: string = GROQ_MODEL
) {
  const resolvedApiKey = resolveGroqApiKey(apiKey);

  if (!resolvedApiKey) {
    throw new Error('Missing Groq API key. Set GROQ_API_KEY.');
  }

  const groq = createGroq({ apiKey: resolvedApiKey });
  return groq(modelId);
}

