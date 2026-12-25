import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { parse, print } from 'graphql';
import { qids } from '../../routes/api/send/qids.js';
import { CLASS_OF } from './classes';
import { compareAnswers } from './compare';
import { instantFromDb, instantToDb, postgres, type Row } from './dialect';
import { pageOf } from './filters';
import { MODELS } from './model';
import { createEngine, Unsupported } from './read';

/** An engine on canned rows that keeps what it was asked to run. */
function fake(answer: (sql: string) => Row[] = () => []) {
  const asked: { sql: string; params: unknown[] }[] = [];
  const engine = createEngine(async (sql, params) => {
    asked.push({ sql, params });
    return answer(sql);
  }, postgres);
  return { engine, asked };
}

describe('the model', () => {
  it('gives every table a data class, and names no table that is gone', () => {
    const tables = [...MODELS.values()].filter((m) => !m.component).map((m) => m.uid);
    expect(tables.filter((uid) => !CLASS_OF.has(uid))).toEqual([]);
    expect([...CLASS_OF.keys()].filter((uid) => !MODELS.has(uid))).toEqual([]);
  });

  it('knows no password, reset token or confirmation token', () => {
    const user = Object.keys(MODELS.get('plugin::users-permissions.user')!.attrs);
    expect(user).toContain('email');
    expect(user.filter((k) => /password|^reset|^confirmation/i.test(k))).toEqual([]);
  });

  it.runIf(existsSync(join(process.cwd(), '../1.0b/src/api')))('is up to date with the Strapi repo', () => {
    execFileSync(process.execPath, ['scripts/gen-data-model.mjs', '--check']);
  });
});

describe('reading', () => {
  it('answers every read qid', async () => {
    const left: string[] = [];
    const sample = (type: string) =>
      /Input/.test(type) ? {} : /Int/.test(type) ? 1 : /Boolean/.test(type) ? true : /DateTime/.test(type) ? '2026-01-01T00:00:00.000Z' : '1';
    for (const [name, text] of Object.entries(qids as Record<string, string>)) {
      if (/^\s*mutation\b/.test(text)) continue;
      const given = Object.fromEntries([...text.matchAll(/\$(\w+)\s*:\s*([^,)=$]*)/g)].map((m) => [m[1], m[1] === 'sort' ? 'id:asc' : sample(m[2])]));
      await fake((sql) => (sql.includes('count(*)') ? [{ n: '0' }] : [])).engine.read(text, given, 1).catch((e) => left.push(`${name}: ${e.message}`));
    }
    expect(left.sort()).toEqual([]);
  });

  it('names an order wherever it takes one row of a list, so both engines take the same one', () => {
    const left: string[] = [];
    for (const [name, text] of Object.entries(qids as Record<string, string>)) {
      const op = parse(text).definitions.find((x) => x.kind === 'OperationDefinition');
      if (op?.operation !== 'query') continue;
      for (const f of op.selectionSet.selections) {
        if (f.kind !== 'Field') continue;
        const args = new Map((f.arguments ?? []).map((a) => [a.name.value, print(a.value)]));
        const rows = f.selectionSet?.selections.some((x) => x.kind === 'Field' && x.name.value === 'data');
        if (rows && !args.has('sort') && /\b(limit|pageSize): 1\b/.test(args.get('pagination') ?? '')) left.push(`${name}: ${f.name.value}`);
      }
    }
    expect(left).toEqual([]);
  });

  it('tells a caller who they are, and does not answer for nobody', async () => {
    const { engine, asked } = fake(() => [{ id: '7', username: 'dana' }]);
    expect(await engine.read('{ me { id username } }', {}, 7)).toEqual({ me: { id: '7', username: 'dana' } });
    expect(asked[0].params).toEqual([7]);
    await expect(engine.read('{ me { id } }')).rejects.toThrow(Unsupported);
    expect(asked).toHaveLength(1);
    await expect(engine.read('{ me { password } }', {}, 7)).rejects.toThrow(Unsupported);
  });

  it('refuses a variable that is not what it was declared to be, without repeating it', async () => {
    const { engine, asked } = fake();
    const ask = (type: string, v: unknown) =>
      engine.read(`query($v: ${type}) { projects(filters: { id: { in: [$v] } }) { data { id } } }`, { v });
    await expect(ask('ID!', ['1', '2'])).rejects.toThrow('Variable $v is not a valid ID!');
    await expect(ask('ID!', { ne: 'secret' })).rejects.toThrow(/^Variable \$v is not a valid ID!$/);
    await expect(ask('ID!', null)).rejects.toThrow('not a valid');
    await expect(ask('ID!', undefined)).rejects.toThrow('required');
    await expect(ask('Int', '5')).rejects.toThrow('not a valid');
    await expect(ask('DateTime', '2026')).rejects.toThrow('not a valid');
    await expect(ask('Mystery', 1)).rejects.toThrow(Unsupported);
    await expect(engine.read('{ projects(filters: { id: { eq: $gone } }) { data { id } } }')).rejects.toThrow('not declared');
    // Inside a filter object, where the declared type says nothing about the values.
    const filter = (f: unknown) => engine.read('query($f: ProjectFiltersInput) { projects(filters: $f) { data { id } } }', { f });
    await expect(filter({ id: { eq: [1, 2] } })).rejects.toThrow('Wrong value');
    await expect(filter({ projectName: 5 })).rejects.toThrow('Wrong filter');
    await expect(filter({ sales: 5 })).rejects.toThrow('Wrong filter');
    expect(asked).toEqual([]);
    await ask('ID!', 5);
    expect(asked[0].params).toContain('5');
  });

  it('asks once for a relation, however many parents it has', async () => {
    const { engine, asked } = fake((sql) =>
      sql.includes('from "projects"') ? [{ id: '1', project_name: 'a' }, { id: '2', project_name: 'b' }]
        : [{ pid__: '2', id: '9', name: 'x' }]);
    const out = await engine.read('{ projects { data { id attributes { projectName skills: vallues { data { id } } } } } }');
    expect(asked).toHaveLength(2);
    expect(out).toEqual({ projects: { data: [
      { id: '1', attributes: { projectName: 'a', skills: { data: [] } } },
      { id: '2', attributes: { projectName: 'b', skills: { data: [{ id: '9' }] } } }
    ] } });
  });

  it('binds what the caller sent and refuses a name it does not know', async () => {
    const { engine, asked } = fake();
    const evil = `x'; drop table projects; --`;
    await engine.read('query($n: String) { projects(filters: { projectName: { eq: $n } }) { data { id } } }', { n: evil });
    expect(asked[0].params).toContain(evil);
    expect(asked[0].sql).not.toContain('drop');
    const ask = (filters: unknown, sort?: string) =>
      engine.read('query($f: ProjectFiltersInput, $s: [String]) { projects(filters: $f, sort: $s) { data { id } } }', { f: filters, s: sort });
    await expect(ask({ 'id" or 1=1 --': { eq: 1 } })).rejects.toThrow('Unknown filter');
    await expect(ask({ id: { constructor: 1 } })).rejects.toThrow('Unknown operator');
    await expect(ask({}, 'id;drop:asc')).rejects.toThrow('Cannot sort');
    await expect(engine.read('{ usersPermissionsUsers { data { attributes { password } } } }')).rejects.toThrow('Cannot query field password');
    await expect(ask({ sales: { password: { eq: 1 } } })).rejects.toThrow('Unknown filter');
    expect(() => pageOf({ limit: '1; drop' })).toThrow('whole number');
  });

  it('leaves drafts and @include(if: false) out', async () => {
    const { engine, asked } = fake();
    await engine.read('query($w: Boolean!) { acts @include(if: $w) { data { id } } openMissions { data { id } } }', { w: false });
    expect(asked).toHaveLength(1);
    expect(asked[0].sql).toContain('published_at is not null');
  });
});

