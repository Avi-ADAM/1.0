/**
 * A Strapi 4 GraphQL mutation, answered by our own engines: the write by
 * `write.ts`, the answer it asks for by `read.ts`, over one `run`.
 *
 * All the fields of one mutation are kept or none. Strapi keeps those that came
 * before the one that failed.
 */
import { parse, type DocumentNode, type FragmentDefinitionNode } from 'graphql';
import { MODELS, type Model } from './model';
import type { Engine } from './read';
import { argsOf, fieldsOf, Unsupported, type Args, type Scope } from './values';
import { variablesOf } from './variables';
import { Invalid, type Data, type Writer } from './write';

const BY_TYPE = new Map<string, Model>([...MODELS.values()].filter((m) => !m.component).map((m) => [m.type, m]));

/** `createProject` → what it does and to which table; null when it is not one of ours. */
export function mutationOf(field: string): { op: 'create' | 'update' | 'delete'; model: Model } | null {
  const [, op, type] = /^(create|update|delete)(.+)$/.exec(field) ?? [];
  const model = BY_TYPE.get(type);
  return op && model ? { op: op as 'create', model } : null;
}

const idOf = (v: unknown, field: string): number => {
  const id = Number(v);
  if (v === null || v === '' || !Number.isSafeInteger(id)) throw new Invalid(`${field} needs the id of a row`, 'id');
  return id;
};

export async function mutate(writer: Writer, engine: Engine, query: string | DocumentNode, variables: Args = {}): Promise<Data> {
  const doc = typeof query === 'string' ? parse(query, { noLocation: true }) : query;
  const ops = doc.definitions.filter((x) => x.kind === 'OperationDefinition');
  const op = ops[0];
  if (ops.length !== 1 || op.operation !== 'mutation') throw new Unsupported('Only a single mutation');
  const fragments = new Map(
    doc.definitions.filter((x): x is FragmentDefinitionNode => x.kind === 'FragmentDefinition').map((x) => [x.name.value, x])
  );
  const s: Scope = { vars: variablesOf(op, variables), fragments };
  const fields = fieldsOf([op.selectionSet], s);

  // Every field is one we can do, before the first of them is done.
  const steps = fields.map((f) => {
    const what = mutationOf(f.name);
    if (!what || (what.model.single && what.op === 'create')) throw new Unsupported(`Mutation.${f.name}`);
    const args = argsOf(f.node.arguments, s.vars, ['id', 'data', 'locale']);
    const data = { ...((args.data ?? {}) as Data) };
    if (args.locale && what.op === 'create') data.locale = args.locale;
    return { f, ...what, args, data };
  });

  const out: Data = {};
  for (const { f, op: act, model: m, args, data } of steps) {
    let id: number;
    if (act === 'create') id = await writer.create(m.uid, data);
    else if (m.single) {
      const [row] = await writer.run(`select id from "${m.table}" order by id limit 1`, []);
      if (row) await writer.update(m.uid, (id = Number(row.id)), data);
      else if (act === 'delete') id = 0;
      else id = await writer.create(m.uid, data);
    } else {
      id = idOf(args.id, f.name);
      if (act === 'update') await writer.update(m.uid, id, data);
    }
    // A deleted row answers with what it was; what it was tied to is already gone.
    const row = await engine.row(m, id, f, s);
    if (act === 'delete' && row) await writer.remove(m.uid, id);
    out[f.key] = await engine.answer(m, row, f, s);
  }
  return out;
}
