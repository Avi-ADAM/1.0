/**
 * Which key a chat turn runs on, carried beside the request and never inside it.
 *
 * Mastra stores a workflow run's input (snapshots), returns it in a failed
 * run's result and can put it in a trace, so a key must never be workflow input.
 * The workflow is told only `modelSource: 'own' | 'platform'`; the key itself
 * waits here, in an AsyncLocalStorage scoped to the one chat request.
 *
 * The rule this file holds: **a turn that was meant for the member's key never
 * reaches the platform's models.** `modelAccessFor('own')` with no key at hand
 * throws — it does not return "use the default".
 *
 * Plain relative imports only: src/mastra runs outside SvelteKit too.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { inspect } from 'node:util';
import type { OwnKeyFailure, OwnKeyProvider } from '../../../ai/ownKey';

/** A member's key in memory. Prints and serialises without the key. */
export class OwnKeyAccess {
  readonly source = 'own' as const;
  readonly provider: OwnKeyProvider;
  /** Why the last call to the provider failed; null after one that worked. */
  failure: OwnKeyFailure | null = null;
  #key: string;

  constructor(provider: OwnKeyProvider, key: string) {
    this.provider = provider;
    this.#key = key;
  }
  /** Only for handing to the provider's client. */
  reveal(): string {
    return this.#key;
  }
  toJSON() {
    return { source: this.source, provider: this.provider };
  }
  toString() {
    return `[own key: ${this.provider}]`;
  }
  [inspect.custom]() {
    return this.toString();
  }
}

/** What the agents take as their key: a platform key (or none, for the env's) or the member's own. */
export type ModelAccess = string | OwnKeyAccess | undefined;

export const isOwnKeyAccess = (a: unknown): a is OwnKeyAccess =>
  !!a && typeof a === 'object' && (a as OwnKeyAccess).source === 'own';

export class OwnKeyError extends Error {
  constructor(public code: OwnKeyFailure) {
    super(`own-key:${code}`);
    this.name = 'OwnKeyError';
  }
}

export type ModelSource = 'own' | 'platform';

const held = new AsyncLocalStorage<OwnKeyAccess | undefined>();

/** Runs `fn` with the member's key at hand for the agents it builds. */
export function runWithModelAccess<T>(access: OwnKeyAccess | undefined, fn: () => Promise<T>): Promise<T> {
  return held.run(access, fn);
}

/** The access for an agent of this turn. Throws rather than fall back when the member's key is missing. */
export function modelAccessFor(source: ModelSource | undefined): ModelAccess {
  const access = held.getStore();
  if (access) return access;
  if (source === 'own') throw new OwnKeyError('unreadable');
  return undefined;
}

/** A provider's refusal, as one of our codes. `status` 0 = no answer at all. */
export function classifyFailure(status: number, body = ''): OwnKeyFailure {
  if (/insufficient_quota|credit balance|billing|payment required/i.test(body) || status === 402) return 'noCredit';
  // Google answers a wrong key with 400.
  if (status === 401 || /API_KEY_INVALID|API key not valid|invalid_api_key|invalid x-api-key/i.test(body)) return 'invalidKey';
  if (status === 403) return 'notAllowed';
  if (status === 404) return 'modelUnavailable';
  if (status === 429) return 'rateLimited';
  if (status === 0 || status === 408 || status >= 500) return 'providerDown';
  return 'rejected';
}
