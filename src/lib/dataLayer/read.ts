/**
 * The read engine: answers a Strapi 4 GraphQL query from the same tables, in
 * the same shape, without Strapi.
 *
 * It walks the query level by level. Each level holds all of its rows at once,
 * so a relation costs one statement for all the parents together, however many
 * there are, and only the columns the query names are selected.
 *
 * It decides nothing about who may ask. That is the caller's
 * (docs/inprogress/PLAN_OWN_DATA_LAYER.md §7).
 */
import { parse, type DocumentNode, type FragmentDefinitionNode, type SelectionSetNode } from 'graphql';
import { decode, quote, type Dialect, type Row, type Run } from './dialect';
import { Binds, orderBy, pageOf, scope as rowScope, where, type Page } from './filters';
import { isScalar, modelOf, ROOTS, type Model } from './model';
import { argsOf, fieldsOf, LIST_ARGS, Unsupported, type Args, type Field, type Scope } from './values';
import { variablesOf } from './variables';

export { Unsupported };

type Json = Record<string, unknown>;
/** What `me` tells a caller about themselves. */
const ME = ['id', 'username', 'email', 'confirmed', 'blocked'];

export type Engine = {
  /** @param caller the user id behind the request, once the server has verified it: whom `me` is about. */
  read: (query: string | DocumentNode, variables?: Args, caller?: string | number | null) => Promise<Json>;
  /** For `mutate.ts`: one row with the columns a field asks for, and that field's `{ data }` made of it. */
  row: (m: Model, id: number, f: Field, s: Scope) => Promise<Row | null>;
  answer: (m: Model, row: Row | null, f: Field, s: Scope) => Promise<Json>;
};

