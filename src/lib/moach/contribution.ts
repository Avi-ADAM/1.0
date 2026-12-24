/**
 * The contribution map (moach redesign step 6): what each member brought to
 * the rikma, item by item, and where it is drawn. Pure. The value comes from
 * the same rows `memberShares` adds up, so a member's parts here always sum to
 * the share the pie shows.
 */

import { rikmaKey } from '$lib/revenue/memberShares';

type Rel = { data?: { id?: string | number | null } | null } | null | undefined;
type Row = { id: string | number; attributes?: Record<string, any> | null };
const idOf = (r: Rel) => (r?.data?.id == null ? null : String(r.data.id));
const num = (v: unknown) => Number(v) || 0;

export type Item = {
  key: string;
  kind: 'mission' | 'resource';
  name: string;
  /** In the rikma's currency; 0 while nothing of it was approved yet. */
  total: number;
  hours: number;
  /** A recurring mission: how many cycles were approved. */
  cycles: number;
  /** Still in progress, with nothing approved: not part of the share. */
  running: boolean;
  /** The mission in progress it belongs to, when there is one. */
  missionId: string | null;
};

export type Contribution = {
  items: Item[];
  /** Approved work, received resources, and confirmed stipend lines (may be negative). */
  work: number;
  resources: number;
  funding: number;
};

/** Contributions by member id — a partner rikma's by `rikmaKey`. `running` is qid getProjectMissions' mesimabetahaliches. */
export function memberContributions(input: {
  fmiData?: readonly Row[];
  rikmashes?: readonly Row[];
  stipendPayments?: readonly Row[];
  running?: readonly Row[];
}): Record<string, Contribution> {
  const { fmiData = [], rikmashes = [], stipendPayments = [], running = [] } = input;
  const out: Record<string, Contribution> = {};
  const of = (uid: string) => (out[uid] ??= { items: [], work: 0, resources: 0, funding: 0 });

  const byMission = new Map<string, Item>();
  for (const f of fmiData) {
    const a = f.attributes ?? {};
    const uid = idOf(a.users_permissions_user);
    if (!uid) continue;
    const c = of(uid);
    c.work += num(a.total);
    // Every approved cycle of a recurring mission is a row; here it is one item.
    const source = idOf(a.mesimabetahalich);
    const key = source ? `m${source}` : `f${f.id}`;
    const known = byMission.get(`${uid}:${key}`);
    if (known) {
      known.total += num(a.total);
      known.hours += num(a.noofhours);
      known.cycles += 1;
      continue;
    }
    const item: Item = {
      key,
      kind: 'mission',
      name: a.missionName ?? '',
      total: num(a.total),
      hours: num(a.noofhours),
      cycles: 1,
      running: false,
      missionId: null
    };
    byMission.set(`${uid}:${key}`, item);
    c.items.push(item);
  }
  for (const m of running) {
    const uid = idOf(m.attributes?.users_permissions_user);
    if (!uid) continue;
    const key = `m${m.id}`;
    const known = byMission.get(`${uid}:${key}`);
    if (known) {
      known.missionId = String(m.id);
      continue;
    }
    of(uid).items.push({
      key,
      kind: 'mission',
      name: m.attributes?.name ?? '',
      total: 0,
      hours: 0,
      cycles: 0,
      running: true,
      missionId: String(m.id)
    });
  }
  for (const r of rikmashes) {
    const a = r.attributes ?? {};
    // Owned by a partner rikma: credited to it, never to the member recorded on it.
    const rikma = idOf(a.owner_project);
    const uid = rikma ? rikmaKey(rikma) : idOf(a.users_permissions_user);
    if (!uid) continue;
    const c = of(uid);
    c.resources += num(a.total);
    c.items.push({
      key: `r${r.id}`,
      kind: 'resource',
      name: a.name ?? '',
      total: num(a.total),
      hours: 0,
      cycles: 0,
      running: false,
      missionId: null
    });
  }
  for (const s of stipendPayments) {
    const a = s.attributes ?? {};
    const funder = idOf(a.funder);
    const recipient = idOf(a.recipient);
    if (funder && num(a.equityCredit)) of(funder).funding += num(a.equityCredit);
    if (recipient && num(a.equityDebit)) of(recipient).funding -= num(a.equityDebit);
  }
  // Missions first, what weighs most first, what is still running last.
  for (const c of Object.values(out)) {
    c.items.sort(
      (x, y) =>
        Number(x.kind === 'resource') - Number(y.kind === 'resource') ||
        Number(x.running) - Number(y.running) ||
        y.total - x.total
    );
  }
  return out;
}

