/**
 * Who may touch a row of the booking ledger
 * (docs/inprogress/PLAN_RESOURCE_CALENDAR.md §14).
 *
 * The one rule behind all of it: every id that decides an answer is read from
 * the database. A client names a booking, a resource or a rikma; whose they are,
 * and what they are tied to, is never taken from the client. And whatever cannot
 * be read is a refusal: an owner that came back empty is not "anyone's".
 *
 * | action  | who                                                                    |
 * |---------|------------------------------------------------------------------------|
 * | create  | the owner for themselves; the asking side, for a resource already       |
 * |         | offered to it                                                          |
 * | confirm | the owner alone: the yes is about their resource                        |
 * | cancel  | the owner; the asking side, for its own request                        |
 * | release | the owner; the side that holds it, for its own rows                     |
 * | block   | the owner alone                                                        |
 * | end     | a recurring resource: its holder alone. Anyone else in the rikma       |
 * |         | proposes it (`proposeObjectArchive`)                                   |
 *
 * These are declared as `custom` authRules, so `/api/permissions` answers
 * `conditional` for them. What a row's *state* allows (a hold can be withdrawn,
 * an agreed loan goes through the archive flow) is the action's own business.
 */

import { gqlStr, type Exec } from '$lib/server/archive/gql.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { isSheirutCustomer } from '$lib/server/sheirut/isCustomer.js';
import type { ActionContext, AuthorizationResult } from '$lib/server/actions/types.js';
import type { BookingStatus } from '$lib/resources/types.js';

type Id = string | number | null | undefined;

async function read(exec: Exec, query: string, label: string): Promise<any> {
  const res = await exec(query);
  if (res?.errors?.length) {
    throw new Error(`[resource-booking:${label}] ${JSON.stringify(res.errors)}`);
  }
  return res?.data ?? null;
}

const idOf = (relation: any): string | null =>
  relation?.data?.id == null ? null : String(relation.data.id);

const same = (a: Id, b: Id): boolean => a != null && b != null && String(a) === String(b);

/** One ledger row, reduced to what decides who may touch it. */
export interface BookingFacts {
  id: string;
  status: BookingStatus;
  source: string | null;
  start: string | null;
  end: string | null;
  holdExpiresAt: string | null;
  spId: string | null;
  /** The resource's holder. Never the row's own `owner`, which older rows filled with whoever asked. */
  spOwnerId: string | null;
  projectId: string | null;
  sheirutId: string | null;
  consumerUserId: string | null;
}

export const PARTY_FIELDS = `
  sp { data { id attributes { users_permissions_user { data { id } } } } }
  project { data { id } }
  sheirut { data { id } }
  consumer_user { data { id } }`;

export function toFacts(node: any): BookingFacts {
  const a = node?.attributes ?? {};
  return {
    id: String(node?.id),
    status: (a.status ?? 'confirmed') as BookingStatus,
    source: a.source ?? null,
    start: a.start ?? null,
    end: a.end ?? null,
    holdExpiresAt: a.holdExpiresAt ?? null,
    spId: idOf(a.sp),
    spOwnerId: idOf(a.sp?.data?.attributes?.users_permissions_user),
    projectId: idOf(a.project),
    sheirutId: idOf(a.sheirut),
    consumerUserId: idOf(a.consumer_user)
  };
}

export async function readBooking(exec: Exec, id: Id): Promise<BookingFacts | null> {
  if (id == null || id === '') return null;
  const data = await read(
    exec,
    `query { resourceBooking(id: ${gqlStr(id)}) { data { id attributes {
      status source start end holdExpiresAt ${PARTY_FIELDS}
    } } } }`,
    'readBooking'
  );
  const node = data?.resourceBooking?.data;
  return node?.id == null ? null : toFacts(node);
}

/** The holder of a resource, or null when it has none, or there is no such resource. */
export async function resourceOwner(exec: Exec, spId: Id): Promise<string | null> {
  if (spId == null || spId === '') return null;
  const data = await read(
    exec,
    `query { sp(id: ${gqlStr(spId)}) { data { id attributes { users_permissions_user { data { id } } } } } }`,
    'resourceOwner'
  );
  return idOf(data?.sp?.data?.attributes?.users_permissions_user);
}

/** The members are compared here, not filtered in the query: a filter the backend dropped would let everyone in. */
export async function rikmaMembers(
  exec: Exec,
  projectId: Id
): Promise<{ memberIds: string[]; restime: string | null } | null> {
  if (projectId == null || projectId === '') return null;
  const data = await read(
    exec,
    `query { project(id: ${gqlStr(projectId)}) { data { id attributes {
      restime user_1s(pagination: { limit: 500 }) { data { id } }
    } } } }`,
    'rikmaMembers'
  );
  const node = data?.project?.data;
  if (node?.id == null) return null;
  return {
    memberIds: (node.attributes?.user_1s?.data ?? []).map((u: any) => String(u.id)),
    restime: node.attributes?.restime ?? null
  };
}

