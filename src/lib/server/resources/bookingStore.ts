/**
 * The booking ledger's transport layer (docs/inprogress/PLAN_RESOURCE_CALENDAR.md §4).
 *
 * Every write to `resource-booking` goes through here, for one reason: this
 * collection is being introduced *underneath* flows that already work. A vote
 * on a resource must not start failing because the collection does not exist
 * yet, because a role permission is missing, or because a field was renamed in
 * Strapi. So every call site uses `bestEffort`, and the rollout is staged by
 * `RESOURCE_BOOKINGS`:
 *
 *   off      (default) — nothing is written or read. Today's behaviour, exactly.
 *   shadow             — rows are written and availability is computed, but
 *                        `Sp.panui` is still the gate. This is where the two
 *                        answers get compared before anyone trusts the new one.
 *   enforce            — availability is the gate.
 *
 * The staging matters more than it looks: `panui` is wrong today (it never goes
 * back to true), so flipping straight to `enforce` would swap one wrong answer
 * for another unverified one.
 *
 * GraphQL is written as raw documents rather than added to `qids.js`, the same
 * way `src/lib/server/archive/` does it — `npm run validate:qids` checks every
 * mutation against the live schema, and a collection that does not exist there
 * yet would fail the whole check.
 */

import { env } from '$env/dynamic/private';
import {
  dateField,
  enumField,
  fields,
  numField,
  strField,
  type Exec
} from '$lib/server/archive/gql.js';
import {
  checkAvailability,
  conflictingHolds,
  hasFutureAvailability
} from '$lib/resources/availability.js';
import type { BookingLike, BookingStatus, Range, ResourceLike } from '$lib/resources/types.js';

export type BookingMode = 'off' | 'shadow' | 'enforce';

const STATUSES = ['hold', 'confirmed', 'active', 'done', 'cancelled'] as const;
const SOURCES = ['rikma', 'concierge', 'personal', 'blackout', 'external'] as const;
const REASONS = ['conflict', 'withdrawn', 'expired', 'declined', 'replaced'] as const;

/** Read the rollout stage. Anything unrecognised is `off` — the safe direction. */
export function bookingMode(): BookingMode {
  const raw = String(env.RESOURCE_BOOKINGS ?? '').toLowerCase();
  if (raw === 'shadow' || raw === 'enforce') return raw;
  return 'off';
}

/** Is the ledger being written to at all? */
export function bookingsEnabled(): boolean {
  return bookingMode() !== 'off';
}

/** Does availability actually gate a grant, or is it still only observed? */
export function bookingsEnforced(): boolean {
  return bookingMode() === 'enforce';
}

/**
 * Run a ledger operation without ever letting it break the caller.
 *
 * The flows this hangs off — voting a resource in, accepting an askm, closing
 * an engine — are consent decisions people made. Losing a calendar row is a
 * bug to fix; losing the decision is not acceptable.
 */
export async function bestEffort<T>(label: string, fn: () => Promise<T>): Promise<T | null> {
  if (!bookingsEnabled()) return null;
  try {
    return await fn();
  } catch (e) {
    console.warn(`[resource-booking:${label}] non-fatal:`, e instanceof Error ? e.message : e);
    return null;
  }
}

async function run(exec: Exec, query: string, label: string): Promise<any> {
  const res = await exec(query);
  if (res?.errors?.length) {
    throw new Error(`[resource-booking:${label}] ${JSON.stringify(res.errors)}`);
  }
  return res?.data ?? null;
}

const SP_FIELDS = `sp { data { id attributes {
  name kindOf availability capacity unit sdate fdate leadTimeHours granularity panui
} } }`;

const BOOKING_FIELDS = `id attributes {
  start end quantity status holdExpiresAt source cancelReason note
  ${SP_FIELDS}
  project { data { id attributes { projectName profilePic { data { attributes { url } } } } } }
  sheirut { data { id attributes { name } } }
  mashabetahalich { data { id } }
  rikmash { data { id } }
  maap { data { id } }
  open_mashaabim { data { id } }
  consumer_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
}`;

export interface BookingInput {
  spId: string | number;
  ownerId?: string | number | null;
  mashaabimId?: string | number | null;
  start: Date | string;
  end?: Date | string | null;
  quantity?: number | null;
  status?: BookingStatus;
  holdExpiresAt?: Date | string | null;
  source?: (typeof SOURCES)[number];
  projectId?: string | number | null;
  sheirutId?: string | number | null;
  consumerUserId?: string | number | null;
  mashabetahalichId?: string | number | null;
  rikmashId?: string | number | null;
  maapId?: string | number | null;
  openMashaabimId?: string | number | null;
  note?: string | null;
}

