/**
 * A query's variables, held to the types it declares, as GraphQL does before
 * Strapi ever sees them. It is more than parity: an `$id: ID!` that arrives as a
 * list would turn "this row" into "any of these".
 *
 * An error names the variable and its type, never the value: it goes to the log.
 */
import { print, type OperationDefinitionNode, type TypeNode } from 'graphql';
import { Unsupported, valueOf, type Args } from './values';

const WRONG = Symbol('wrong');
const text = (v: unknown) => (typeof v === 'string' ? v : WRONG);
const whole = (v: unknown) => (Number.isSafeInteger(v) ? v : WRONG);
const object = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? v : WRONG);
const INSTANT = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:\d\d)$/;

const TYPES: Record<string, (v: unknown) => unknown> = {
  ID: (v) => (Number.isSafeInteger(v) ? String(v) : text(v)),
  String: text,
  Int: (v) => (Math.abs(Number(whole(v) === WRONG ? NaN : v)) < 2 ** 31 ? v : WRONG),
  Long: whole,
  Float: (v) => (Number.isFinite(v) ? v : WRONG),
  Boolean: (v) => (typeof v === 'boolean' ? v : WRONG),
  DateTime: (v) => (typeof v === 'string' && INSTANT.test(v) && !Number.isNaN(Date.parse(v)) ? v : WRONG),
  Date: text,
  Time: text,
  JSON: (v) => v,
  I18NLocaleCode: text,
  PublicationState: (v) => (v === 'LIVE' || v === 'PREVIEW' ? v : WRONG),
  PaginationArg: object
};

function fit(type: TypeNode, v: unknown): unknown {
  if (type.kind === 'NonNullType') return v === null ? WRONG : fit(type.type, v);
  if (v === null) return null;
  if (type.kind === 'ListType') {
    // One value where a list is asked for is a list of one.
    const all = (Array.isArray(v) ? v : [v]).map((x) => fit(type.type, x ?? null));
    return all.includes(WRONG) ? WRONG : all;
  }
  const name = type.name.value;
  // The fields and operators inside are checked where they are used (filters.ts).
  // So are the fields of an input and the values of an enum (write.ts).
  const check = Object.hasOwn(TYPES, name) ? TYPES[name] : name.endsWith('Input') ? object : name.startsWith('ENUM_') ? text : undefined;
  if (!check) throw new Unsupported(`Variable type ${name}`);
  return check(v);
}

/** Every declared variable is a key here; one that was not sent holds `undefined`. */
export function variablesOf(op: OperationDefinitionNode, sent: Args): Args {
  const out: Args = {};
  for (const { variable, type, defaultValue } of op.variableDefinitions ?? []) {
    const name = variable.name.value;
    const given = Object.hasOwn(sent, name) ? sent[name] : undefined;
    if (given === undefined) {
      if (!defaultValue && type.kind === 'NonNullType') throw new Error(`Variable $${name} is required`);
      out[name] = defaultValue && valueOf(defaultValue, {});
      continue;
    }
    const v = fit(type, given);
    if (v === WRONG) throw new Error(`Variable $${name} is not a valid ${print(type)}`);
    out[name] = v;
  }
  return out;
}
