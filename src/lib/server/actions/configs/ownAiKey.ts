/**
 * A member's own AI provider key for the site chat
 * (docs/inprogress/PLAN_OWN_AI_KEY.md): save (also replaces), test, delete.
 *
 * The raw key comes in once, as a parameter, and is sealed before it is stored.
 * It must never appear in an error, a result or a log line, so everything thrown
 * here is an `ActionError` with a code of ours. `access: ['user']`: only the
 * member's own session — no API key, no service caller.
 */
import type { ActionConfig, ActionExecutionHandler, AuthRule } from '../types.js';
import { ActionError } from '../errors.js';
import { adminToken } from '$lib/server/adminToken';
import { isOwnKeyProvider, providerOfKey, type OwnKeyProvider } from '$lib/ai/ownKey';
import { OwnKeyAccess, OwnKeyError } from '$lib/server/ai/ownKey/access';
import { ownKeysEnabled } from '$lib/server/ai/ownKey/crypto';
import { deleteOwnKey, loadOwnKey, saveOwnKey, type Run } from '$lib/server/ai/ownKey/store';

const run = (strapi: any): Run => (qid, vars) => strapi.execute(qid, vars, adminToken());

/** Printable ASCII with no spaces — what every provider issues. */
const KEY_SHAPE = /^[\x21-\x7e]{20,400}$/;

function assertEnabled() {
  if (!ownKeysEnabled()) throw new ActionError('OWN_KEY_OFF', 'Connecting your own AI key is not available yet');
}

function readKey(params: Record<string, any>): { provider: OwnKeyProvider; key: string } {
  const key = String(params.key ?? '').trim();
  if (!isOwnKeyProvider(params.provider)) throw new ActionError('INVALID_PROVIDER', 'Unknown AI provider');
  if (!KEY_SHAPE.test(key)) throw new ActionError('INVALID_KEY_SHAPE', 'This does not look like an API key');
  const belongs = providerOfKey(key);
  // Testing it would hand one provider's key to another.
  if (belongs && belongs !== params.provider) throw new ActionError('INVALID_KEY_PROVIDER', 'This key belongs to another provider');
  return { provider: params.provider, key };
}

// A test spends the member's money and tells whether a key works, so it is paced.
const TESTS = 10;
const WINDOW_MS = 10 * 60_000;
const recent = new Map<string, number[]>();

function pace(userId: string) {
  const now = Date.now();
  const mine = (recent.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (mine.length >= TESTS) throw new ActionError('OWN_KEY_TOO_MANY_TESTS', 'Too many tests, try again in a few minutes');
  if (recent.size > 5000) recent.clear();
  recent.set(userId, [...mine, now]);
}

async function assertWorks(access: OwnKeyAccess) {
  const { checkOwnKey } = await import('../../../../mastra/lib/ownKeyModel');
  const reason = await checkOwnKey(access);
  if (reason) throw new ActionError('OWN_KEY_NOT_WORKING', 'The provider did not accept this key', { reason });
}

/** Any store failure, without the query, its variables or the cause. */
async function stored<T>(work: Promise<T>): Promise<T> {
  try {
    return await work;
  } catch (e) {
    if (e instanceof ActionError) throw e;
    if (e instanceof OwnKeyError) throw new ActionError('OWN_KEY_NOT_WORKING', 'The saved key could not be read', { reason: e.code });
    throw new ActionError('OWN_KEY_STORE_FAILED', 'The key store did not answer');
  }
}

const save: ActionExecutionHandler = async (params, context, { strapi }) => {
  assertEnabled();
  const { provider, key } = readKey(params);
  const userId = String(context.userId);
  pace(userId);
  await assertWorks(new OwnKeyAccess(provider, key));
  return { data: await stored(saveOwnKey(run(strapi), userId, provider, key)), updateStrategy: { type: 'none' } };
};

const test: ActionExecutionHandler = async (params, context, { strapi }) => {
  assertEnabled();
  const userId = String(context.userId);
  let access: OwnKeyAccess | undefined;
  if (params.key) {
    const { provider, key } = readKey(params);
    access = new OwnKeyAccess(provider, key);
  } else {
    access = await stored(loadOwnKey(run(strapi), userId));
    if (!access) throw new ActionError('OWN_KEY_NOT_FOUND', 'No key is connected');
  }
  pace(userId);
  await assertWorks(access);
  return { data: { works: true, provider: access.provider }, updateStrategy: { type: 'none' } };
};

// Works even while the feature is off: a member can always take the key back.
const remove: ActionExecutionHandler = async (_params, context, { strapi }) => {
  await stored(deleteOwnKey(run(strapi), String(context.userId)));
  return { data: { deleted: true }, updateStrategy: { type: 'none' } };
};

const own: AuthRule[] = [
  { type: 'jwt', errorMessage: 'Must be logged in' },
  { type: 'self', errorMessage: 'An AI key can be changed only by its owner' }
];
const userId = { type: 'string', required: true, description: 'The signed-in member (self)' } as const;

export const saveOwnAiKeyConfig: ActionConfig = {
  key: 'saveOwnAiKey',
  description: "Test, then store (or replace) the caller's own AI provider key for the site chat. Returns the provider and the last 4 characters.",
  graphqlOperation: save,
  paramSchema: {
    userId,
    provider: { type: 'string', required: true, description: 'openai | anthropic | google' },
    key: { type: 'string', required: true, description: 'The raw key; sealed before it is stored, never returned' }
  },
  access: ['user'],
  authRules: own,
  updateStrategy: { type: 'none' },
  // Nobody else's screen shows it, and the page that saved it already knows.
  realtime: { scopes: () => [] }
};

export const testOwnAiKeyConfig: ActionConfig = {
  key: 'testOwnAiKey',
  description: "One tiny call on the caller's own AI key: the one given, or the stored one when `key` is absent. Stores nothing.",
  graphqlOperation: test,
  paramSchema: {
    userId,
    provider: { type: 'string', required: false, description: 'openai | anthropic | google (with `key`)' },
    key: { type: 'string', required: false, description: 'A key to test before saving' }
  },
  access: ['user'],
  authRules: own,
  updateStrategy: { type: 'none' }
};

export const deleteOwnAiKeyConfig: ActionConfig = {
  key: 'deleteOwnAiKey',
  description: "Delete the caller's own AI provider key. Their chat then runs on the site's models.",
  graphqlOperation: remove,
  paramSchema: { userId },
  access: ['user'],
  authRules: own,
  updateStrategy: { type: 'none' },
  // As above: private to the member who did it.
  realtime: { scopes: () => [] }
};
