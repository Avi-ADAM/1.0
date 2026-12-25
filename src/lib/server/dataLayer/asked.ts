/**
 * What a request to Strapi's GraphQL asks, who is asking, and whether Strapi would let them.
 * Both doors (doorWork.ts, reads.ts) stand on these three.
 */
import { parse, type DocumentNode } from 'graphql';
import { adminToken } from '$lib/server/adminToken';
import { resolveSessionIdentity } from '$lib/server/identity.js';
import { quote, type Dialect, type Run } from '$lib/dataLayer/dialect';
import { modelOf, type RelationAttr } from '$lib/dataLayer/model';
import { scopesOf } from '$lib/dataLayer/permissions';
import type { Args } from '$lib/dataLayer/values';
import { qids } from '../../../routes/api/send/qids.js';
import type { GraphqlCall } from './call';

/** An operation as it came in, by name. */
export type Asked = { doc: DocumentNode; variables: Args; name: string; roots: string[]; headers: HeadersInit | undefined };
export type Caller = { kind: 'service' | 'member' | 'public'; id: string | null };

const names = new Map<string, string>();
for (const [name, text] of Object.entries(qids as Record<string, unknown>)) if (typeof text === 'string') names.set(text, name);

/** Null when it is not of this kind, and when it cannot be read: Strapi says what is wrong with it. */
export function askedOf({ init }: GraphqlCall, kind: 'query' | 'mutation'): Asked | null {
  try {
    const { query, variables } = JSON.parse(init.body) as { query: string; variables?: Args };
    const doc = parse(query, { noLocation: true });
    const op = doc.definitions.find((x) => x.kind === 'OperationDefinition');
    if (op?.operation !== kind) return null;
    const fields = op.selectionSet.selections.map((x) => (x.kind === 'Field' ? x : null));
    const name = names.get(query) ?? `inline:${op.name?.value ?? fields.map((f) => f?.name.value ?? '…').join('+')}`;
    return { doc, variables: variables ?? {}, name, roots: fields.map((f) => f?.alias?.value ?? f?.name.value ?? ''), headers: init.headers };
  } catch {
    return null;
  }
}

/**
 * Null for a token that is not one of the site's: Strapi may know it, or refuses it.
 * @param fetch how to ask Strapi about a member's token without coming back through the door
 */
export async function callerOf(headers: HeadersInit | undefined, fetch?: typeof globalThis.fetch): Promise<Caller | null> {
  const token = (new Headers(headers).get('authorization') ?? '').replace(/^bearer\s*/i, '').trim();
  if (!token) return { kind: 'public', id: null };
  if (token === adminToken()) return { kind: 'service', id: null };
  const who = await resolveSessionIdentity({ jwt: token, fetch });
  return who ? { kind: 'member', id: who.id } : null;
}

/** Where a member's role is written. */
const ROLE = modelOf('plugin::users-permissions.user').attrs.role as RelationAttr;
const ROLES = quote(modelOf(ROLE.of).table);
const ROLES_MS = 60_000;

const roles = new Map<string, { at: number; may: Set<string> }>();
/** What a role may do, by Strapi's own table. */
async function roleMay(run: Run, d: Dialect, type: string): Promise<Set<string>> {
  const known = roles.get(type);
  if (known && Date.now() - known.at < ROLES_MS) return known.may;
  const rows = await run(
    `select p.action from up_permissions p join up_permissions_role_links l on l.permission_id = p.id
       join ${ROLES} r on r.id = l.role_id where r.type = ${d.param(1)}`, [type]
  );
  const may = new Set(rows.map((r) => String(r.action)));
  roles.set(type, { at: Date.now(), may });
  return may;
}

/** The site's own code asks with the service token, and is not held to a role. */
export async function mayDo(run: Run, d: Dialect, caller: Caller, asked: Asked): Promise<boolean> {
  if (caller.kind === 'service') return true;
  let type = 'public';
  if (caller.kind === 'member') {
    const [row] = await run(
      `select r.type from ${ROLES} r join ${quote(ROLE.link)} l on l.${quote(ROLE.to)} = r.id where l.${quote(ROLE.from)} = ${d.param(1)}`, [Number(caller.id)]
    );
    if (!row) return false;
    type = String(row.type);
  }
  const may = await roleMay(run, d, type);
  return scopesOf(asked.doc, asked.variables).every((s) => may.has(s));
}
