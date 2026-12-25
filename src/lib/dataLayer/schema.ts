/**
 * The model's tables as SQLite makes them: for a member's own copy on their
 * device, and for the tests, which run both engines on a real database.
 * The server's Postgres tables are still made by Strapi.
 */
import { quote as q } from './dialect';
import { isScalar, modelOf, type ScalarType } from './model';
import raw from './rules.generated.json';

const TYPE: Partial<Record<ScalarType, string>> = {
  integer: 'integer', biginteger: 'integer', boolean: 'integer', decimal: 'real', float: 'real'
};
type Rules = Record<string, Record<string, { inv?: string; p?: { t: ScalarType; c: string } }>>;

/** The statements that make these tables, with their parts, their links and their files. */
export function schemaOf(uids: Iterable<string>): string[] {
  const out = new Map<string, string>();
  const table = (name: string, cols: string[], more = '') => {
    if (!out.has(name)) out.set(name, `create table if not exists ${q(name)} (id integer primary key, ${[...cols, ...(more ? [more] : [])].join(', ')})`);
  };
  const index = (name: string, on: string, col: string) => out.set(`${name}.${col}`, `create index if not exists ${q(`${name}_${col}`)} on ${q(on)} (${q(col)})`);
  const queue = [...uids];
  const seen = new Set<string>();
  for (let uid = queue.shift(); uid; uid = queue.shift()) {
    if (seen.has(uid)) continue;
    seen.add(uid);
    const m = modelOf(uid);
    const rules = (raw as unknown as Rules)[uid] ?? {};
    const cols = new Map<string, string>();
    for (const [k, r] of Object.entries(rules)) if (r.p) cols.set(r.p.c, `${q(r.p.c)} ${TYPE[r.p.t] ?? 'text'}`);
    for (const [k, a] of Object.entries(m.attrs)) {
      if (isScalar(a)) cols.set(a.c, `${q(a.c)} ${TYPE[a.t] ?? 'text'}`);
      else if (a.t === 'component') {
        const parts = `${m.table}_components`;
        table(parts, ['entity_id integer', 'component_id integer', 'component_type text', 'field text', '"order" real']);
        index(parts, parts, 'entity_id');
        queue.push(a.of);
      } else if (a.t === 'media') {
        table('files_related_morphs', ['file_id integer', 'related_id integer', 'related_type text', 'field text', '"order" real']);
        index('files_related_morphs', 'files_related_morphs', 'related_id');
        queue.push(a.of);
      } else {
        // Both sides name the same table; each knows only its own order column.
        const own = [a.from, a.to].sort();
        const ords = [a.ord, rules[k]?.inv].filter((x): x is string => !!x).sort();
        table(a.link, [...own, ...ords].map((c) => `${q(c)} integer`), `unique (${q(a.from)}, ${q(a.to)})`);
        index(a.link, a.link, a.to);
      }
    }
    table(m.table, [...cols.values()]);
  }
  return [...out.values()];
}
