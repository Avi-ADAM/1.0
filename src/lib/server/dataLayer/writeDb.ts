/**
 * The door that writes, on the server's Postgres. A role of its own
 * (scripts/deploy/data-writer.sql) that can change the site's rows and our own
 * tables, and no structure and none of Strapi's administration.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import pg, { type CustomTypesConfig, type Pool, type PoolClient } from 'pg';
import { env } from '$env/dynamic/private';
import { postgres, type Row, type Run } from '$lib/dataLayer/dialect';

const asText = { getTypeParser: () => (v: unknown) => v } as unknown as CustomTypesConfig;

let pool: Pool | undefined;
const connection = () => {
  if (!pool) {
    pool = new pg.Pool({
      connectionString: env.DATA_WRITE_URL,
      max: 4,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 3_000,
      allowExitOnIdle: true,
      application_name: '1lev1-write',
      options: '-c statement_timeout=10000 -c idle_in_transaction_session_timeout=15000'
    });
    pool.on('error', () => {});
  }
  return pool;
};
const on = (c: Pick<PoolClient, 'query'>): Run =>
  async (text, values) => (await c.query({ text, values, types: asText })).rows as Row[];

const current = new AsyncLocalStorage<Run>();

export const dialect = postgres;
export const canWrite = () => Boolean(env.DATA_WRITE_URL);

/** One statement, in the transaction that is open around it if there is one. */
export const runWrite: Run = (sql, params) => (current.getStore() ?? on(connection()))(sql, params);

/** The connection was lost while the work was being kept: it may have been kept, or not. */
export class Unsure extends Error {}

/** All of it or none of it. Asked for inside another, it joins that one. */
export async function transaction<T>(fn: (run: Run) => Promise<T>): Promise<T> {
  const open = current.getStore();
  return open ? fn(open) : held(fn, true);
}

/**
 * The same work, always taken back: what would have come out of it. It gives up at once
 * where somebody else is writing, so that it is never the one others wait for.
 */
export const rehearse = <T>(fn: (run: Run) => Promise<T>): Promise<T> => held(fn, false);

export const inTransaction = () => current.getStore() !== undefined;

async function held<T>(fn: (run: Run) => Promise<T>, keep: boolean): Promise<T> {
  const client = await connection().connect();
  let broken: Error | undefined;
  try {
    await client.query(keep ? 'begin' : "begin; set local lock_timeout = '150ms'; set local statement_timeout = '800ms'");
    const run = on(client);
    const out = await current.run(run, () => fn(run));
    if (!keep) {
      await client.query('rollback');
      return out;
    }
    await client.query('commit').catch((e: Error & { code?: string }) => {
      // With an SQLSTATE the database answered, and it took everything back.
      throw /^[0-9A-Z]{5}$/.test(e.code ?? '') && !/^(08|57)/.test(e.code!) ? e : new Unsure(e.message);
    });
    return out;
  } catch (e) {
    await client.query('rollback').catch((lost: Error) => (broken = lost));
    throw e;
  } finally {
    client.release(broken);
  }
}