export async function isRikmaMember(exec: Exec, uid: Id, projectId: Id): Promise<boolean> {
  if (uid == null) return false;
  const rikma = await rikmaMembers(exec, projectId);
  return !!rikma?.memberIds.includes(String(uid));
}

export async function isDealCustomer(exec: Exec, uid: Id, sheirutId: Id): Promise<boolean> {
  if (uid == null || sheirutId == null || sheirutId === '') return false;
  const data = await read(
    exec,
    `query {
      sheirutpends(filters: {
        sheirut: { id: { eq: ${gqlStr(sheirutId)} } }
        users_permissions_user: { id: { eq: ${gqlStr(uid)} } }
      }) { data { id } }
      sheirut(id: ${gqlStr(sheirutId)}) { data { id attributes {
        users_permissions_users(pagination: { limit: 500 }) { data { id } }
      } } }
    }`,
    'isDealCustomer'
  );
  return isSheirutCustomer({ data }, String(uid));
}

export interface Sides {
  /** Holds the resource itself. */
  owner: boolean;
  /** Is on the side the row was opened for: its rikma, its deal's customer, or the person named on it. */
  asking: boolean;
}

/** Which side of a row a person is on. Both can be true: the giver is often a member of the rikma. */
export async function sidesOf(exec: Exec, uid: Id, row: BookingFacts): Promise<Sides> {
  if (uid == null || uid === '') return { owner: false, asking: false };
  return {
    owner: same(row.spOwnerId, uid),
    asking:
      same(row.consumerUserId, uid) ||
      (row.projectId != null && (await isRikmaMember(exec, uid, row.projectId))) ||
      (row.sheirutId != null && (await isDealCustomer(exec, uid, row.sheirutId)))
  };
}

/** The rows of one resource, each with who it is for. */
export async function readRowsOf(exec: Exec, spId: Id): Promise<BookingFacts[]> {
  if (spId == null || spId === '') return [];
  const data = await read(
    exec,
    `query { resourceBookings(
      filters: { sp: { id: { eq: ${gqlStr(spId)} } } }
      pagination: { limit: 500 } sort: "start:asc"
    ) { data { id attributes { status source start end holdExpiresAt ${PARTY_FIELDS} } } } }`,
    'readRowsOf'
  );
  return (data?.resourceBookings?.data ?? []).map(toFacts).filter((r: BookingFacts) => same(r.spId, spId));
}

const LIVE: readonly string[] = ['hold', 'confirmed', 'active'];
export const isLive = (row: Pick<BookingFacts, 'status'>): boolean => LIVE.includes(String(row.status));

/** A row nobody else is on: the holder's own blocked dates, or their own use. */
export const isOwnersAlone = (row: BookingFacts): boolean =>
  row.projectId == null && row.sheirutId == null && (row.consumerUserId == null || same(row.consumerUserId, row.spOwnerId));

/**
 * The rows a person can report as returned: every loan of their own resource,
 * or, for whoever received it, only what their own side holds. A row that has
 * not begun has nothing to return, and blocked dates are not a loan.
 */
export async function returnableRows(
  exec: Exec,
  args: { uid: Id; spId: Id; projectId?: Id; now?: Date }
): Promise<BookingFacts[]> {
  const now = (args.now ?? new Date()).getTime();
  const rows = (await readRowsOf(exec, args.spId)).filter(
    (r) =>
      (r.status === 'confirmed' || r.status === 'active') &&
      !isOwnersAlone(r) &&
      new Date(r.start ?? 0).getTime() <= now &&
      (args.projectId == null || args.projectId === '' || same(r.projectId, args.projectId))
  );

  // One answer per rikma or deal, however many rows it has here.
  const known = new Map<string, Promise<Sides>>();
  const out: BookingFacts[] = [];
  for (const row of rows) {
    const key = [row.projectId, row.sheirutId, row.consumerUserId].join('|');
    if (!known.has(key)) known.set(key, sidesOf(exec, args.uid, row));
    const sides = await known.get(key)!;
    if (sides.owner || sides.asking) out.push(row);
  }
  return out;
}

/**
 * Whether a resource has already been put in front of the side that asks to
 * hold it. A hold takes capacity from everyone else, so a rikma nobody offered
 * the resource to cannot open one: anyone can start a rikma.
 */
export async function isOfferedTo(exec: Exec, spId: Id, projectId: Id): Promise<boolean> {
  if (spId == null || projectId == null) return false;
  const [owner, rikma] = await Promise.all([resourceOwner(exec, spId), rikmaMembers(exec, projectId)]);
  if (owner == null || !rikma) return false;
  if (rikma.memberIds.includes(owner)) return true;

  const where = `filters: { sp: { id: { eq: ${gqlStr(spId)} } }, project: { id: { eq: ${gqlStr(projectId)} } },
    or: [{ archived: { null: true } }, { archived: { eq: false } }] }`;
  const data = await read(
    exec,
    `query {
      askms(${where}) { data { id attributes { sp { data { id } } project { data { id } } } } }
      maaps(${where}) { data { id attributes { sp { data { id } } project { data { id } } } } }
    }`,
    'isOfferedTo'
  );
  return [...(data?.askms?.data ?? []), ...(data?.maaps?.data ?? [])].some(
    (n: any) => same(idOf(n?.attributes?.sp), spId) && same(idOf(n?.attributes?.project), projectId)
  );
}

