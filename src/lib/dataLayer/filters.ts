/**
 * Strapi 4's `filters`, `sort` and `pagination` arguments, as SQL.
 *
 * Every name comes from the model and every value is bound, so nothing a caller
 * sends reaches the text of a query. A field or an operator that is not known
 * is an error, never ignored: a filter that quietly disappears returns
 * everyone's rows.
 */
import { decodeSortable, type Args } from './values';
import { instantToDb, quote, type Dialect } from './dialect';
import { isScalar, modelOf, type Model, type ScalarType } from './model';

/** The parameters of one statement, and the numbering of its aliases. */
export class Binds {
  values: unknown[] = [];
  aliases = 0;
  constructor(readonly dialect: Dialect) {}
  add(value: unknown): string {
    this.values.push(this.dialect.bind(value));
    return this.dialect.param(this.values.length);
  }
}

type Op = (col: string, value: unknown, bind: (v: unknown) => string, d: Dialect) => string;

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);
const like = (pattern: (v: unknown) => string, not = false): Op => (c, v, bind) =>
  `${c} ${not ? 'not ' : ''}like ${bind(pattern(v))}`;
const ilike = (pattern: (v: unknown) => string, not = false): Op => (c, v, bind, d) =>
  `lower(${d.text(c)}) ${not ? 'not ' : ''}like lower(${bind(pattern(v))})`;
const compare = (sign: string): Op => (c, v, bind) => `${c} ${sign} ${bind(v)}`;

/** Exactly the operators of Strapi 4. `%` and `_` stay wildcards, as they are there. */
const OPS: Record<string, Op> = {
  eq: (c, v, bind) => (v === null ? `${c} is null` : `${c} = ${bind(v)}`),
  ne: (c, v, bind) => (v === null ? `${c} is not null` : `${c} <> ${bind(v)}`),
  eqi: ilike(String),
  nei: ilike(String, true),
  gt: compare('>'),
  gte: compare('>='),
  lt: compare('<'),
  lte: compare('<='),
  in: (c, v, bind) => (list(v).length ? `${c} in (${list(v).map(bind).join(', ')})` : '1 = 0'),
  notIn: (c, v, bind) => (list(v).length ? `${c} not in (${list(v).map(bind).join(', ')})` : '1 = 1'),
  null: (c, v) => `${c} is ${v ? '' : 'not '}null`,
  notNull: (c, v) => `${c} is ${v ? 'not ' : ''}null`,
  between: (c, v, bind) => `${c} between ${bind(list(v)[0])} and ${bind(list(v)[1])}`,
  contains: like((v) => `%${v}%`),
  notContains: like((v) => `%${v}%`, true),
  containsi: ilike((v) => `%${v}%`),
  notContainsi: ilike((v) => `%${v}%`, true),
  startsWith: like((v) => `${v}%`),
  endsWith: like((v) => `%${v}`)
};
const TAKES_LIST = new Set(['in', 'notIn', 'between']);
const isOne = (v: unknown) => v === null || typeof v !== 'object';

const forColumn = (type: ScalarType | 'id', op: string) => (v: unknown) =>
  type === 'datetime' && v !== null && op !== 'null' && op !== 'notNull' && !/contains|With|i$/.test(op)
    ? instantToDb(v)
    : v;

export function where(m: Model, alias: string, filters: unknown, b: Binds): string {
  if (filters === null || filters === undefined) return '1 = 1';
  if (Array.isArray(filters)) {
    return filters.length ? `(${filters.map((f) => where(m, alias, f, b)).join(' and ')})` : '1 = 1';
  }
  // A bare value has no fields to walk, and would pass for a filter that asks nothing.
  if (typeof filters !== 'object') throw new Error(`Wrong filter on ${m.type}`);
  const parts: string[] = [];
  for (const [key, value] of Object.entries(filters as Args)) {
    if (value === undefined) continue;
    if (key === 'and') {
      parts.push(where(m, alias, value ?? [], b));
    } else if (key === 'or') {
      const any = value === null ? [] : list(value);
      if (any.length) parts.push(`(${any.map((f) => where(m, alias, f, b)).join(' or ')})`);
    } else if (key === 'not') {
      parts.push(`not (${where(m, alias, value, b)})`);
    } else {
      parts.push(...onField(m, alias, key, value, b));
    }
  }
  return parts.length ? `(${parts.join(' and ')})` : '1 = 1';
}

