/**
 * SQLite on the member's device: one file per member, and the same engine that answers
 * on the server (docs/inprogress/PLAN_OWN_DATA_LAYER.md §5). Spoken to through ./deviceDb.
 *
 * It must be a worker, because only a worker may write a private file in place. And one
 * tab may hold that file at a time, so every request opens it, answers and lets go of it,
 * under one lock all the tabs share: no tab is ever "the one with the database".
 *
 * A browser that keeps no private files (private mode, an old one) gets the same database
 * in memory: the page works, and nothing is left for next time.
 */
import sqlite3InitModule, { type Database, type SAHPoolUtil, type Sqlite3Static } from '@sqlite.org/sqlite-wasm';
import { sqlite, type Row, type Run } from '$lib/dataLayer/dialect';
import { createEngine } from '$lib/dataLayer/read';
import { keepSlice, sliceKept } from '$lib/dataLayer/slice';
import { DB_DIR, DB_LOCK, type DeviceAsk, type DeviceCopy } from './names';

let lite: Promise<Sqlite3Static> | undefined;
let pool: Promise<SAHPoolUtil | null> | undefined;
let inMemory: Database | undefined;

function dress(db: Database): Database {
  db.exec('pragma case_sensitive_like = on');
  // SQLite's own folds ASCII only, and a search in Russian or French would miss capitals.
  db.createFunction('lower', (_: unknown, v: unknown) => (v == null ? null : String(v).toLowerCase()), { arity: 1, deterministic: true });
  return db;
}

async function openPool(api: Sqlite3Static): Promise<SAHPoolUtil | null> {
  if (!navigator.locks || !navigator.storage?.getDirectory) return null;
  try {
    return await api.installOpfsSAHPoolVfs({ name: DB_DIR, directory: `/${DB_DIR}`, initialCapacity: 4 });
  } catch {
    return null;
  }
}

async function withDb<T>(uid: string, work: (run: Run, db: Database) => Promise<T>): Promise<T> {
  const api = await (lite ??= sqlite3InitModule());
  const on = (db: Database) =>
    work(async (sql, params) => {
      const bind = params.map((v) => (v === undefined ? null : v)) as never[];
      return db.exec({ sql, ...(bind.length ? { bind } : {}), rowMode: 'object', returnValue: 'resultRows' }) as unknown as Row[];
    }, db);
  const memory = () => on((inMemory ??= dress(new api.oo1.DB(':memory:'))));
  if (!navigator.locks) return memory();

  return navigator.locks.request(DB_LOCK, async () => {
    const files = await (pool ??= openPool(api));
    if (!files) return memory();
    await files.unpauseVfs();
    try {
      const mine = `/${uid}.db`;
      // Whoever used this browser before took their session with them, not their rikmas.
      for (const name of files.getFileNames()) if (!name.startsWith(mine)) files.unlink(name);
      const db = dress(new files.OpfsSAHPoolDb(mine));
      try {
        return await on(db);
      } finally {
        db.close();
      }
    } finally {
      files.pauseVfs();
    }
  });
}

async function answer(ask: DeviceAsk): Promise<DeviceCopy | null> {
  return withDb(ask.uid, async (run, db) => {
    if (ask.keep) {
      const { tag, at, slice } = ask.keep;
      db.exec('begin immediate');
      try {
        await keepSlice(run, ask.name, tag, at, slice);
        db.exec('commit');
      } catch (e) {
        db.exec('rollback');
        throw e;
      }
    }
    if (ask.seen) await run('update own_slices set at = ?1 where name = ?2', [ask.seen, ask.name]);
    const kept = await sliceKept(run, ask.name);
    return kept && { ...kept, data: await createEngine(run, sqlite).read(ask.query, ask.variables) };
  });
}

self.addEventListener('message', async (e: MessageEvent<DeviceAsk & { n: number }>) => {
  const { n, ...ask } = e.data;
  try {
    self.postMessage({ n, copy: await answer(ask) });
  } catch (err) {
    self.postMessage({ n, error: err instanceof Error ? err.message : String(err) });
  }
});
