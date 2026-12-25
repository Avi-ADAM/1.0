/**
 * The part of the tables one question reads: what a member's device keeps, so that it
 * can answer that question by itself (docs/inprogress/PLAN_OWN_DATA_LAYER.md §5).
 *
 * The question is the permission. It is one of ours and never the caller's, and nothing
 * travels but the rows and the columns it names: a field left out of it is not on the
 * device at all, and asking the device for it fails instead of answering "empty".
 *
 * The device's tables carry the server's names, so the same engine answers there.
 */
import { Kind, type DocumentNode, type FragmentDefinitionNode, type SelectionSetNode } from 'graphql';
import { decode, instantToDb, quote as q, type Dialect, type Row, type Run } from './dialect';
import { Binds, pageOf, scope as rowScope } from './filters';
import { isScalar, modelOf, ROOTS, type Model, type ScalarType } from './model';
import { argsOf, fieldsOf, Unsupported, type Args, type Scope } from './values';

/** By table: its columns, `id` first, and its rows in the order of their ids. */
export type Slice = Record<string, { cols: [name: string, type: 'integer' | 'real' | 'text'][]; rows: unknown[][] }>;

const NUMBER: Partial<Record<ScalarType, 'integer' | 'real'>> = {
  integer: 'integer', biginteger: 'integer', boolean: 'integer', decimal: 'real', float: 'real'
};

/** A column's value as the device stores it, whichever database it came from. */
function stored(type: ScalarType, raw: unknown): unknown {
  const v = decode(type, raw);
  if (v === null) return null;
  if (type === 'datetime') return instantToDb(v);
  return typeof v === 'boolean' ? Number(v) : typeof v === 'object' ? JSON.stringify(v) : v;
}

type Columns = Map<string, ScalarType>;

/**
 * Walks the question as `read.ts` does, one level at a time, and keeps what it passes.
 * Only lists asked for whole: a page of a list has no meaning in a copy.
 */
export async function sliceOf(run: Run, d: Dialect, doc: DocumentNode, variables: Args): Promise<Slice> {
  const tables = new Map<string, { cols: Columns; rows: Map<number, Row> }>();

  /** The same row may be reached by two roads that name different fields of it. */
  function keep(table: string, cols: Columns, id: number, row: Row, prefix = '') {
    let t = tables.get(table);
    if (!t) tables.set(table, (t = { cols: new Map(), rows: new Map() }));
    let had = t.rows.get(id);
    if (!had) t.rows.set(id, (had = {}));
    for (const [c, type] of cols) {
      t.cols.set(c, type);
      had[c] = stored(type, row[prefix + c]);
    }
  }

  /** The columns these fields need, and the ones the engine itself looks at. */
  function columnsOf(m: Model, sets: SelectionSetNode[], s: Scope): Columns {
    const cols: Columns = new Map();
    if (m.dp) cols.set('published_at', 'datetime');
    if (m.i18n) cols.set('locale', 'string');
    for (const f of fieldsOf(sets, s)) {
      const a = m.attrs[f.name];
      if (a && isScalar(a)) cols.set(a.c, a.t);
    }
    return cols;
  }

  const inside = (sets: SelectionSetNode[], name: string, s: Scope) => fieldsOf(sets, s).filter((f) => f.name === name).flatMap((f) => f.sub);

  /** `ids`' own links of every kind these fields name, and whoever stands at the other end. */
  async function follow(m: Model, ids: number[], sets: SelectionSetNode[], s: Scope): Promise<void> {
    if (!ids.length) return;
    for (const f of fieldsOf(sets, s)) {
      if (f.name === 'id' || f.name === '__typename') continue;
      const a = m.attrs[f.name];
      if (!a) throw new Error(`Cannot query field ${f.name} on type ${m.type}`);
      if (isScalar(a)) continue;
      if (a.t === 'media') throw new Unsupported(`a file in a copy: ${m.type}.${f.name}`);
      const args = argsOf(f.node.arguments, s.vars, a.many ? ['pagination'] : []);
      if (a.many && pageOf(args.pagination).limit !== -1) throw new Unsupported(`a page of a list in a copy: ${m.type}.${f.name}`);

      const target = modelOf(a.of);
      const sub = a.t === 'component' ? f.sub : inside(inside(f.sub, 'data', s), 'attributes', s);
      const cols = columnsOf(target, sub, s);
      const b = new Binds(d);
      const component = a.t === 'component';
      const link = component ? `${m.table}_components` : a.link;
      const [from, to] = component ? ['entity_id', 'component_id'] : [a.from, a.to];
      const linkCols: Columns = new Map<string, ScalarType>([[from, 'integer'], [to, 'integer']]);
      if (component) linkCols.set('component_type', 'string').set('field', 'string').set('order', 'float');
      else if (a.ord) linkCols.set(a.ord, 'integer');

      const where = [d.inIds(`l.${q(from)}`, b.add(d.ids(ids)))];
      if (component) where.push(`l.field = ${b.add(f.name)}`, `l.component_type = ${b.add(a.of)}`);
      else if (a.many) where.push(...rowScope(target, 't', {}, false, b));
      const select = [
        'l.id l__id', 't.id t__id',
        ...[...linkCols.keys()].map((c) => `l.${q(c)} ${q(`l__${c}`)}`),
        ...[...cols.keys()].map((c) => `t.${q(c)} ${q(`t__${c}`)}`)
      ];
      const rows = await run(
        `select ${select.join(', ')} from ${q(link)} l join ${q(target.table)} t on t.id = l.${q(to)} where ${where.join(' and ')}`,
        b.values
      );
      // Even with nothing in it, the table must be there to be asked.
      for (const [name, c] of [[link, linkCols], [target.table, cols]] as const) {
        const t = tables.get(name) ?? { cols: new Map(), rows: new Map() };
        for (const [k, type] of c) t.cols.set(k, type);
        tables.set(name, t);
      }
      for (const row of rows) {
        keep(link, linkCols, Number(row.l__id), row, 'l__');
        keep(target.table, cols, Number(row.t__id), row, 't__');
      }
      await follow(target, [...new Set(rows.map((r) => Number(r.t__id)))], sub, s);
    }
  }

  const op = doc.definitions.find((x) => x.kind === Kind.OPERATION_DEFINITION);
  if (op?.kind !== Kind.OPERATION_DEFINITION) throw new Error('Nothing asked');
  const fragments = new Map(doc.definitions.filter((x): x is FragmentDefinitionNode => x.kind === Kind.FRAGMENT_DEFINITION).map((x) => [x.name.value, x]));
  const s: Scope = { vars: variables, fragments };
  for (const f of fieldsOf([op.selectionSet], s)) {
    const entry = ROOTS.get(f.name);
    if (!entry || entry.many) throw new Unsupported(`a copy of Query.${f.name}`);
    const m = entry.model;
    const id = Number(argsOf(f.node.arguments, s.vars, ['id']).id);
    if (!Number.isSafeInteger(id)) throw new Error(`${f.name}: which one?`);
    const sub = inside(inside(f.sub, 'data', s), 'attributes', s);
    const cols = columnsOf(m, sub, s);
    const [row] = await run(`select ${['id', ...cols.keys()].map(q).join(', ')} from ${q(m.table)} where id = ${d.param(1)}`, [id]);
    if (!row) continue;
    keep(m.table, cols, id, row);
    await follow(m, [id], sub, s);
  }

  const out: Slice = {};
  for (const [name, t] of [...tables].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const cols = [...t.cols].sort(([a], [b]) => (a < b ? -1 : 1));
    out[name] = {
      cols: [['id', 'integer'], ...cols.map(([c, type]) => [c, NUMBER[type] ?? 'text'] as [string, 'integer' | 'real' | 'text'])],
      rows: [...t.rows].sort(([a], [b]) => a - b).map(([id, row]) => [id, ...cols.map(([c]) => row[c] ?? null)])
    };
  }
  return out;
}

