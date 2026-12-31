/**
 * The Postgres every copy of the site reaches: the one of the assistant's memory
 * (`MASTRA_DB_URL`), in a schema of its own. Strapi's database is not used, because the site
 * has no writing role there.
 */
import pg, { type CustomTypesConfig, type Pool, type PoolClient } from 'pg';
import type { Row, Run } from '$lib/dataLayer/dialect';
import { TABLES, type QueueDb } from './mailQueue';

/** Any number, as long as nothing else in this database locks by it. */
const LOCK = 7_131_161;
const asText = { getTypeParser: () => (v: unknown) => v } as unknown as CustomTypesConfig;

const on = (c: Pick<PoolClient, 'query'>): Run =>
  async (text, values) => (await c.query({ text, values, types: asText })).rows as Row[];

export function postgresQueue(url: string): QueueDb {
  let pool: Pool | undefined;
  let made: Promise<void> | undefined;

  const connection = () => {
    if (!pool) {
      pool = new pg.Pool({
        connectionString: url,
        max: 2,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 3_000,
        allowExitOnIdle: true,
        application_name: '1lev1-mail',
        options: '-c statement_timeout=10000 -c idle_in_transaction_session_timeout=15000'
      });
      pool.on('error', () => {});
    }
    return pool;
  };

  /** The work in one transaction. `wait`: until nobody else is at it; without, it is left to them. */
  async function held<T>(wait: boolean, work: (run: Run) => Promise<T>): Promise<T | null> {
    const client = await connection().connect();
    let broken: Error | undefined;
    try {
      await client.query('begin');
      const run = on(client);
      if (wait) await run(`select pg_advisory_xact_lock(${LOCK})`, []);
      const mine = wait || (await run(`select pg_try_advisory_xact_lock(${LOCK}) as mine`, []))[0].mine === 't';
      const out = mine ? await work(run) : null;
      await client.query('commit');
      return out;
    } catch (e) {
      await client.query('rollback').catch((lost: Error) => (broken = lost));
      throw e;
    } finally {
      client.release(broken);
    }
  }

  /** Several processes start at once, so the tables are made behind the same lock. A failure is tried again. */
  const ready = () =>
    (made ??= held(true, async (run) => {
      await run('create schema if not exists mail', []);
      for (const sql of TABLES) await run(sql, []);
    }).then(
      () => undefined,
      (e) => {
        made = undefined;
        throw e;
      }
    ));

  return {
    run: async (sql, params) => {
      await ready();
      return on(connection())(sql, params);
    },
    alone: async (work) => {
      await ready();
      return held(false, work);
    }
  };
}
