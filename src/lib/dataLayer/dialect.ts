/**
 * What differs between the server's Postgres and a local SQLite, and nothing
 * else. The engine writes one query; these fill in the few places where the two
 * databases do not spell it the same way.
 */
import type { ScalarType } from './model';

export type Row = Record<string, unknown>;
/** Runs one SELECT. `params` are bound, never pasted into the text. */
export type Run = (sql: string, params: unknown[]) => Promise<Row[]>;

export type Dialect = {
  name: 'postgres' | 'sqlite';
  /** Placeholder of the n-th parameter (from 1). */
  param: (n: number) => string;
  /** A column as text, for the case-insensitive comparisons. */
  text: (expr: string) => string;
  /** `expr` is one of the ids bound at `placeholder` (see `ids`). */
  inIds: (expr: string, placeholder: string) => string;
  ids: (ids: number[]) => unknown;
  /** ORDER BY one column, with Postgres's place for the empty ones. */
  order: (expr: string, desc: boolean) => string;
  bind: (value: unknown) => unknown;
};

export const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;

export const postgres: Dialect = {
  name: 'postgres',
  param: (n) => `$${n}`,
  text: (e) => `${e}::text`,
  inIds: (e, p) => `${e} = any(${p})`,
  ids: (ids) => ids,
  order: (e, desc) => `${e} ${desc ? 'desc' : 'asc'}`,
  bind: (v) => v
};

/**
 * Needs `PRAGMA case_sensitive_like = ON`, and a Unicode `lower()`: SQLite's own
 * folds ASCII only, so a Russian or French search would miss capitals.
 */
export const sqlite: Dialect = {
  name: 'sqlite',
  param: (n) => `?${n}`,
  text: (e) => `cast(${e} as text)`,
  inIds: (e, p) => `${e} in (select value from json_each(${p}))`,
  ids: (ids) => JSON.stringify(ids),
  order: (e, desc) => `${e} ${desc ? 'desc nulls first' : 'asc nulls last'}`,
  bind: (v) => (typeof v === 'boolean' ? Number(v) : v)
};

/**
 * Dates sit in `timestamp without time zone` columns, written by a Strapi that
 * runs in UTC — while this server runs in Asia/Jerusalem. Reading or comparing
 * one through a driver's local time moves it by two or three hours, so both
 * directions go through these two, whatever the process's own clock says.
 */
export const instantFromDb = (raw: string): string =>
  new Date(/[zZ]$|[+-]\d\d(:?\d\d)?$/.test(raw) ? raw : `${raw.replace(' ', 'T')}Z`).toISOString();

export function instantToDb(value: unknown): string {
  const d = value instanceof Date ? value : new Date(value as string);
  if (Number.isNaN(d.getTime())) throw new Error('Not a date');
  return d.toISOString().replace('T', ' ').replace('Z', '');
}

/** A column's raw value (text from Postgres, native from SQLite) as GraphQL shows it. */
export function decode(type: ScalarType, raw: unknown): unknown {
  if (raw === null || raw === undefined) return null;
  switch (type) {
    case 'integer':
    case 'biginteger':
    case 'decimal':
    case 'float':
      return Number(raw);
    case 'boolean':
      return raw === true || raw === 't' || raw === 'true' || raw === 1;
    case 'datetime':
      return instantFromDb(String(raw));
    case 'date':
      return String(raw).slice(0, 10);
    case 'json':
    case 'blocks':
      return typeof raw === 'string' ? JSON.parse(raw) : raw;
    default:
      return String(raw);
  }
}
