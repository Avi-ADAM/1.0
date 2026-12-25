/**
 * The engine on the server's Postgres — a door that can only read.
 *
 * Two locks, either of which is enough: the role behind DATA_DB_URL holds SELECT
 * and nothing else (scripts/deploy/data-reader.sql), and every connection is
 * opened read-only.
 */
import pg, { type CustomTypesConfig, type Pool, type PoolClient } from 'pg';
import { env } from '$env/dynamic/private';
import { postgres, type Row, type Run } from '$lib/dataLayer/dialect';
import { createEngine, type Engine } from '$lib/dataLayer/read';

/** Values as Postgres writes them; the engine decodes by the model, not by this process's clock. */
const asText = { getTypeParser: () => (v: unknown) => v } as unknown as CustomTypesConfig;

let engine: Engine | undefined;
let pool: Pool | undefined;

function open(): Pool {
  if (pool) return pool;
  pool = new pg.Pool({
    connectionString: env.DATA_DB_URL,
    // Of the server's 120 connections Strapi's three replicas take up to 40, and a deploy
    // runs two of us for a moment. Looking on (shadow.ts) needs no more than three.
    max: env.DATA_ENGINE === 'own' ? 10 : 3,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 3_000,
    allowExitOnIdle: true,
    application_name: '1lev1-data',
    options: '-c default_transaction_read_only=on -c statement_timeout=5000'
  });
  // A dropped idle connection is an event on the pool; unhandled it ends the process.
  pool.on('error', () => {});
  return pool;
}

const runOn = (on: Pick<PoolClient, 'query'>): Run => async (text, values) => (await on.query({ text, values, types: asText })).rows as Row[];

export const canRead = () => !!env.DATA_DB_URL;
export const dialect = postgres;
export const runRead: Run = (sql, params) => runOn(open())(sql, params);

export function serverEngine(): Engine {
  engine ??= createEngine(runRead, dialect);
  return engine;
}

/** Several reads of one moment: a split whose transfers were written between two of them would not add up. */
export async function oneMoment<T>(read: (run: Run) => Promise<T>): Promise<T> {
  const on = await open().connect();
  let broken: Error | undefined;
  try {
    await on.query('begin isolation level repeatable read');
    const out = await read(runOn(on));
    await on.query('commit');
    return out;
  } catch (e) {
    broken = e as Error;
    throw e;
  } finally {
    on.release(broken);
  }
}