export function createEngine(run: Run, d: Dialect): Engine {
  const q = quote;

  /** The columns a set of attribute fields needs, `id` always among them. */
  function columns(m: Model, sets: SelectionSetNode[], s: Scope): string[] {
    const cols = new Set(['id']);
    for (const f of fieldsOf(sets, s)) {
      const a = m.attrs[f.name];
      if (a && isScalar(a)) cols.add(a.c);
    }
    return [...cols];
  }

  /** The selections inside `data { attributes { … } }`. */
  function inside(sets: SelectionSetNode[], path: string[], s: Scope): SelectionSetNode[] {
    let at = sets;
    for (const name of path) at = fieldsOf(at, s).filter((f) => f.name === name).flatMap((f) => f.sub);
    return at;
  }

  /** Rows of many parents in one statement, grouped by parent id. */
  async function childrenOf(opts: {
    from: string; key: string; where: string[]; order: string[]; cols: string[]; ids: number[]; b: Binds; page?: Page;
  }): Promise<Map<number, Row[]>> {
    const { b } = opts;
    const { start, limit } = opts.page ?? { start: 0, limit: -1 };
    const select = `${opts.key} pid__, ${opts.cols.map((c) => `t.${q(c)}`).join(', ')}`;
    const cond = [d.inIds(opts.key, b.add(d.ids(opts.ids))), ...opts.where].join(' and ');
    const order = opts.order.join(', ');
    const paged = start > 0 || limit !== -1;
    const sql = paged
      ? `select * from (select ${select}, row_number() over (partition by ${opts.key} order by ${order}) rn__` +
        ` from ${opts.from} where ${cond}) z where rn__ > ${start}${limit === -1 ? '' : ` and rn__ <= ${start + limit}`} order by pid__, rn__`
      : `select ${select} from ${opts.from} where ${cond} order by ${opts.key}, ${order}`;
    const out = new Map<number, Row[]>();
    for (const row of await run(sql, b.values)) {
      const pid = Number(row.pid__);
      const list = out.get(pid);
      if (list) list.push(row);
      else out.set(pid, [row]);
    }
    return out;
  }

  /** `{ id attributes { … } }` for each row. */
  async function entities(m: Model, rows: Row[], sets: SelectionSetNode[], s: Scope): Promise<Json[]> {
    const out: Json[] = rows.map(() => ({}));
    for (const f of fieldsOf(sets, s)) {
      if (f.name === 'id') rows.forEach((r, i) => (out[i][f.key] = String(r.id)));
      else if (f.name === 'attributes') {
        const inner = await attributes(m, rows, f.sub, s);
        inner.forEach((a, i) => (out[i][f.key] = a));
      } else throw new Unsupported(`${m.type}Entity.${f.name}`);
    }
    return out;
  }

  async function attributes(m: Model, rows: Row[], sets: SelectionSetNode[], s: Scope): Promise<Json[]> {
    const fields = fieldsOf(sets, s);
    // Filled per field and assembled in the order asked, so the answer reads like Strapi's.
    const values = await Promise.all(fields.map((f) => fieldValues(m, rows, f, s)));
    return rows.map((_, i) => Object.fromEntries(fields.map((f, n) => [f.key, values[n][i]])));
  }

  async function fieldValues(m: Model, rows: Row[], f: Field, s: Scope): Promise<unknown[]> {
    if (f.name === 'id' && m.component) return rows.map((r) => String(r.id));
    const a = m.attrs[f.name];
    if (!a) throw new Error(`Cannot query field ${f.name} on type ${m.type}`);
    if (isScalar(a)) {
      argsOf(f.node.arguments, s.vars, []);
      return rows.map((r) => decode(a.t, r[a.c]));
    }
    if (!rows.length) return [];
    const ids = rows.map((r) => Number(r.id));
    const target = modelOf(a.of);
    const b = new Binds(d);

    if (a.t === 'component') {
      const args = argsOf(f.node.arguments, s.vars, ['filters', 'pagination', 'sort']);
      const found = await childrenOf({
        from: `${q(`${m.table}_components`)} l join ${q(target.table)} t on t.id = l.component_id`,
        key: 'l.entity_id',
        where: [`l.field = ${b.add(f.name)}`, `l.component_type = ${b.add(a.of)}`, where(target, 't', args.filters, b)],
        order: [...orderBy(target, 't', args.sort, d), 'l."order"', 'l.id'],
        cols: columns(target, f.sub, s), ids, b, page: a.many ? pageOf(args.pagination) : undefined
      });
      return spread(ids, found, (all) => attributes(target, all, f.sub, s), a.many, (list) => list, (one) => one);
    }

    const cols = columns(target, inside(f.sub, ['data', 'attributes'], s), s);
    const dataFields = fieldsOf(f.sub, s);
    for (const x of dataFields) if (x.name !== 'data') throw new Unsupported(`${m.type}.${f.name}.${x.name}`);
    const wrap = async (all: Row[]) => {
      const parts = await Promise.all(dataFields.map((x) => entities(target, all, x.sub, s)));
      return all.map((_, i) => parts.map((p) => p[i]));
    };
    const many = (list: Json[][]) => Object.fromEntries(dataFields.map((x, n) => [x.key, list.map((p) => p[n])]));
    const one = (p: Json[] | null) => Object.fromEntries(dataFields.map((x, n) => [x.key, p ? p[n] : null]));

    if (a.t === 'media') {
      const args = argsOf(f.node.arguments, s.vars, ['filters', 'pagination', 'sort']);
      const found = await childrenOf({
        from: 'files_related_morphs l join files t on t.id = l.file_id',
        key: 'l.related_id',
        where: [`l.related_type = ${b.add(m.uid)}`, `l.field = ${b.add(f.name)}`, where(target, 't', args.filters, b)],
        order: [...orderBy(target, 't', args.sort, d), 'l."order"', 'l.id'],
        cols, ids, b, page: a.many ? pageOf(args.pagination) : undefined
      });
      return spread(ids, found, wrap, a.many, many, one);
    }

    const args = argsOf(f.node.arguments, s.vars, a.many ? LIST_ARGS : []);
    const sort = orderBy(target, 't', args.sort, d);
    const found = await childrenOf({
      from: `${q(a.link)} l join ${q(target.table)} t on t.id = l.${q(a.to)}`,
      key: `l.${q(a.from)}`,
      where: [where(target, 't', args.filters, b), ...(a.many ? rowScope(target, 't', args, false, b) : [])],
      order: [...sort, ...(!sort.length && a.ord ? [`l.${q(a.ord)}`] : []), 't.id'],
      cols, ids, b, page: a.many ? pageOf(args.pagination) : undefined
    });
    return spread(ids, found, wrap, a.many, many, one);
  }

  /** Resolve every child of every parent together, then hand each parent its own. */
  async function spread<T>(
    ids: number[], found: Map<number, Row[]>, resolve: (rows: Row[]) => Promise<T[]>,
    many: boolean, asMany: (list: T[]) => unknown, asOne: (one: T | null) => unknown
  ): Promise<unknown[]> {
    const all: Row[] = [];
    const span = new Map<number, [number, number]>();
    for (const [id, rows] of found) {
      const mine = many ? rows : rows.slice(0, 1);
      span.set(id, [all.length, all.length + mine.length]);
      all.push(...mine);
    }
    const done = await resolve(all);
    return ids.map((id) => {
      const at = span.get(id);
      const mine = at ? done.slice(at[0], at[1]) : [];
      return many ? asMany(mine) : asOne(mine[0] ?? null);
    });
  }

  /** Null for a blocked member, whose token Strapi does not accept either. Who asks with no member behind them gets an error there. */
  async function me(f: Field, caller: string | number | null | undefined, s: Scope): Promise<Json | null> {
    const m = modelOf('plugin::users-permissions.user');
    const fields = fieldsOf(f.sub, s);
    for (const x of fields) if (!ME.includes(x.name)) throw new Unsupported(`me.${x.name}`);
    const id = Number(caller ?? NaN);
    if (!Number.isSafeInteger(id)) throw new Unsupported('me, of nobody');
    const b = new Binds(d);
    const cols = columns(m, f.sub, s).map((c) => `t.${q(c)}`).join(', ');
    const [row] = await run(`select ${cols} from ${q(m.table)} t where t.id = ${b.add(id)} and t.blocked is not true`, b.values);
    if (!row) return null;
    const values = await Promise.all(fields.map((x) => (x.name === 'id' ? [String(row.id)] : fieldValues(m, [row], x, s))));
    return Object.fromEntries(fields.map((x, i) => [x.key, values[i][0]]));
  }

  async function root(f: Field, s: Scope): Promise<unknown> {
    const entry = ROOTS.get(f.name);
    if (!entry) throw new Unsupported(`Query.${f.name}`);
    const { model: m, many } = entry;
    const parts = fieldsOf(f.sub, s);
    const cols = columns(m, inside(f.sub, ['data', 'attributes'], s), s).map((c) => `t.${q(c)}`).join(', ');

    if (!many) {
      const args = argsOf(f.node.arguments, s.vars, m.single ? ['publicationState', 'locale'] : ['id', 'locale']);
      const b = new Binds(d);
      const cond = m.single ? rowScope(m, 't', args, true, b) : [`t.id = ${b.add(args.id ?? null)}`];
      const rows = !m.single && args.id == null ? [] : await run(
        `select ${cols} from ${q(m.table)} t where ${cond.join(' and ') || '1 = 1'} order by t.id limit 1`, b.values
      );
      const out: Json = {};
      for (const p of parts) {
        if (p.name !== 'data') throw new Unsupported(`${f.name}.${p.name}`);
        out[p.key] = (await entities(m, rows, p.sub, s))[0] ?? null;
      }
      return out;
    }

    const args = argsOf(f.node.arguments, s.vars, LIST_ARGS);
    const page = pageOf(args.pagination);
    const conditions = (b: Binds) => [...rowScope(m, 't', args, true, b), where(m, 't', args.filters, b)].join(' and ');
    const out: Json = {};
    await Promise.all(parts.map(async (p) => {
      out[p.key] = undefined; // keeps the order asked
      const b = new Binds(d);
      if (p.name === 'data') {
        const rows = await run(
          `select ${cols} from ${q(m.table)} t where ${conditions(b)}` +
            ` order by ${[...orderBy(m, 't', args.sort, d), 't.id'].join(', ')}` +
            (page.limit === -1 ? (page.start && d.name === 'sqlite' ? ' limit -1' : '') : ` limit ${page.limit}`) +
            (page.start ? ` offset ${page.start}` : ''),
          b.values
        );
        out[p.key] = await entities(m, rows, p.sub, s);
      } else if (p.name === 'meta') {
        const [row] = await run(`select count(*) n from ${q(m.table)} t where ${conditions(b)}`, b.values);
        out[p.key] = meta(p, page, Number(row.n), s);
      } else throw new Unsupported(`${f.name}.${p.name}`);
    }));
    return out;
  }

  async function row(m: Model, id: number, f: Field, s: Scope): Promise<Row | null> {
    const b = new Binds(d);
    const cols = columns(m, inside(f.sub, ['data', 'attributes'], s), s).map((c) => `t.${q(c)}`).join(', ');
    return (await run(`select ${cols} from ${q(m.table)} t where t.id = ${b.add(id)}`, b.values))[0] ?? null;
  }

  async function answer(m: Model, one: Row | null, f: Field, s: Scope): Promise<Json> {
    const out: Json = {};
    for (const p of fieldsOf(f.sub, s)) {
      if (p.name !== 'data') throw new Unsupported(`${f.name}.${p.name}`);
      out[p.key] = one ? (await entities(m, [one], p.sub, s))[0] : null;
    }
    return out;
  }

  function meta(p: Field, { start, limit }: Page, total: number, s: Scope): Json {
    const size = Math.max(limit, 1);
    // For "all of them" Strapi reports page 1 of 1 and the number of rows as the size.
    const numbers: Json = limit === -1
      ? { total, page: 1, pageSize: total - start, pageCount: 1 }
      : { total, page: Math.floor(start / size) + 1, pageSize: size, pageCount: Math.ceil(total / size) };
    const out: Json = {};
    for (const f of fieldsOf(p.sub, s)) {
      if (f.name !== 'pagination') throw new Unsupported(`meta.${f.name}`);
      out[f.key] = Object.fromEntries(fieldsOf(f.sub, s).map((x) => [x.key, numbers[x.name] ?? null]));
    }
    return out;
  }

  return {
    row,
    answer,
    async read(query, variables = {}, caller) {
      const doc = typeof query === 'string' ? parse(query, { noLocation: true }) : query;
      const ops = doc.definitions.filter((x) => x.kind === 'OperationDefinition');
      const op = ops[0];
      if (ops.length !== 1 || op.operation !== 'query') throw new Unsupported('Only a single query');
      const fragments = new Map(
        doc.definitions.filter((x): x is FragmentDefinitionNode => x.kind === 'FragmentDefinition').map((x) => [x.name.value, x])
      );
      const s: Scope = { vars: variablesOf(op, variables), fragments };
      const fields = fieldsOf([op.selectionSet], s);
      const values = await Promise.all(fields.map((f) => (f.name === 'me' ? me(f, caller, s) : root(f, s))));
      return Object.fromEntries(fields.map((f, i) => [f.key, values[i]]));
    }
  };
}