/** All bookings on one resource, plus the resource's own occupancy settings. */
export async function loadSpLedger(
  exec: Exec,
  spId: string | number
): Promise<{
  resource: ResourceLike | null;
  bookings: BookingLike[];
  nodes: any[];
  /** The Sp's holder. The only trustworthy answer to "is this yours?". */
  ownerId: string | null;
}> {
  const data = await run(
    exec,
    `query {
      resourceBookings(
        filters: { sp: { id: { eq: ${JSON.stringify(String(spId))} } } }
        pagination: { limit: 500 }
        sort: "start:asc"
      ) { data { ${BOOKING_FIELDS} } }
      sp(id: ${JSON.stringify(String(spId))}) {
        data { id attributes {
          name kindOf availability capacity unit sdate fdate leadTimeHours granularity panui
          users_permissions_user { data { id } }
        } }
      }
    }`,
    'loadSpLedger'
  );

  const nodes: any[] = data?.resourceBookings?.data ?? [];
  const spAttrs = data?.sp?.data?.attributes ?? null;

  return {
    resource: spAttrs
      ? {
          id: String(spId),
          kindOf: spAttrs.kindOf ?? null,
          availability: spAttrs.availability ?? null,
          capacity: spAttrs.capacity ?? null,
          // `Sp` calls the per-unit quantity `unit`; the engine and the open
          // request call the same number `hm`, which is the name `ResourceLike`
          // uses. Asking Strapi for `hm` on an `Sp` is a validation error, and
          // it takes the whole document down with it — every read here would
          // have failed silently inside `bestEffort`.
          hm: spAttrs.unit ?? null,
          sdate: spAttrs.sdate ?? null,
          fdate: spAttrs.fdate ?? null,
          leadTimeHours: spAttrs.leadTimeHours ?? null,
          granularity: spAttrs.granularity ?? null
        }
      : null,
    bookings: nodes.map(toBookingLike),
    nodes,
    ownerId: spAttrs?.users_permissions_user?.data?.id
      ? String(spAttrs.users_permissions_user.data.id)
      : null
  };
}

function toBookingLike(node: any): BookingLike {
  const a = node?.attributes ?? {};
  return {
    id: String(node?.id),
    start: a.start,
    end: a.end ?? null,
    quantity: a.quantity ?? 1,
    status: a.status ?? 'confirmed',
    holdExpiresAt: a.holdExpiresAt ?? null,
    source: a.source ?? 'rikma'
  };
}

/** Create one booking row. Returns its id, or null when the ledger is off. */
export async function createBooking(exec: Exec, input: BookingInput): Promise<string | null> {
  const body = fields(
    `sp: ${JSON.stringify(String(input.spId))}`,
    input.ownerId == null ? null : `owner: ${JSON.stringify(String(input.ownerId))}`,
    input.mashaabimId == null ? null : `mashaabim: ${JSON.stringify(String(input.mashaabimId))}`,
    dateField('start', input.start),
    dateField('end', input.end),
    numField('quantity', input.quantity ?? 1),
    enumField('status', input.status ?? 'hold', STATUSES),
    dateField('holdExpiresAt', input.holdExpiresAt),
    enumField('source', input.source ?? 'rikma', SOURCES),
    input.projectId == null ? null : `project: ${JSON.stringify(String(input.projectId))}`,
    input.sheirutId == null ? null : `sheirut: ${JSON.stringify(String(input.sheirutId))}`,
    input.consumerUserId == null
      ? null
      : `consumer_user: ${JSON.stringify(String(input.consumerUserId))}`,
    input.mashabetahalichId == null
      ? null
      : `mashabetahalich: ${JSON.stringify(String(input.mashabetahalichId))}`,
    input.rikmashId == null ? null : `rikmash: ${JSON.stringify(String(input.rikmashId))}`,
    input.maapId == null ? null : `maap: ${JSON.stringify(String(input.maapId))}`,
    input.openMashaabimId == null
      ? null
      : `open_mashaabim: ${JSON.stringify(String(input.openMashaabimId))}`,
    strField('note', input.note)
    // No `publishedAt`: `resource-booking` has draftAndPublish off. A ledger
    // has no draft state — `status: 'hold'` is the draft — and an unpublished
    // row would silently free a resource that is actually out.
  );

  const data = await run(
    exec,
    `mutation { createResourceBooking(data: { ${body} }) { data { id } } }`,
    'createBooking'
  );
  const id = data?.createResourceBooking?.data?.id;
  return id == null ? null : String(id);
}

