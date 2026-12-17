/**
 * The stored key of one member. Every function takes the id of the signed-in
 * member and touches that member's row only; the row's own `userId` is compared
 * again on the way back.
 */
import { isOwnKeyProvider, type OwnKeyProvider } from '$lib/ai/ownKey';
import { openOwnKey, ownKeysEnabled, sealOwnKey } from './crypto';
import { OwnKeyAccess, OwnKeyError } from './access';

/** Runs a qid as the service account (no role is granted the collection). */
export type Run = (qid: string, vars: Record<string, unknown>) => Promise<any>;

interface Row {
  id: string;
  provider: OwnKeyProvider;
  cipher: string;
  last4: string;
  testedAt: string | null;
}

/** What the browser may know about a saved key. */
export interface OwnKeyStatus {
  provider: OwnKeyProvider;
  last4: string;
  testedAt: string | null;
}

async function readRow(run: Run, userId: string): Promise<Row | null> {
  const res = await run('ownAiKeyRead', { userId });
  const rows = res?.data?.aiKeys?.data;
  if (!Array.isArray(rows)) throw new Error('own AI key unreadable');
  const row = rows[0];
  if (!row) return null;
  const a = row.attributes ?? {};
  if (String(a.userId) !== userId || !isOwnKeyProvider(a.provider) || !a.cipher) throw new Error('own AI key row is not valid');
  return {
    id: String(row.id),
    provider: a.provider,
    cipher: String(a.cipher),
    last4: String(a.last4 ?? ''),
    testedAt: a.testedAt ?? null
  };
}

export async function ownKeyStatus(run: Run, userId: string): Promise<OwnKeyStatus | null> {
  const row = await readRow(run, userId);
  return row && { provider: row.provider, last4: row.last4, testedAt: row.testedAt };
}

/**
 * The key to run this member's chat on; undefined = they have none, so the
 * platform's models answer as always.
 *
 * Anything else — the store does not answer, the envelope does not open — throws
 * `OwnKeyError('unreadable')`: the member may have a key, and the chat must stop
 * rather than guess that they do not.
 */
export async function loadOwnKey(run: Run, userId: string): Promise<OwnKeyAccess | undefined> {
  if (!ownKeysEnabled()) return undefined;
  try {
    const row = await readRow(run, userId);
    return row ? new OwnKeyAccess(row.provider, openOwnKey(row.cipher, userId, row.provider)) : undefined;
  } catch (e) {
    console.error('[own-key] could not read the key of user', userId, '-', describe(e));
    throw new OwnKeyError('unreadable');
  }
}

export async function saveOwnKey(run: Run, userId: string, provider: OwnKeyProvider, key: string): Promise<OwnKeyStatus> {
  const existing = await readRow(run, userId);
  const testedAt = new Date().toISOString();
  const last4 = key.slice(-4);
  const fields = { provider, cipher: sealOwnKey(key, userId, provider), last4, testedAt };
  if (existing) await run('ownAiKeyUpdate', { id: existing.id, ...fields });
  else await run('ownAiKeyCreate', { userId, ...fields });
  return { provider, last4, testedAt };
}

/** Removes the row itself, envelope included. */
export async function deleteOwnKey(run: Run, userId: string): Promise<void> {
  const row = await readRow(run, userId);
  if (row) await run('ownAiKeyDelete', { id: row.id });
}

const describe = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 200);
