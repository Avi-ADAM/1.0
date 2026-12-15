/**
 * The personal theme's rikma home: the badge in the middle, the members on a
 * ring around it, the doors as circles (moach redesign step 4). Pure — where
 * the faces stand, and the small figures the circles show.
 */

/** Percent of the square the badge and the ring live in. */
export type RingPoint = { x: number; y: number };

const RING_RADIUS = 40;
/** Up to here a face keeps its full size; a bigger rikma gets smaller faces. */
const ROOMY = 14;
/** The most seats that fit the ring without touching. */
export const RING_SEATS = 20;

/**
 * `members` faces on the ring, the first at the top. `shown` is how many
 * members get a face; when not all fit, the last seat is a "+N".
 */
export function ringLayout(members: number): {
  points: RingPoint[];
  size: number;
  shown: number;
  overflow: number;
} {
  const n = Math.max(0, Math.floor(members));
  const seats = Math.min(n, RING_SEATS);
  const shown = n > RING_SEATS ? RING_SEATS - 1 : n;
  const points = Array.from({ length: seats }, (_, i) => {
    const a = (2 * Math.PI * i) / seats - Math.PI / 2;
    return { x: 50 + RING_RADIUS * Math.cos(a), y: 50 + RING_RADIUS * Math.sin(a) };
  });
  return { points, size: seats > ROOMY ? 10 : 13, shown, overflow: n - shown };
}

type Rel = { data?: { id?: string | number | null } | null } | null | undefined;
type Row = { id: string | number; attributes?: Record<string, any> | null };
const rows = (v: any): Row[] => (Array.isArray(v?.data) ? v.data : []);
const idOf = (r: Rel) => (r?.data?.id == null ? null : String(r.data.id));

export type Gives = { missions: number; resources: number };

/**
 * What each member gives the rikma: missions they hold or finished, and
 * resources the rikma received from them. A recurring mission leaves a
 * finished row for every cycle, and is still one mission.
 * `missions` is qid getProjectMissions, `financials` getProjectFinancials.
 */
export function memberGives(missions: any, financials: any): Record<string, Gives> {
  const held: Record<string, Set<string>> = {};
  const out: Record<string, Gives> = {};
  const of = (uid: string) => (out[uid] ??= { missions: 0, resources: 0 });
  const hold = (uid: string | null, key: string) => {
    if (uid) (held[uid] ??= new Set()).add(key);
  };
  for (const m of rows(missions?.mesimabetahaliches)) {
    hold(idOf(m.attributes?.users_permissions_user), `m${m.id}`);
  }
  for (const f of rows(financials?.finnished_missions)) {
    const source = idOf(f.attributes?.mesimabetahalich);
    hold(idOf(f.attributes?.users_permissions_user), source ? `m${source}` : `f${f.id}`);
  }
  for (const [uid, set] of Object.entries(held)) of(uid).missions = set.size;
  for (const r of rows(financials?.rikmashes)) {
    const uid = idOf(r.attributes?.users_permissions_user);
    if (uid) of(uid).resources += 1;
  }
  return out;
}

/**
 * What was sold in `now`'s calendar month. A sale whose holder has not agreed
 * yet (`holderStatus: 'open'`) is not money the rikma has.
 */
export function monthIncome(sales: any, now: Date = new Date()): number {
  let sum = 0;
  for (const s of rows(sales)) {
    const a = s.attributes ?? {};
    if (a.holderStatus === 'open' || !a.date) continue;
    const d = new Date(a.date);
    if (d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth()) continue;
    sum += Number(a.in) || 0;
  }
  return sum;
}

/** Candidates for a mission and offers of a resource that are still open. */
export function waitingCandidates(missions: any): number {
  let n = 0;
  for (const m of rows(missions?.open_missions)) {
    n += rows(m.attributes?.asks).filter((a) => !a.attributes?.archived).length;
  }
  for (const r of rows(missions?.open_mashaabims)) n += rows(r.attributes?.askms).length;
  return n;
}
