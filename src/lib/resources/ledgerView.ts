/**
 * The booking ledger on the holder's calendar
 * (docs/inprogress/PLAN_RESOURCE_CALENDAR.md §14).
 *
 * `/me/calendar` read occupancy out of two older records until the ledger
 * existed, and still has to: most loans were agreed before it. A loan agreed
 * since is in both, so the two lists are joined here by the engine, the archive
 * or the delivery they share, and by dates when an older row names none of them.
 */

import { isHolding } from './availability.js';
import { bookingSignature } from './backfillPlan.js';
import { normalizeBookingNode, type BookingView } from './bookingView.js';

const idOf = (relation: any): string | null => (relation?.data?.id == null ? null : String(relation.data.id));

/** What a ledger row is about, in the ids `bookingsFromLegacy` gives the older records. */
function recordsOf(node: any): string[] {
  const a = node?.attributes ?? {};
  const maap = a.maap?.data?.attributes;
  const engine = idOf(a.mashabetahalich) ?? idOf(maap?.mashabetahalich);
  const archive = idOf(a.rikmash) ?? idOf(maap?.rikmash);
  return [engine && `mash:${engine}`, archive && `rikmash:${archive}`].filter((x): x is string => !!x);
}

const over = (b: BookingView): boolean => b.status === 'done' || b.status === 'cancelled';

/** The ledger writes `confirmed` once; whether the loan is under way is a matter of the day. */
function byToday(b: BookingView, now: Date): BookingView {
  if (b.status !== 'confirmed' && b.status !== 'active') return b;
  const end = b.end ? new Date(b.end).getTime() : Infinity;
  if (end <= now.getTime()) return { ...b, status: 'done' };
  return { ...b, status: new Date(b.start).getTime() <= now.getTime() ? 'active' : 'confirmed' };
}

const signature = (b: BookingView): string =>
  bookingSignature({ spId: b.spId, projectId: b.counterparty.id, start: b.start, end: b.end });

/** The rows of `501myResourceBookings`, each under the resource it sits on. */
export function ledgerNodes(attributes: any): any[] {
  return (attributes?.sps?.data ?? []).flatMap((sp: any) =>
    (sp?.attributes?.resource_bookings?.data ?? []).map((node: any) => ({
      ...node,
      attributes: { ...node.attributes, sp: { data: { id: sp.id, attributes: { name: sp.attributes?.name } } } }
    }))
  );
}

/**
 * One list for the calendar: the ledger's rows, and the older records no row stands for.
 *
 * The ledger's dates win, being the ones a return or a change is written to, with
 * two exceptions. A resource given for good is a day and not a loan with no end;
 * and a loan the older record already closed is closed, whatever a row nobody
 * released still says.
 */
export function withLedger(
  legacy: BookingView[],
  nodes: any[],
  occupancy: any,
  now: Date = new Date()
): BookingView[] {
  // An engine and its archive are one loan, shown under the engine's id.
  const engineOf = new Map<string, string>();
  for (const e of occupancy?.mashabetahaliches?.data ?? []) {
    const archive = idOf(e?.attributes?.rikmash);
    if (archive) engineOf.set(`rikmash:${archive}`, `mash:${e.id}`);
  }
  for (const r of occupancy?.rikmashes?.data ?? []) {
    const engine = idOf(r?.attributes?.mashabetahalich);
    if (engine) engineOf.set(`rikmash:${r.id}`, `mash:${engine}`);
  }

  const byId = new Map(legacy.map((b) => [b.id, b]));
  const bySignature = new Map(legacy.map((b) => [signature(b), b]));
  const shown = new Map<string, BookingView>();
  const standsFor = new Set<string>();

  // The newest row of a loan is the one that was completed; older twins of it are skipped.
  const newestFirst = [...nodes].sort((a, b) => Number(b.id) - Number(a.id));
  for (const node of newestFirst) {
    const view = normalizeBookingNode(node);
    // A request that lapsed or was withdrawn never took the resource anywhere.
    if (!view || view.status === 'cancelled') continue;
    if (view.status === 'hold' && !isHolding(view, now)) continue;

    const row = byToday(
      {
        ...view,
        id: `booking:${view.id}`,
        // Only what the holder wrote for themselves; the rest are the system's own notes.
        note: view.source === 'blackout' ? view.note : null
      },
      now
    );
    const records = recordsOf(node).map((id) => engineOf.get(id) ?? id);
    const old = records.map((id) => byId.get(id)).find(Boolean) ?? bySignature.get(signature(view));
    const key = old?.id ?? records[0] ?? row.id;
    if (shown.has(key)) continue;
    if (old) standsFor.add(old.id);
    shown.set(key, old && (old.handedOver || (over(old) && !over(row))) ? old : row);
  }

  return [...shown.values(), ...legacy.filter((b) => !standsFor.has(b.id))].sort((a, b) =>
    a.start.localeCompare(b.start)
  );
}

/** Dates the holder closed for themselves: on the calendar, and with no rikma. */
export const isBlocked = (b: Pick<BookingView, 'source'>): boolean => b.source === 'blackout';
