/**
 * The write engine: creates, changes and deletes rows as Strapi 4 does, in the
 * same tables, without Strapi. Next to `read.ts`, and as free of the server.
 *
 * It opens no transaction. `run` must already be inside one, and that is the
 * point: a caller can put a signed event, an audit row and several writes in
 * the same one, and then all of them are kept or none
 * (docs/inprogress/PLAN_OWN_DATA_LAYER.md §3).
 *
 * Like the reading side, it decides nothing about who may write.
 */
import { instantToDb, quote as q, type Dialect, type Row, type Run } from './dialect';
import { Binds, orderBy, where } from './filters';
import { isScalar, MODELS, modelOf, type MediaAttr, type Model, type RelationAttr, type ScalarAttr } from './model';
import raw from './rules.generated.json';
import { spaceOf } from './space';

/** What was sent breaks a rule of the model. Its text may be shown to whoever sent it. */
export class Invalid extends Error {
  constructor(message: string, readonly path?: string) {
    super(message);
  }
}

type Rule = {
  /** Default, required, unique, allowed values, limits (number, then length), pattern. */
  d?: unknown; r?: 1; u?: 1; e?: string[]; min?: number; max?: number; lo?: number; hi?: number; rx?: string;
  /** A relation: its kind, whether the other side sees it, and its place in the other side's list. */
  k?: string; b?: 1; inv?: string;
  /** A field that can be written and never read. */
  p?: ScalarAttr;
};
const RULES = raw as unknown as Record<string, Record<string, Rule>>;
const NO_RULES: Record<string, Rule> = {};
const NO_RULE: Rule = {};
const USER = 'plugin::users-permissions.user';
/** The language Strapi gives a row that names none; the same one `filters.ts` reads by. */
const LOCALE = 'en';

export type Data = Record<string, unknown>;
/** `space` is whose the row was (`space.ts`), kept for a deleted one only: its links go with it. */
export type Written = { op: 'create' | 'update' | 'delete'; uid: string; id: number; fields: string[]; space?: string | null };

/** What a table does by itself around a write (Strapi's lifecycles). `before` may add to `data`. */
export type Hook = {
  before?: (e: { op: Written['op']; id: number | null; data: Data; state: Data }, w: Writer) => Promise<void> | void;
  after?: (e: { op: Written['op']; id: number; data: Data; state: Data }, w: Writer) => Promise<void> | void;
};

export type Writer = {
  /** @param columns raw columns the model hides, a password hash say. Names come from code, never from a caller. */
  create: (uid: string, data: Data, columns?: Data) => Promise<number>;
  /** @returns false when there is no such row. */
  update: (uid: string, id: number, data: Data) => Promise<boolean>;
  remove: (uid: string, id: number) => Promise<boolean>;
  /** For hooks: the same writes with no rules checked and no hooks of their own. */
  add: (uid: string, data: Data) => Promise<number>;
  set: (uid: string, id: number, data: Data) => Promise<void>;
  /** One row's own fields as stored, by attribute name; the ids a relation holds; the ids a filter finds. */
  peek: (uid: string, id: number, keys: string[]) => Promise<Data | null>;
  linked: (uid: string, id: number, key: string) => Promise<number[]>;
  ids: (uid: string, filters: Data, sort?: string) => Promise<number[]>;
  /** Everything written so far through this writer, in order. */
  written: Written[];
  run: Run;
};

const scalarOf = (m: Model, k: string): ScalarAttr | null => {
  const a = m.attrs[k];
  if (a) return isScalar(a) ? a : null;
  return RULES[m.uid]?.[k]?.p ?? null;
};
const isRelation = (a: unknown): a is RelationAttr => (a as { t?: string } | undefined)?.t === 'relation';
const list = (v: unknown): unknown[] => (v === null || v === undefined ? [] : Array.isArray(v) ? v : [v]);

