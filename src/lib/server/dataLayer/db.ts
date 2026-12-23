/**
 * The engine on the server's Postgres — a door that can only read.
 *
 * Two locks, either of which is enough: the role behind DATA_DB_URL holds SELECT
 * and nothing else (scripts/deploy/data-reader.sql), and every connection is
 * opened read-only.
 */
import pg, { type CustomTypesConfig } from 'pg';
import { env } from '$env/dynamic/private';
import { postgres, type Row } from '$lib/dataLayer/dialect';
import { createEngine, type Engine } from '$lib/dataLayer/read';

/** Values as Postgres writes them; the engine decodes by the model, not by this process's clock. */
const asText = { getTypeParser: () => (v: unknown) => v } as unknown as CustomTypesConfig;

let engine: Engine | undefined;

export function serverEngine(): Engine {
  if (engine) return engine;
  const pool = new pg.Pool({
    connectionString: env.DATA_DB_URL,
    // Strapi's three replicas take up to 40 of the server's 120 connections.
    max: 3,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 3_000,
    allowExitOnIdle: true,
    application_name: '1lev1-data',
    options: '-c default_transaction_read_only=on -c statement_timeout=5000'
  });
  // A dropped idle connection is an event on the pool; unhandled it ends the process.
  pool.on('error', () => {});
  engine = createEngine(
    async (text, values) => (await pool.query({ text, values, types: asText })).rows as Row[],
    postgres
  );
  return engine;
}