function onField(m: Model, alias: string, key: string, value: unknown, b: Binds): string[] {
  const attr = key === 'id' ? ({ t: 'id', c: 'id' } as const) : m.attrs[key];
  if (!attr) throw new Error(`Unknown filter ${m.type}.${key}`);
  if ('link' in attr) {
    const n = b.aliases++;
    const target = modelOf(attr.of);
    // Left joins inside the EXISTS, as Strapi joins them: `{ project: { id: { null: true } } }`
    // has to match a row that has no project at all.
    return [
      `exists (select 1 from (select 1) d${n}` +
        ` left join ${quote(attr.link)} l${n} on l${n}.${quote(attr.from)} = ${alias}.id` +
        ` left join ${quote(target.table)} t${n} on t${n}.id = l${n}.${quote(attr.to)}` +
        ` where ${where(target, `t${n}`, value, b)})`
    ];
  }
  if (attr.t !== 'id' && !isScalar(attr)) throw new Error(`Cannot filter by ${m.type}.${key}`);
  if (typeof (value ?? {}) !== 'object') throw new Error(`Wrong filter on ${m.type}.${key}`);
  const column = `${alias}.${quote(attr.c)}`;
  const parts: string[] = [];
  for (const [op, v] of Object.entries((value ?? {}) as Args)) {
    if (v === undefined) continue;
    const run = Object.hasOwn(OPS, op) ? OPS[op] : undefined;
    if (!run) throw new Error(`Unknown operator ${op}`);
    // GraphQL refuses `eq: [1, 2]`; read as "either of them" it would widen the filter.
    if (!(TAKES_LIST.has(op) ? list(v).every(isOne) : isOne(v))) throw new Error(`Wrong value for ${m.type}.${key}.${op}`);
    parts.push(run(column, v, (x) => b.add(forColumn(attr.t, op)(x)), b.dialect));
  }
  return parts;
}

export function orderBy(m: Model, alias: string, sort: unknown, d: Dialect): string[] {
  return decodeSortable(sort).map(({ field, desc }) => {
    const attr = m.attrs[field];
    if (field !== 'id' && !(attr && isScalar(attr))) throw new Error(`Cannot sort by ${m.type}.${field}`);
    return d.order(`${alias}.${quote(field === 'id' ? 'id' : (attr as { c: string }).c)}`, desc);
  });
}

/** Strapi's own page size when the caller names none (config/plugins.js, defaultLimit). */
const DEFAULT_LIMIT = 250;
export type Page = { start: number; limit: number };

const whole = (v: unknown): number => {
  const n = Math.trunc(Number(v));
  if (!Number.isSafeInteger(n)) throw new Error('Not a whole number in pagination');
  return n;
};

/** `limit: -1` is "all of them". The numbers are checked here, then written into the query. */
export function pageOf(arg: unknown): Page {
  const p = (arg ?? {}) as Args;
  if (p.page != null || p.pageSize != null) {
    const size = p.pageSize === undefined || p.pageSize === null ? DEFAULT_LIMIT : whole(p.pageSize);
    if (size === -1) return { start: 0, limit: -1 };
    const limit = Math.max(1, size);
    return { start: (Math.max(1, whole(p.page ?? 1)) - 1) * limit, limit };
  }
  const limit = p.limit === undefined || p.limit === null ? DEFAULT_LIMIT : whole(p.limit);
  return { start: Math.max(0, whole(p.start ?? 0)), limit: limit === -1 ? -1 : Math.max(1, limit) };
}

/** Drafts hidden, and one language, exactly where Strapi applies them by itself. */
export function scope(m: Model, alias: string, args: Args, root: boolean, b: Binds): string[] {
  const parts: string[] = [];
  const state = args.publicationState === undefined ? 'LIVE' : args.publicationState;
  if (m.dp && String(state ?? '').toUpperCase() === 'LIVE') parts.push(`${alias}.published_at is not null`);
  if (m.i18n) {
    if (args.locale && args.locale !== 'all') parts.push(`${alias}.locale = ${b.add(args.locale)}`);
    else if (root && !args.locale) parts.push(`${alias}.locale = ${b.add('en')}`);
  }
  return parts;
}