describe('time', () => {
  it('reads and writes the database clock as UTC, whatever this process runs in', () => {
    expect(instantFromDb('2026-07-01 10:00:00.123')).toBe('2026-07-01T10:00:00.123Z');
    expect(instantToDb('2026-07-01T13:00:00+03:00')).toBe('2026-07-01 10:00:00.000');
  });
});

describe('comparing', () => {
  const at = (hour: number, name = 'דנה') => ({ a: { data: [{ id: '1', when: `2026-07-01T${hour}:00:00.000Z`, name }] } });
  it('tells a wrong clock from another order and from a hidden field', () => {
    expect(compareAnswers(at(10), at(10))).toEqual({ is: 'same' });
    expect(compareAnswers(at(10), at(13))).toEqual({ is: 'different', at: 'a.data[].when', how: 'time 3.00h' });
    expect(compareAnswers({ a: [{ id: 1 }, { id: 2 }] }, { a: [{ id: 2 }, { id: 1 }] }).is).toBe('order');
    expect(compareAnswers({ a: { sales: null } }, { a: { sales: { data: [] } } }, true)).toEqual({ is: 'withheld', at: 'a.sales' });
    expect(compareAnswers({ a: { sales: null, x: null, b: 1 } }, { a: { sales: [], x: 2, b: 1 } }, true)).toEqual({ is: 'withheld', at: 'a.sales a.x' });
    expect(compareAnswers({ a: { sales: null } }, { a: { sales: { data: [] } } }).is).toBe('different');
  });
  it('never repeats a value: what it says goes to the log', () => {
    expect(JSON.stringify(compareAnswers(at(10, 'דנה'), at(10, 'רות')))).not.toMatch(/דנה|רות/);
  });
});
