/** For tests: the model's tables in an in-memory SQLite, and a `run` on them. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { schemaOf } from './schema';
import type { Row, Run } from './dialect';

type Db = { exec: (sql: string) => void; prepare: (sql: string) => { all: (...v: unknown[]) => Row[] } };

/** The site's own tables, by the same statements the server runs, less the ones SQLite spells differently. */
export const ownTables = (): string[] => [
  "attach ':memory:' as auth",
  "attach ':memory:' as own",
  ...readFileSync('scripts/deploy/own-tables.sql', 'utf8').split(';').filter((s) => /create table/.test(s))
];

export function memoryDb(uids: string[], extra: string[] = []): { db: Db; run: Run } {
  // Through `require`: bundlers do not all know `node:sqlite` yet.
  const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as { DatabaseSync: new (file: string) => Db };
  const db = new DatabaseSync(':memory:');
  db.exec('pragma case_sensitive_like = on');
  for (const sql of [...schemaOf(uids), ...extra]) db.exec(sql);
  const run: Run = async (sql, params) =>
    db.prepare(sql).all(...params.map((v) => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v instanceof Date ? v.toISOString() : v)));
  return { db, run };
}