/** The rikma that provides a deal: its restime is the clock of a hold the customer opens. */
export async function dealProject(exec: Exec, sheirutId: Id): Promise<string | null> {
  if (sheirutId == null || sheirutId === '') return null;
  const data = await read(
    exec,
    `query { sheirut(id: ${gqlStr(sheirutId)}) { data { id attributes { project { data { id } } } } } }`,
    'dealProject'
  );
  return idOf(data?.sheirut?.data?.attributes?.project);
}

/** The rikma an open request belongs to. */
export async function requestProject(exec: Exec, openMashaabimId: Id): Promise<string | null> {
  if (openMashaabimId == null || openMashaabimId === '') return null;
  const data = await read(
    exec,
    `query { openMashaabim(id: ${gqlStr(openMashaabimId)}) { data { id attributes { project { data { id } } } } } }`,
    'requestProject'
  );
  return idOf(data?.openMashaabim?.data?.attributes?.project);
}

// ── the rules ───────────────────────────────────────────────────────────────

type Rule = (userId: string, params: Record<string, any>, context: ActionContext) => Promise<AuthorizationResult>;

const allow: AuthorizationResult = { authorized: true };
const deny = (reason: string): AuthorizationResult => ({ authorized: false, reason });

/**
 * The holder of the resource named by `param`. Strapi holds no line of its own here: any
 * member's token may write any Sp, so an action that writes or offers one by id needs this.
 * `optional` is for an action that makes a new resource when none is named.
 */
export const ownsResourceIn =
  (param: string, { optional = false } = {}): Rule =>
  async (userId, params, context) => {
    if (optional && !params[param]) return allow;
    const owner = await resourceOwner(execFromContext(context), params[param]);
    return same(owner, userId) ? allow : deny('Only the holder of this resource can do this');
  };

/** The holder of the resource named by `spId`. */
export const ownsResource: Rule = ownsResourceIn('spId');

/** The holder of the resource a booking sits on. */
export const ownsBookedResource: Rule = async (userId, params, context) => {
  const row = await readBooking(execFromContext(context), params.bookingId);
  return row && same(row.spOwnerId, userId) ? allow : deny('Only the holder of this resource can do this');
};

/** Either side of a booking. */
export const isPartyToBooking: Rule = async (userId, params, context) => {
  const exec = execFromContext(context);
  const row = await readBooking(exec, params.bookingId);
  const sides = row ? await sidesOf(exec, userId, row) : null;
  return sides?.owner || sides?.asking ? allow : deny('Only the two sides of this booking can do this');
};

/** The holder, or someone whose own rikma or deal has a row on the resource. */
export const canReportReturn: Rule = async (userId, params, context) => {
  const exec = execFromContext(context);
  if (same(await resourceOwner(exec, params.spId), userId)) return allow;
  const rows = await returnableRows(exec, { uid: userId, spId: params.spId, projectId: params.projectId });
  return rows.length ? allow : deny('Only the holder, or the side that has the resource, can report it returned');
};

/** The holder for their own use; a rikma's member or a deal's customer, for a resource offered to them. */
export const canHoldResource: Rule = async (userId, params, context) => {
  const exec = execFromContext(context);
  const { spId, projectId, sheirutId, openMashaabimId } = params;
  const refused = deny('Only the holder, or a side the resource was offered to, can hold it');

  if (projectId && sheirutId) return refused;
  if (openMashaabimId && !(projectId && same(await requestProject(exec, openMashaabimId), projectId))) return refused;

  if (projectId) {
    return (await isRikmaMember(exec, userId, projectId)) && (await isOfferedTo(exec, spId, projectId))
      ? allow
      : refused;
  }
  if (sheirutId) {
    return (await isDealCustomer(exec, userId, sheirutId)) &&
      (await isOfferedTo(exec, spId, await dealProject(exec, sheirutId)))
      ? allow
      : refused;
  }
  return same(await resourceOwner(exec, spId), userId) ? allow : refused;
};

/**
 * The holder of a recurring resource, in the rikma whose membership was just checked.
 * Ending it is a "no" on a commitment, so it is theirs alone; an engine with no
 * holder on it is nobody's to end at once.
 */
export const holdsEngine: Rule = async (userId, params, context) => {
  const data = await read(
    execFromContext(context),
    `query { mashabetahalich(id: ${gqlStr(params.mashabetahalichId)}) { data { id attributes {
      project { data { id } } users_permissions_user { data { id } }
    } } } }`,
    'holdsEngine'
  );
  const engine = data?.mashabetahalich?.data?.attributes;
  if (!same(idOf(engine?.project), params.projectId)) return deny('This resource does not belong to this rikma');
  return same(idOf(engine?.users_permissions_user), userId)
    ? allow
    : deny('Only the holder can end this resource at once; any other member proposes it (proposeObjectArchive)');
};
