// F2 without a schema change: the relay's own append-only log on the API
// host's disk, so a restart or a colour switch (api-switch.sh) no longer
// starts every space empty.
//
// Why not the Strapi mirror: plaintext events ARE written through to
// consentStore, but a consent-event row carries no spaceId, so the relay
// cannot ask "everything of project:43" back (that is F2 as first planned,
// 🧑 a 1.0b field). This file is the relay's own copy, keyed by space.
//
// One JSON line per accepted item, `{"event":…}` or `{"sealed":…}`, in the
// order the relay accepted them, in `<dir>/<encodeURIComponent(spaceId)>.jsonl`.
// Everything here was verified before it was accepted; the file is the
// server's own and is read back as trusted. Ids dedupe on reload, so a line
// written twice (two colours up for a few seconds) costs nothing.
//
// RELAY_STATE_DIR switches it on. Unset = memory-only, exactly as before.
// Never throws: a disk problem degrades to the in-memory relay and a log line.

import { env } from '$env/dynamic/private';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ConsentEvent } from '$lib/consent/event';
import type { SealedEnvelope } from '$lib/space/e2e/seal';

export type DiskItem = { event: ConsentEvent } | { sealed: SealedEnvelope };

let dirOverride: string | null | undefined;

/** Test hook: point the log at a temp dir (null = off), undefined = env. */
export function _setRelayStateDir(dir: string | null | undefined) {
  dirOverride = dir;
  chains.clear();
  madeDir = null;
}

export function relayStateDir(): string | null {
  if (dirOverride !== undefined) return dirOverride;
  const dir = (env.RELAY_STATE_DIR || '').trim();
  return dir || null;
}

function fileOf(dir: string, spaceId: string): string {
  // encodeURIComponent keeps ':' out of the name and can never produce a
  // path separator, so a spaceId cannot escape the directory.
  return join(dir, encodeURIComponent(spaceId) + '.jsonl');
}

let madeDir: Promise<void> | null = null;

/** Per-space write chain: lines land in the order the relay accepted them. */
const chains = new Map<string, Promise<void>>();

export function diskAppend(spaceId: string, item: DiskItem): Promise<void> {
  const dir = relayStateDir();
  if (!dir) return Promise.resolve();
  const line = JSON.stringify(item) + '\n';
  const prev = chains.get(spaceId) ?? Promise.resolve();
  const next = prev.then(async () => {
    try {
      madeDir ??= mkdir(dir, { recursive: true }).then(() => undefined);
      await madeDir;
      await appendFile(fileOf(dir, spaceId), line, 'utf8');
    } catch (e) {
      madeDir = null;
      console.warn('[relay-disk] append failed', spaceId, (e as Error)?.message);
    }
  });
  chains.set(spaceId, next);
  return next;
}

/** Everything this host accepted for the space, oldest first. [] when off/absent. */
export async function diskLoad(spaceId: string): Promise<DiskItem[]> {
  const dir = relayStateDir();
  if (!dir) return [];
  // Wait for our own pending writes so a reload in the same process is complete.
  await chains.get(spaceId);
  let text: string;
  try {
    text = await readFile(fileOf(dir, spaceId), 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException)?.code !== 'ENOENT') {
      console.warn('[relay-disk] read failed', spaceId, (e as Error)?.message);
    }
    return [];
  }
  const out: DiskItem[] = [];
  let bad = 0;
  for (const line of text.split('\n')) {
    if (!line) continue;
    try {
      const o = JSON.parse(line) as Partial<{ event: ConsentEvent; sealed: SealedEnvelope }>;
      if (o.event && typeof o.event.id === 'string') out.push({ event: o.event });
      else if (o.sealed && typeof o.sealed.id === 'string') out.push({ sealed: o.sealed });
      else bad++;
    } catch {
      bad++; // a torn last line after a crash — skip it, keep the rest
    }
  }
  if (bad > 0) console.warn('[relay-disk] skipped unreadable lines', spaceId, bad);
  return out;
}
