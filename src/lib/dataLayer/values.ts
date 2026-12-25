/** Reading arguments and selections out of a parsed GraphQL document. */
import type {
  ArgumentNode, DirectiveNode, FieldNode, FragmentDefinitionNode, SelectionSetNode, ValueNode
} from 'graphql';

/** A query this engine does not answer (yet): the caller goes on asking Strapi. */
export class Unsupported extends Error {}

export type Args = Record<string, unknown>;
/** What a list may be asked with. */
export const LIST_ARGS = ['filters', 'pagination', 'sort', 'publicationState', 'locale'];
export type Scope = { vars: Args; fragments: Map<string, FragmentDefinitionNode> };

/** `undefined` = the variable was not sent, so the field does not exist. */
export function valueOf(node: ValueNode, vars: Args): unknown {
  switch (node.kind) {
    case 'Variable':
      // A filter on a name nobody declared would quietly not be there at all.
      if (!Object.hasOwn(vars, node.name.value)) throw new Error(`Variable $${node.name.value} is not declared`);
      return vars[node.name.value];
    case 'NullValue':
      return null;
    case 'IntValue':
    case 'FloatValue':
      return Number(node.value);
    case 'ListValue':
      return node.values.map((v) => valueOf(v, vars) ?? null);
    case 'ObjectValue': {
      const out: Args = {};
      for (const f of node.fields) {
        const v = valueOf(f.value, vars);
        if (v !== undefined) out[f.name.value] = v;
      }
      return out;
    }
    default:
      return node.value;
  }
}

export function argsOf(nodes: readonly ArgumentNode[] | undefined, vars: Args, allowed: string[]): Args {
  const out: Args = {};
  for (const a of nodes ?? []) {
    if (!allowed.includes(a.name.value)) throw new Error(`Unknown argument ${a.name.value}`);
    const v = valueOf(a.value, vars);
    if (v !== undefined) out[a.name.value] = v;
  }
  return out;
}

function wanted(directives: readonly DirectiveNode[] | undefined, vars: Args): boolean {
  for (const d of directives ?? []) {
    const on = argsOf(d.arguments, vars, ['if']).if === true;
    if (d.name.value === 'include' && !on) return false;
    if (d.name.value === 'skip' && on) return false;
  }
  return true;
}

export type Field = { key: string; name: string; node: FieldNode; sub: SelectionSetNode[] };

/** The fields a selection asks for: fragments opened, `@include` applied, repeats merged. */
export function fieldsOf(sets: SelectionSetNode[], scope: Scope, into = new Map<string, Field>()): Field[] {
  for (const set of sets) {
    for (const s of set.selections) {
      if (!wanted(s.directives, scope.vars)) continue;
      if (s.kind === 'Field') {
        const key = s.alias?.value ?? s.name.value;
        const seen = into.get(key);
        if (seen) {
          if (s.selectionSet) seen.sub.push(s.selectionSet);
        } else {
          into.set(key, { key, name: s.name.value, node: s, sub: s.selectionSet ? [s.selectionSet] : [] });
        }
      } else if (s.kind === 'InlineFragment') {
        fieldsOf([s.selectionSet], scope, into);
      } else {
        const f = scope.fragments.get(s.name.value);
        if (!f) throw new Error(`Unknown fragment ${s.name.value}`);
        fieldsOf([f.selectionSet], scope, into);
      }
    }
  }
  return [...into.values()];
}

/** `"createdAt:desc"`, `["a:asc", "b"]` or `"a:asc,b:desc"`. */
export function decodeSortable(sort: unknown): { field: string; desc: boolean }[] {
  const items = (Array.isArray(sort) ? sort : sort == null ? [] : [sort]) as unknown[];
  return items
    .flatMap((s) => String(s).split(','))
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const [field, way = ''] = s.split(':');
      return { field, desc: /^desc$/i.test(way) };
    });
}
