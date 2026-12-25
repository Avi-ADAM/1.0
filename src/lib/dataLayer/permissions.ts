/**
 * Everything a question needs leave for, in Strapi's own names (`api::project.project.update`).
 * A read: every table it answers from or filters by. A write: the write itself, sight of every
 * table it ties the row to, and of every one its answer reads.
 */
import type { DocumentNode, FragmentDefinitionNode, SelectionSetNode } from 'graphql';
import { modelOf, ROOTS, type Model } from './model';
import { mutationOf } from './mutate';
import { argsOf, fieldsOf, LIST_ARGS, Unsupported, type Args, type Scope } from './values';
import { variablesOf } from './variables';

/** Strapi guards the files' own questions under other names than the rest. */
const FILE_OPS: Record<string, string> = { create: 'upload', update: 'upload', delete: 'destroy' };
const leave = (uid: string, op: string) => (uid === 'plugin::upload.file' ? `plugin::upload.content-api.${FILE_OPS[op] ?? op}` : `${uid}.${op}`);

export function scopesOf(doc: DocumentNode, variables: Args = {}): string[] {
  const out = new Set<string>();
  const op = doc.definitions.find((x) => x.kind === 'OperationDefinition');
  if (!op) throw new Unsupported('No operation');
  const fragments = new Map(doc.definitions.filter((x): x is FragmentDefinitionNode => x.kind === 'FragmentDefinition').map((x) => [x.name.value, x]));
  const s: Scope = { vars: variablesOf(op, variables), fragments };

  const sent = (m: Model, data: unknown) => {
    if (!data || typeof data !== 'object') return;
    for (const [k, v] of Object.entries(data)) {
      const a = m.attrs[k];
      if (a?.t === 'relation') out.add(`${a.of}.find`);
      else if (a?.t === 'component') for (const x of Array.isArray(v) ? v : [v]) sent(modelOf(a.of), x);
    }
  };
  const asked = (m: Model, sets: SelectionSetNode[]) => {
    for (const f of fieldsOf(sets, s)) {
      const a = m.attrs[f.name];
      if (a?.t === 'relation' || a?.t === 'media') out.add(`${a.of}.find`);
      if (f.sub.length) asked(a && 'of' in a ? modelOf(a.of) : m, f.sub);
    }
  };
  const sifted = (m: Model, by: unknown) => {
    if (!by || typeof by !== 'object') return;
    if (Array.isArray(by)) return by.forEach((x) => sifted(m, x));
    for (const [k, v] of Object.entries(by)) {
      const a = m.attrs[k];
      if (a?.t === 'relation' || a?.t === 'media') out.add(`${a.of}.find`);
      if (!a) sifted(m, v); // and, or, not
      else if ('of' in a) sifted(modelOf(a.of), v);
    }
  };
  for (const f of fieldsOf([op.selectionSet], s)) {
    if (op.operation === 'query') {
      if (f.name === 'me') {
        out.add('plugin::users-permissions.user.me');
        continue;
      }
      const root = ROOTS.get(f.name);
      if (!root) throw new Unsupported(`Query.${f.name}`);
      out.add(leave(root.model.uid, root.many || root.model.single ? 'find' : 'findOne'));
      if (root.many) sifted(root.model, argsOf(f.node.arguments, s.vars, LIST_ARGS).filters);
      asked(root.model, f.sub);
      continue;
    }
    const what = mutationOf(f.name);
    if (!what) throw new Unsupported(`Mutation.${f.name}`);
    out.add(leave(what.model.uid, what.op));
    sent(what.model, argsOf(f.node.arguments, s.vars, ['id', 'data', 'locale']).data);
    asked(what.model, f.sub);
  }
  return [...out];
}