/** Move one booking to a new status. `end` is for a loan that is over before (or without) its agreed end. */
export async function setBookingStatus(
  exec: Exec,
  id: string | number,
  status: BookingStatus,
  cancelReason?: (typeof REASONS)[number],
  end?: Date
): Promise<void> {
  const body = fields(
    enumField('status', status, STATUSES),
    cancelReason ? enumField('cancelReason', cancelReason, REASONS) : null,
    dateField('end', end)
  );
  await run(
    exec,
    `mutation { updateResourceBooking(id: ${JSON.stringify(String(id))}, data: { ${body} }) { data { id } } }`,
    'setBookingStatus'
  );
}

/**
 * The live row a grant already has, if it has one.
 *
 * One grant passes here twice: when the candidacy is accepted, and again when
 * the delivery's own Maap is approved. Two rows would take two units of a pool
 * and show the same loan twice, so the second time finds the first row, by the
 * Maap or the request they share.
 */
export async function findGrantRow(
  exec: Exec,
  args: {
    spId: string | number;
    projectId: string | number;
    maapId?: string | number | null;
    openMashaabimId?: string | number | null;
    mashabetahalichId?: string | number | null;
  }
): Promise<string | null> {
  const { nodes } = await loadSpLedger(exec, args.spId);
  const is = (relation: any, id: string | number | null | undefined) =>
    id != null && String(relation?.data?.id ?? '') === String(id);
  const found = nodes.find((node) => {
    const a = node?.attributes ?? {};
    return (
      ['confirmed', 'active'].includes(String(a.status ?? 'confirmed')) &&
      is(a.project, args.projectId) &&
      (is(a.maap, args.maapId) ||
        is(a.open_mashaabim, args.openMashaabimId) ||
        is(a.mashabetahalich, args.mashabetahalichId))
    );
  });
  return found ? String(found.id) : null;
}

/** Fill in what a grant's row did not know yet. Whatever is not given stays as it is. */
export async function updateGrantRow(
  exec: Exec,
  id: string,
  input: {
    mashabetahalichId?: string | number | null;
    rikmashId?: string | number | null;
    maapId?: string | number | null;
    openMashaabimId?: string | number | null;
    /** The dates as agreed in the end; left out when the terms carry none. */
    range?: Range;
    quantity?: number;
  }
): Promise<void> {
  const body = fields(
    strField('mashabetahalich', input.mashabetahalichId),
    strField('rikmash', input.rikmashId),
    strField('maap', input.maapId),
    strField('open_mashaabim', input.openMashaabimId),
    input.range ? dateField('start', input.range.start) : null,
    input.range ? (dateField('end', input.range.end) ?? 'end: null') : null,
    numField('quantity', input.quantity)
  );
  if (!body) return;
  await run(
    exec,
    `mutation { updateResourceBooking(id: ${JSON.stringify(id)}, data: { ${body} }) { data { id } } }`,
    'updateGrantRow'
  );
}

/**
 * Confirm one hold and release the holds it collides with (§9.3).
 *
 * Two invariants come from `conflictingHolds`, not from here: only a `hold` is
 * ever released, and a pool with room for both keeps both. What this adds is
 * the reason code, so the released side can be told *why* — a released claim
 * that reads as an unexplained disappearance is exactly the "silent no" the
 * consent model forbids.
 */
export async function confirmBookingAndRelease(
  exec: Exec,
  args: { bookingId: string | number; spId: string | number; now?: Date }
): Promise<{ confirmed: string; released: string[] }> {
  const { resource, bookings } = await loadSpLedger(exec, args.spId);
  const winner = bookings.find((b) => String(b.id) === String(args.bookingId));

  await setBookingStatus(exec, args.bookingId, 'confirmed');

  if (!winner) return { confirmed: String(args.bookingId), released: [] };

  const losers = conflictingHolds(resource, bookings, { ...winner, status: 'confirmed' }, {
    now: args.now
  });

  const released: string[] = [];
  for (const loser of losers) {
    if (loser.id == null) continue;
    await setBookingStatus(exec, loser.id, 'cancelled', 'conflict');
    released.push(String(loser.id));
  }

  await syncPanui(exec, args.spId);
  return { confirmed: String(args.bookingId), released };
}

/**
 * Close out the loans tying a resource to one consumer: what "the resource came
 * back" means in the ledger.
 *
 * A loan that ended before its agreed date gets today as its end, or the
 * calendar would go on drawing it. One that had not begun never happened, so it
 * is withdrawn rather than done. Holds are not loans, and dates the holder
 * blocked for themselves are nobody's to give back: both are left alone.
 */