/** Ids as they are sent: `5`, `"5"` or `{ id: 5 }`, one or many. The first of a repeated one counts. */
export function idsOf(v: unknown, path = 'relation'): number[] {
  const out = new Set<number>();
  for (const x of list(v)) {
    if (x === null || x === undefined) continue;
    const id = Number(typeof x === 'object' ? (x as { id?: unknown }).id : x);
    if (!Number.isSafeInteger(id)) throw new Invalid(`${path} is not a valid id`, path);
    out.add(id);
  }
  return [...out];
}

const TIME = /^(\d\d):(\d\d):(\d\d)(?:\.(\d{1,3}))?$/;
const INSTANT = /^\d{4}-\d\d-\d\d[T ]\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:?\d\d)$/i;

/** A value as its column holds it. Refuses the wrong type, as GraphQL does before Strapi sees it. */
export function encode(a: ScalarAttr, v: unknown, path: string): unknown {
  if (v === null) return null;
  const wrong = () => new Invalid(`${path} is not a valid ${a.t}`, path);
  switch (a.t) {
    case 'integer':
      if (!Number.isSafeInteger(v) || Math.abs(v as number) >= 2 ** 31) throw wrong();
      return v;
    case 'biginteger':
      if (!Number.isSafeInteger(typeof v === 'string' && v.trim() ? Number(v) : v)) throw wrong();
      return v;
    case 'decimal':
    case 'float':
      if (typeof v !== 'number' || !Number.isFinite(v)) throw wrong();
      return v;
    case 'boolean':
      if (typeof v !== 'boolean') throw wrong();
      return v;
    case 'datetime': {
      const ok = v instanceof Date || (typeof v === 'string' && INSTANT.test(v));
      if (!ok || Number.isNaN(+new Date(v as string))) throw wrong();
      return instantToDb(v);
    }
    case 'date':
      if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v))) throw wrong();
      return v;
    case 'time': {
      const t = typeof v === 'string' ? TIME.exec(v) : null;
      if (!t) throw wrong();
      return `${t[1]}:${t[2]}:${t[3]}.${(t[4] ?? '').padEnd(3, '0')}`;
    }
    case 'json':
    case 'blocks':
      return JSON.stringify(v);
    default:
      if (typeof v !== 'string') throw wrong();
      return v;
  }
}

function limits(a: ScalarAttr, r: Rule, v: unknown, path: string, draft: boolean) {
  if (r.e && !r.e.includes(v as string)) throw new Invalid(`${path} must be one of the following values: ${r.e.join(', ')}`, path);
  if (r.min !== undefined && Number(v) < Number(r.min)) throw new Invalid(`${path} must be greater than or equal to ${r.min}`, path);
  if (r.max !== undefined && Number(v) > Number(r.max)) throw new Invalid(`${path} must be less than or equal to ${r.max}`, path);
  const size = typeof v === 'string' ? v.length : 0;
  if (r.lo !== undefined && !draft && size < r.lo) throw new Invalid(`${path} must be at least ${r.lo} characters`, path);
  if (r.hi !== undefined && size > r.hi) throw new Invalid(`${path} must be at most ${r.hi} characters`, path);
  if (r.rx !== undefined && !(v === '' && !r.r) && !new RegExp(r.rx).test(String(v))) throw new Invalid(`${path} has an invalid format`, path);
  if (a.t === 'uid' && !/^[A-Za-z0-9-_.~]*$/.test(v as string)) throw new Invalid(`${path} has an invalid format`, path);
  if (a.t === 'email' && !/^[^\s@]+@[^\s@]+$/.test(v as string)) throw new Invalid(`${path} must be a valid email`, path);
}

