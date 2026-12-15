/**
 * Where prospects are kept (docs/inprogress/PLAN_GROWTH_AGENT.md §3.4, §10).
 *
 * Two stores behind one contract, chosen by GROWTH_STORE (config.ts):
 *  - `strapi` — the `growth-prospect` collection (§10.1, strapiRepo.ts);
 *  - `file` — one JSON file under GROWTH_STATE_DIR. The /api service is one
 *    long-running container on the VPS (as /api/vision-preview and the
 *    translation governor already assume), so one process owns the file.
 * Everything outside this module talks to `ProspectRepository`.
 *
 * Writes are serialised through one promise chain and land by write-then-rename,
 * so a crash mid-write leaves the previous file, never half of one.
 *
 * Identity keys are stored hashed: a "do not contact" business must stay
 * recognisable without the store keeping its phone or email in clear.
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Prospect } from '$lib/growth/types';
import { growthStateDir, growthStoreKind } from './config';
import { strapiRepository } from './strapiRepo';

export interface ProspectRepository {
  list(): Promise<Prospect[]>;
  get(id: string): Promise<Prospect | null>;
  /** Insert many at once (one write for a whole CSV import). */
  insert(rows: Prospect[]): Promise<void>;
  /** Read-modify-write under the store's lock. Returns null when there is no such prospect. */
  update(id: string, fn: (p: Prospect) => Prospect): Promise<Prospect | null>;
  /** Every hashed identity key in the store — for duplicate checks. */
  knownKeys(): Promise<Set<string>>;
}

export function hashKey(key: string): string {
  return createHash('sha256').update(`growth:${key}`).digest('hex').slice(0, 24);
}

export function hashKeys(keys: string[]): string[] {
  return keys.map(hashKey);
}

interface FileShape {
  version: 1;
  prospects: Prospect[];
}

const FILE = 'prospects.json';

export function memoryRepository(seed: Prospect[] = []): ProspectRepository {
  let rows = seed.map((p) => structuredClone(p));
  return makeRepo(
    () => rows,
    (next) => {
      rows = next;
    }
  );
}

function makeRepo(read: () => Prospect[], write: (rows: Prospect[]) => void): ProspectRepository {
  let chain: Promise<unknown> = Promise.resolve();
  const locked = <T>(fn: () => T): Promise<T> => {
    const run = chain.then(fn);
    chain = run.catch(() => undefined);
    return run;
  };
  return {
    list: async () => read(),
    get: async (id) => read().find((p) => p.id === id) ?? null,
    insert: (rows) =>
      locked(() => {
        write([...rows, ...read()]);
      }),
    update: (id, fn) =>
      locked(() => {
        const all = read();
        const i = all.findIndex((p) => p.id === id);
        if (i < 0) return null;
        const next = fn(all[i]);
        const copy = all.slice();
        copy[i] = next;
        write(copy);
        return next;
      }),
    knownKeys: async () => new Set(read().flatMap((p) => p.dedupeKeys))
  };
}

export function fileRepository(dir: string): ProspectRepository {
  const path = join(dir, FILE);
  let cache: Prospect[] | null = null;
  const read = (): Prospect[] => {
    if (cache) return cache;
    if (!existsSync(path)) return (cache = []);
    const parsed = JSON.parse(readFileSync(path, 'utf8')) as FileShape;
    // A file we did not write is not a list of businesses to contact.
    if (parsed?.version !== 1 || !Array.isArray(parsed.prospects)) {
      throw new Error(`[growth] ${path} is not a prospect store (version ${parsed?.version})`);
    }
    return (cache = parsed.prospects);
  };
  const write = (rows: Prospect[]) => {
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const tmp = `${path}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify({ version: 1, prospects: rows } satisfies FileShape), 'utf8');
    renameSync(tmp, path);
    cache = rows;
  };
  return makeRepo(read, write);
}

/**
 * One list inside a store that holds many (§13): `null` is the platform team's
 * pipeline, anything else one rikma's possible customers. A prospect of another
 * list does not exist here — not read, not changed, not counted as a duplicate.
 */
export function scopedRepository(base: ProspectRepository, rikmaId: string | null): ProspectRepository {
  const mine = (p: Prospect) => (p.rikmaId ?? null) === rikmaId;
  const list = async () => (await base.list()).filter(mine);
  return {
    list,
    get: async (id) => {
      const p = await base.get(id);
      return p && mine(p) ? p : null;
    },
    insert: (rows) => base.insert(rows.map((p) => ({ ...p, rikmaId }))),
    update: async (id, fn) => {
      const p = await base.get(id);
      // An update never moves a prospect to another list.
      return p && mine(p) ? base.update(id, (cur) => ({ ...fn(cur), rikmaId })) : null;
    },
    knownKeys: async () => new Set((await list()).flatMap((p) => p.dedupeKeys))
  };
}

let file: { dir: string; repo: ProspectRepository } | null = null;
const strapiRepos = new Map<string, ProspectRepository>();
let override: ProspectRepository | null = null;

/**
 * One list of the configured store, or null when the module is off. `rikmaId`
 * comes from `growthScope` (config.ts); without it, the platform team's pipeline.
 */
export function growthRepository(rikmaId: string | null = null): ProspectRepository | null {
  if (override) return scopedRepository(override, rikmaId);
  const kind = growthStoreKind();
  if (!kind) return null;
  if (kind === 'file') {
    const dir = growthStateDir();
    if (file?.dir !== dir) file = { dir, repo: fileRepository(dir) };
    return scopedRepository(file.repo, rikmaId);
  }
  // Kept per list: the repository serialises the updates of one prospect.
  const key = rikmaId ?? '';
  let repo = strapiRepos.get(key);
  if (!repo) {
    // Lazy: the action system imports this module, so the client cannot be a static import.
    repo = strapiRepository(async () => (await import('$lib/server/actions/index.js')).strapiClient, undefined, rikmaId);
    strapiRepos.set(key, repo);
  }
  return repo;
}

/** Tests only. */
export function setGrowthRepositoryForTests(repo: ProspectRepository | null): void {
  override = repo;
}