export async function releaseBookings(
  exec: Exec,
  args: {
    spId: string | number;
    projectId?: string | number | null;
    /** Only these rows. The caller has already decided whose they are. */
    ids?: readonly string[];
    now?: Date;
  }
): Promise<string[]> {
  const { nodes } = await loadSpLedger(exec, args.spId);
  const now = args.now ?? new Date();
  const closed: string[] = [];
  for (const node of nodes) {
    const a = node?.attributes ?? {};
    if (!['confirmed', 'active'].includes(String(a.status ?? 'confirmed'))) continue;
    if (a.source === 'blackout') continue;
    if (args.ids && !args.ids.includes(String(node.id))) continue;
    if (
      args.projectId != null &&
      String(a.project?.data?.id ?? '') !== String(args.projectId)
    ) {
      continue;
    }
    if (a.start && new Date(a.start).getTime() > now.getTime()) {
      await setBookingStatus(exec, node.id, 'cancelled', 'withdrawn');
    } else {
      const endedAlready = a.end && new Date(a.end).getTime() <= now.getTime();
      await setBookingStatus(exec, node.id, 'done', undefined, endedAlready ? undefined : now);
    }
    closed.push(String(node.id));
  }
  await syncPanui(exec, args.spId);
  return closed;
}

/**
 * Close the rows of one recurring resource, once its engine is closed.
 *
 * Every road that ends an engine passes here (its holder marks it done, the
 * rikma archives it, its end date arrives); one that did not would leave the
 * resource taken forever. The engine itself does not name the resource: its
 * cycles do, and so does its archive.
 */
export async function releaseEngineBookings(
  exec: Exec,
  mashabetahalichId: string | number,
  now: Date = new Date()
): Promise<string[]> {
  const data = await run(
    exec,
    `query { mashabetahalich(id: ${JSON.stringify(String(mashabetahalichId))}) { data { id attributes {
      maaps(pagination: { limit: 500 }) { data { id attributes { sp { data { id } } } } }
      rikmash { data { id attributes { sp { data { id } } } } }
    } } } }`,
    'releaseEngineBookings'
  );
  const engine = data?.mashabetahalich?.data?.attributes;
  if (!engine) return [];

  const maaps: any[] = engine.maaps?.data ?? [];
  const maapIds = new Set(maaps.map((m) => String(m.id)));
  const rikmash = engine.rikmash?.data ?? null;
  const spIds = new Set<string>();
  for (const holder of [...maaps, rikmash]) {
    const spId = holder?.attributes?.sp?.data?.id;
    if (spId != null) spIds.add(String(spId));
  }

  const closed: string[] = [];
  for (const spId of spIds) {
    const { nodes } = await loadSpLedger(exec, spId);
    const ids = nodes
      .filter((node) => {
        const a = node?.attributes ?? {};
        return (
          String(a.mashabetahalich?.data?.id ?? '') === String(mashabetahalichId) ||
          maapIds.has(String(a.maap?.data?.id ?? '')) ||
          (rikmash && String(a.rikmash?.data?.id ?? '') === String(rikmash.id))
        );
      })
      .map((node) => String(node.id));
    if (ids.length) closed.push(...(await releaseBookings(exec, { spId, ids, now })));
  }
  return closed;
}

/**
 * Rewrite `Sp.panui` from the ledger.
 *
 * `panui` stops being the source of truth but stays a cache, because a dozen
 * existing filters (`panui: { ne: false }`) still read it. Recomputing it here
 * is what finally makes a returned resource available again — the bug that
 * `markResourceDone` has today.
 *
 * A waiting hold is left out: it lapses on its own, with nobody here to write
 * the flag back, so one open-ended request would hide the resource for good.
 */
export async function syncPanui(exec: Exec, spId: string | number): Promise<boolean | null> {
  const { resource, bookings } = await loadSpLedger(exec, spId);
  if (!resource) return null;
  const free = hasFutureAvailability(
    resource,
    bookings.filter((b) => b.status !== 'hold')
  );
  await run(
    exec,
    `mutation { updateSp(id: ${JSON.stringify(String(spId))}, data: { panui: ${free} }) { data { id } } }`,
    'syncPanui'
  );
  return free;
}

/**
 * Can this resource take the range? Returns the full shape, so a caller can
 * offer the free windows instead of only saying no.
 */
export async function checkSpAvailability(
  exec: Exec,
  spId: string | number,
  range: Range,
  quantity = 1
) {
  const { resource, bookings } = await loadSpLedger(exec, spId);
  return checkAvailability(resource, bookings, range, quantity);
}