export function createWriter(run: Run, d: Dialect, hooks: Record<string, Hook> = {}, now = () => new Date()): Writer {
  const written: Written[] = [];

  /** Names nobody declared, before anything is written: a field that quietly is not there loses data. */
  function known(m: Model, data: unknown, path: string): asserts data is Data {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Invalid(`${path || m.type} is not an object`);
    for (const k of Object.keys(data)) {
      if (k === 'id' && m.component) continue;
      if (k === 'localizations' || !(m.attrs[k] || scalarOf(m, k))) throw new Invalid(`Field "${k}" is not defined by ${m.type}`);
    }
  }

  /** The whole tree is checked first, and every row it points at is looked for once. */
  async function validate(m: Model, data: Data, id: number | null, creating: boolean, draft: boolean) {
    const points = new Map<string, Set<number>>();
    const unique: { m: Model; a: ScalarAttr; v: unknown; own: number | null }[] = [];

    const walk = (at: Model, value: unknown, own: number | null, path: string) => {
      known(at, value, path);
      const rules = RULES[at.uid] ?? NO_RULES;
      for (const k of new Set([...Object.keys(rules), ...Object.keys(value)])) {
        if (k === 'id') continue;
        const r = rules[k] ?? NO_RULE;
        const v = value[k];
        const here = path ? `${path}.${k}` : k;
        if (r.r && !draft && (v === null || (v === undefined && creating && r.d === undefined))) {
          throw new Invalid(`${here} must be defined.`, here);
        }
        const a = at.attrs[k];
        // An empty list is how a repeated part is cleared; Strapi refuses null there, required or not.
        if (v === null && a?.t === 'component' && a.many) throw new Invalid(`${here} must be a list`, here);
        if (v === null || v === undefined) continue;
        const s = scalarOf(at, k);
        if (s) {
          encode(s, v, here);
          limits(s, r, v, here, draft);
          if (r.u) unique.push({ m: at, a: s, v, own });
        } else if (a.t === 'component') {
          if (Array.isArray(v) !== a.many) throw new Invalid(`${here} must be ${a.many ? 'a list' : 'one value'}`, here);
          const items = list(v);
          if (r.min !== undefined && (r.r || items.length) && items.length < r.min) throw new Invalid(`${here} must have at least ${r.min} items`, here);
          if (r.max !== undefined && items.length > r.max) throw new Invalid(`${here} must have less than or equal to ${r.max} items`, here);
          items.forEach((x, i) => walk(modelOf(a.of), x, Number((x as Data | null)?.id) || null, a.many ? `${here}[${i}]` : here));
        } else {
          const { of } = a as RelationAttr | MediaAttr;
          const found = points.get(of) ?? new Set();
          for (const x of idsOf(v, here)) found.add(x);
          points.set(of, found);
        }
      }
    };
    walk(m, data, id, '');

    for (const [uid, ids] of points) {
      if (!ids.size) continue;
      const b = new Binds(d);
      const [row] = await run(`select count(*) n from ${q(modelOf(uid).table)} t where ${d.inIds('t.id', b.add(d.ids([...ids])))}`, b.values);
      const gone = ids.size - Number(row.n);
      if (gone) throw new Invalid(`${gone} relation(s) of type ${uid} associated with this entity do not exist`);
    }
    for (const x of unique) {
      const b = new Binds(d);
      const rows = await run(
        `select 1 one from ${q(x.m.table)} where ${q(x.a.c)} = ${b.add(encode(x.a, x.v, ''))} and id <> ${b.add(x.own ?? 0)} limit 1`, b.values
      );
      if (rows.length) throw new Invalid('This attribute must be unique');
    }
  }

  async function save(m: Model, id: number | null, input: Data, columns: Data = {}): Promise<number> {
    const creating = id === null;
    const data = { ...input };
    const at = now();
    if (creating) {
      for (const [k, r] of Object.entries(RULES[m.uid] ?? NO_RULES)) if (r.d !== undefined && data[k] === undefined) data[k] = r.d;
    }
    if (!m.component) {
      if (creating) data.createdAt ??= at;
      data.updatedAt = (creating ? data.updatedAt : null) ?? at;
      if (creating && m.i18n) data.locale ??= LOCALE;
    }

    const b = new Binds(d);
    const cols: string[] = [];
    const values: string[] = [];
    const put = (c: string, v: unknown) => {
      cols.push(q(c));
      values.push(b.add(v));
    };
    for (const [k, v] of Object.entries(data)) {
      const a = v === undefined || k === 'id' ? null : scalarOf(m, k);
      if (a) put(a.c, encode(a, v, k));
    }
    for (const [c, v] of Object.entries(columns)) put(c, v);

    if (creating) {
      const [row] = await run(
        `insert into ${q(m.table)} ${cols.length ? `(${cols.join(', ')}) values (${values.join(', ')})` : 'default values'} returning id`, b.values
      );
      id = Number(row.id);
    } else if (cols.length) {
      await run(`update ${q(m.table)} set ${cols.map((c, i) => `${c} = ${values[i]}`).join(', ')} where id = ${b.add(id)}`, b.values);
    }

    for (const [k, a] of Object.entries(m.attrs)) {
      const v = data[k];
      if (v === undefined || isScalar(a)) continue;
      if (a.t === 'component') await parts(m, id!, k, a.of, a.many, v);
      else if (a.t === 'media') await media(m, id!, k, idsOf(v, k), a.many, creating);
      else if (k !== 'localizations') await links(m, id!, k, a, idsOf(v, k), creating);
    }
    return id!;
  }

  /** The components of one field: the ones sent with an id stay and change, the rest are new, the others go. */
  async function parts(m: Model, id: number, k: string, of: string, many: boolean, v: unknown) {
    const cm = modelOf(of);
    const table = q(`${m.table}_components`);
    const old = await partIds(m, id, k);
    const items = list(v) as Data[];
    const keep = items.filter((x) => x.id !== undefined && x.id !== null).map((x) => Number(x.id));
    if (keep.some((x) => !old.includes(x))) throw new Invalid(`Some of the provided components in ${k} are not related to the entity`, k);
    for (const x of old) if (!keep.includes(x)) await drop(cm, x);
    if (old.length) {
      const b = new Binds(d);
      await run(`delete from ${table} where entity_id = ${b.add(id)} and field = ${b.add(k)}`, b.values);
    }
    let place = 0;
    for (const { id: known, ...x } of items) {
      const part = await save(cm, known === undefined || known === null ? null : Number(known), x);
      const b = new Binds(d);
      await run(
        `insert into ${table} (entity_id, component_id, component_type, field, "order") values` +
          ` (${[id, part, of, k, many ? ++place : null].map((y) => b.add(y)).join(', ')})`, b.values
      );
    }
  }

  async function partIds(m: Model, id: number, k: string): Promise<number[]> {
    const b = new Binds(d);
    const rows = await run(`select component_id from ${q(`${m.table}_components`)} where entity_id = ${b.add(id)} and field = ${b.add(k)}`, b.values);
    return rows.map((r) => Number(r.component_id));
  }

  async function media(m: Model, id: number, k: string, files: number[], many: boolean, creating: boolean) {
    if (!creating) {
      const b = new Binds(d);
      await run(`delete from files_related_morphs where related_id = ${b.add(id)} and related_type = ${b.add(m.uid)} and field = ${b.add(k)}`, b.values);
    }
    const want = many ? files : files.slice(-1);
    if (!want.length) return;
    const b = new Binds(d);
    const rows = want.map((f, i) => `(${[f, id, m.uid, k, i + 1].map((x) => b.add(x)).join(', ')})`);
    await run(`insert into files_related_morphs (file_id, related_id, related_type, field, "order") values ${rows.join(', ')}`, b.values);
  }

  async function links(m: Model, id: number, k: string, a: RelationAttr, sent: number[], creating: boolean) {
    const { b: both, inv } = RULES[m.uid]?.[k] ?? NO_RULE;
    const [table, from, to] = [q(a.link), q(a.from), q(a.to)];
    const want = a.many ? sent : sent.slice(-1);

    if (!creating) {
      const b = new Binds(d);
      const gone = await run(
        `delete from ${table} where ${from} = ${b.add(id)} and not (${d.inIds(to, b.add(d.ids(want)))}) returning ${to} other`, b.values
      );
      if (gone.length) {
        if (a.ord) await renumber(a.link, a.from, a.ord, [id]);
        if (inv) await renumber(a.link, a.to, inv, gone.map((r) => Number(r.other)));
      }
    }
    if (want.length) {
      const b = new Binds(d);
      const cols = [from, to, ...(a.ord ? [q(a.ord)] : []), ...(inv ? [q(inv)] : [])];
      const rows = want.map((other, i) => {
        const o = b.add(other);
        // Without the cast Postgres cannot tell what type a bare parameter is in here.
        const last = `(select coalesce(max(x.${q(inv ?? '')}), 0) + 1 from ${table} x where x.${to} = cast(${o} as integer))`;
        return `(${[b.add(id), o, ...(a.ord ? [b.add(i + 1)] : []), ...(inv ? [last] : [])].join(', ')})`;
      });
      await run(
        `insert into ${table} (${cols.join(', ')}) values ${rows.join(', ')} on conflict (${from}, ${to}) do ` +
          (a.ord ? `update set ${q(a.ord)} = excluded.${q(a.ord)}` : 'nothing'), b.values
      );
    }
    // The other side holds one partner only: take it from whoever held it.
    if (both && /^one/.test(kindOf(m, k)) && want.length) {
      const b = new Binds(d);
      await run(`delete from ${table} where ${d.inIds(to, b.add(d.ids(want)))} and ${from} <> ${b.add(id)}`, b.values);
    }
  }

  /** Closes the holes a removed link leaves in a list, so its places stay 1, 2, 3. */
  async function renumber(link: string, by: string, ord: string, ids: number[]) {
    const b = new Binds(d);
    await run(
      `update ${q(link)} set ${q(ord)} = n.place from (select id, row_number() over (partition by ${q(by)} order by ${d.order(q(ord), false)}) place` +
        ` from ${q(link)} where ${d.inIds(q(by), b.add(d.ids(ids)))}) n where n.id = ${q(link)}.id`, b.values
    );
  }

  async function drop(m: Model, id: number) {
    for (const [k, a] of Object.entries(m.attrs)) {
      if (a.t === 'component') for (const x of await partIds(m, id, k)) await drop(modelOf(a.of), x);
      if (a.t === 'media') {
        const b = new Binds(d);
        await run(`delete from files_related_morphs where related_id = ${b.add(id)} and related_type = ${b.add(m.uid)} and field = ${b.add(k)}`, b.values);
      }
    }
    // Strapi's Postgres has a foreign key for each of these; a device's copy has none.
    if (d.name === 'sqlite') {
      const own = [...linksTo(m.uid)];
      if (Object.values(m.attrs).some((a) => a.t === 'component')) own.push([`${m.table}_components`, 'entity_id']);
      for (const [table, col] of own) await run(`delete from ${q(table)} where ${q(col)} = ${d.param(1)}`, [id]);
    }
    await run(`delete from ${q(m.table)} where id = ${d.param(1)}`, [id]);
  }

  async function exists(m: Model, id: number): Promise<Row | null> {
    const [row] = await run(`select id${m.dp ? ', published_at' : ''} from ${q(m.table)} where id = ${d.param(1)}`, [id]);
    return row ?? null;
  }

  async function takenBy(id: number | null, data: Data) {
    for (const [k, message] of [['email', 'Email already taken'], ['username', 'Username already taken']] as const) {
      if (typeof data[k] !== 'string') continue;
      if (k === 'email') data[k] = (data[k] as string).toLowerCase();
      const b = new Binds(d);
      const rows = await run(`select 1 one from ${q(modelOf(USER).table)} where ${q(k)} = ${b.add(data[k])} and id <> ${b.add(id ?? 0)} limit 1`, b.values);
      if (rows.length) throw new Invalid(message, k);
    }
  }

  const w: Writer = {
    written,
    run,
    async create(uid, input, columns) {
      const m = modelOf(uid);
      const data = { ...input };
      if (uid === USER) await takenBy(null, data);
      const state: Data = {};
      await hooks[uid]?.before?.({ op: 'create', id: null, data, state }, w);
      await validate(m, data, null, true, Boolean(m.dp) && data.publishedAt === null);
      const id = await save(m, null, data, columns);
      written.push({ op: 'create', uid, id, fields: Object.keys(input) });
      await hooks[uid]?.after?.({ op: 'create', id, data, state }, w);
      return id;
    },
    async update(uid, id, input) {
      const m = modelOf(uid);
      const was = await exists(m, id);
      if (!was) return false;
      const { locale: _locale, localizations: _same, ...data } = input;
      if (!m.i18n && _locale !== undefined) data.locale = _locale;
      if (uid === USER) await takenBy(id, data);
      const state: Data = {};
      await hooks[uid]?.before?.({ op: 'update', id, data, state }, w);
      await validate(m, data, id, false, Boolean(m.dp) && was.published_at === null);
      await save(m, id, data);
      written.push({ op: 'update', uid, id, fields: Object.keys(data) });
      await hooks[uid]?.after?.({ op: 'update', id, data, state }, w);
      return true;
    },
    async remove(uid, id) {
      const m = modelOf(uid);
      if (!(await exists(m, id))) return false;
      const state: Data = {};
      await hooks[uid]?.before?.({ op: 'delete', id, data: {}, state }, w);
      const space = await spaceOf(run, d, uid, id);
      await drop(m, id);
      written.push({ op: 'delete', uid, id, fields: [], space });
      await hooks[uid]?.after?.({ op: 'delete', id, data: {}, state }, w);
      return true;
    },
    async add(uid, data) {
      const id = await save(modelOf(uid), null, data);
      written.push({ op: 'create', uid, id, fields: Object.keys(data) });
      return id;
    },
    async set(uid, id, data) {
      await save(modelOf(uid), id, data);
      written.push({ op: 'update', uid, id, fields: Object.keys(data) });
    },
    async ids(uid, filters, sort) {
      const m = modelOf(uid);
      const b = new Binds(d);
      const rows = await run(
        `select t.id from ${q(m.table)} t where ${where(m, 't', filters, b)} order by ${[...orderBy(m, 't', sort, d), 't.id'].join(', ')}`, b.values
      );
      return rows.map((r) => Number(r.id));
    },
    async peek(uid, id, keys) {
      const m = modelOf(uid);
      const cols = keys.map((k) => {
        const a = scalarOf(m, k);
        if (!a) throw new Error(`${m.type}.${k} is not a field`);
        return a.c;
      });
      const [row] = await run(`select ${['id', ...cols].map(q).join(', ')} from ${q(m.table)} where id = ${d.param(1)}`, [id]);
      return row ? Object.fromEntries(keys.map((k, i) => [k, row[cols[i]] ?? null])) : null;
    },
    async linked(uid, id, key) {
      const a = modelOf(uid).attrs[key];
      if (!isRelation(a)) throw new Error(`${uid}.${key} is not a relation`);
      const rows = await run(`select ${q(a.to)} other from ${q(a.link)} where ${q(a.from)} = ${d.param(1)} order by ${q(a.ord ?? 'id')}`, [id]);
      return rows.map((r) => Number(r.other));
    }
  };
  return w;
}

const kindOf = (m: Model, k: string) => RULES[m.uid]?.[k]?.k ?? '';

/** Every link table that can name a row of this model, and the column it is named in. */
const LINKS_TO = new Map<string, [string, string][]>();
function linksTo(uid: string): [string, string][] {
  if (!LINKS_TO.size) {
    const seen = new Set<string>();
    const add = (of: string, table: string, col: string) => {
      if (seen.has(`${table}.${col}`)) return;
      seen.add(`${table}.${col}`);
      LINKS_TO.set(of, [...(LINKS_TO.get(of) ?? []), [table, col]]);
    };
    for (const m of MODELS.values()) {
      for (const a of Object.values(m.attrs)) {
        if (!isRelation(a)) continue;
        add(m.uid, a.link, a.from);
        add(a.of, a.link, a.to);
      }
    }
  }
  return LINKS_TO.get(uid) ?? [];
}