/**
 * Puts a slice in a SQLite in place of the one kept before under the same name. What the
 * new one no longer has is removed, unless another slice on this device still holds it.
 * The caller opens the transaction.
 */
export async function keepSlice(run: Run, name: string, tag: string, at: number, slice: Slice): Promise<void> {
  await run('create table if not exists own_slices (name text primary key, tag text, at integer)', []);
  await run('create table if not exists own_rows (tbl text, row_id integer, name text, primary key (tbl, row_id, name)) without rowid', []);

  for (const [table, { cols }] of Object.entries(slice)) {
    await run(`create table if not exists ${q(table)} (id integer primary key)`, []);
    const has = new Set((await run(`select name from pragma_table_info(?1)`, [table])).map((r) => r.name));
    for (const [c, type] of cols) {
      if (!has.has(c)) await run(`alter table ${q(table)} add column ${q(c)} ${type}`, []);
      if (/_id$/.test(c)) await run(`create index if not exists ${q(`${table}_${c}`)} on ${q(table)} (${q(c)})`, []);
    }
  }

  const before = await run('select tbl, row_id from own_rows where name = ?1', [name]);
  await run('delete from own_rows where name = ?1', [name]);
  const now = new Map(Object.entries(slice).map(([t, { rows }]) => [t, new Set(rows.map((r) => Number(r[0])))]));
  for (const { tbl, row_id } of before) {
    if (now.get(String(tbl))?.has(Number(row_id))) continue;
    await run(`delete from ${q(String(tbl))} where id = ?1 and not exists (select 1 from own_rows where tbl = ?2 and row_id = ?1)`, [row_id, tbl]);
  }

  for (const [table, { cols, rows }] of Object.entries(slice)) {
    const names = cols.map(([c]) => q(c));
    const set = names.slice(1).map((c) => `${c} = excluded.${c}`).join(', ');
    const insert =
      `insert into ${q(table)} (${names.join(', ')}) values (${names.map((_, i) => `?${i + 1}`).join(', ')})` +
      ` on conflict (id) do ${set ? `update set ${set}` : 'nothing'}`;
    for (const row of rows) {
      await run(insert, row);
      await run('insert into own_rows (tbl, row_id, name) values (?1, ?2, ?3)', [table, row[0], name]);
    }
  }
  await run('insert into own_slices (name, tag, at) values (?1, ?2, ?3) on conflict (name) do update set tag = excluded.tag, at = excluded.at', [name, tag, at]);
}

/** Which slice stands here under this name, and from when. */
export async function sliceKept(run: Run, name: string): Promise<{ tag: string; at: number } | null> {
  const [there] = await run("select 1 one from sqlite_master where name = 'own_slices'", []);
  const [row] = there ? await run('select tag, at from own_slices where name = ?1', [name]) : [];
  return row ? { tag: String(row.tag), at: Number(row.at) } : null;
}
