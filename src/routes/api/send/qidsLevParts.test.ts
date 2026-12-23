import { describe, expect, it } from 'vitest';
import { parse, print, type FieldNode, type OperationDefinitionNode } from 'graphql';
import { qids } from './qids.js';
import { fieldsOf, levPartQids } from './qidsLevParts.js';
import { LEV_BASE_PART, LEV_PARTS } from '../../../lib/utils/levParts.js';

const MAIN = (qids as Record<string, string>)['83levMainUserQuery'];

/** The real parser's reading of a query: field → its normalised text, on the user and on a rikma. */
function read(text: string) {
  const op = parse(text).definitions[0] as OperationDefinitionNode;
  const inside = (node: { selectionSet?: any }, path: string[]): FieldNode[] =>
    path.reduce<any>(
      (n, name) => n?.selectionSet?.selections.find((s: FieldNode) => s.name.value === name),
      node
    )?.selectionSet?.selections ?? [];
  const at = ['usersPermissionsUser', 'data', 'attributes'];
  const texts = (nodes: FieldNode[]) =>
    new Map(nodes.map((n) => [n.name.value, print(n)] as const));
  const user = texts(inside(op, at));
  user.delete('projects_1s');
  return { user, project: texts(inside(op, [...at, 'projects_1s', 'data', 'attributes'])) };
}

describe('83 in parts', () => {
  const main = read(MAIN);
  const parts = Object.keys(LEV_PARTS).map((qid) => read((qids as Record<string, string>)[qid]));

  it.each(['user', 'project'] as const)(
    'every field of 83 on the %s is in exactly one part, word for word — give a new field a part in LEV_PARTS',
    (level) => {
      const seen = parts.flatMap((p) => [...p[level]]);
      expect(seen.map(([name]) => name).sort()).toEqual([...main[level].keys()].sort());
      for (const [name, text] of seen) expect(text, name).toBe(main[level].get(name));
    }
  );

  it('the base part names the rikmas and their members', () => {
    const base = read((qids as Record<string, string>)[LEV_BASE_PART]);
    expect([...base.project.keys()]).toEqual(expect.arrayContaining(['projectName', 'user_1s']));
  });

  it('refuses a part that asks for a field 83 does not have', () => {
    expect(() => levPartQids('query Q($idL: ID!) { usersPermissionsUser(id: $idL) { data { attributes { username projects_1s { data { attributes { projectName } } } } } } }')).toThrow(/is not in/);
  });
});

describe('fieldsOf', () => {
  it('reads arguments, nested blocks, strings and comments', () => {
    const fields = fieldsOf(`
      a
      # not a { field
      b(sort: "x:}desc", filters: { c: { in: [1, 2] } }) { d { e } }
      f { g } h`);
    expect([...fields.keys()]).toEqual(['a', 'b', 'f', 'h']);
    expect(fields.get('b')).toBe('b(sort: "x:}desc", filters: { c: { in: [1, 2] } }) { d { e } }');
  });

  it('refuses what it cannot cut safely', () => {
    expect(() => fieldsOf('...Frag')).toThrow(/plain field/);
    expect(() => fieldsOf('a: b { c }')).toThrow(/alias/);
    expect(() => fieldsOf('a { b } a { c }')).toThrow(/twice/);
    expect(() => fieldsOf('a { b')).toThrow(/unbalanced/);
  });
});