// ── where it is drawn: a 600×600 square, the badge in its centre ───────────
export const MAP = 600;
const C = MAP / 2;
/** The badge, the faces around it, and the rows of dots outside the faces. */
export const BADGE_R = 72;
export const FACE_R = 168;
const DOT_ROWS = [222, 248, 274];
const DOT_STEP = 25;
/** The most faces that fit the ring without touching. */
export const MAP_SEATS = 20;

const at = (angle: number, r: number) => ({ x: C + r * Math.cos(angle), y: C + r * Math.sin(angle) });

export type Seat = { angle: number; x: number; y: number };

/** One seat per face, the first at the top, and the face's size. */
export function mapSeats(faces: number): { seats: Seat[]; size: number } {
  const n = Math.min(Math.max(0, Math.floor(faces)), MAP_SEATS);
  const seats = Array.from({ length: n }, (_, i) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    return { angle, ...at(angle, FACE_R) };
  });
  return { seats, size: n <= 10 ? 54 : n <= 14 ? 46 : 38 };
}

/**
 * Places for `count` dots fanned outside a face, the nearest row first, all
 * inside the face's own slice of the circle. `more` did not fit, and then the
 * last place is for the "+N".
 */
export function dotPlaces(
  count: number,
  angle: number,
  faces: number
): { places: { x: number; y: number }[]; more: number } {
  const half = Math.min((Math.PI / Math.max(1, faces)) * 0.9, 0.85);
  const rows = DOT_ROWS.map((r) => ({ r, fits: Math.max(1, Math.floor((2 * half * r) / DOT_STEP)) }));
  const capacity = rows.reduce((s, row) => s + row.fits, 0);
  const shown = count > capacity ? capacity - 1 : count;
  let left = Math.min(count, capacity);
  const places: { x: number; y: number }[] = [];
  for (const { r, fits } of rows) {
    const here = Math.min(fits, left);
    for (let j = 0; j < here; j++) places.push(at(angle + (j - (here - 1) / 2) * (DOT_STEP / r), r));
    left -= here;
  }
  return { places, more: count - shown };
}

/**
 * The lines from a face to the badge, side by side, one per part that brought
 * something. `max` is the heaviest part in the rikma: it gets the full width.
 */
export function flowLines<T extends { value: number }>(
  parts: readonly T[],
  angle: number,
  faceSize: number,
  max: number
): (T & { x1: number; y1: number; x2: number; y2: number; width: number })[] {
  const live = parts.filter((p) => p.value > 0);
  if (!live.length || max <= 0) return [];
  const widths = live.map((p) => 2 + 12 * Math.min(1, p.value / max));
  const gap = 4;
  const span = widths.reduce((s, w) => s + w, 0) + gap * (live.length - 1);
  let offset = -span / 2;
  const a = at(angle, FACE_R - faceSize / 2 - 8);
  const b = at(angle, BADGE_R + 4);
  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);
  return live.map((p, i) => {
    const o = offset + widths[i] / 2;
    offset += widths[i] + gap;
    return { ...p, x1: a.x + nx * o, y1: a.y + ny * o, x2: b.x + nx * o, y2: b.y + ny * o, width: widths[i] };
  });
}
