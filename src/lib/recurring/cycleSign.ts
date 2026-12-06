/**
 * The open monthly cycles of one recurring resource, as the page that signs
 * them together shows them (docs/inprogress/PLAN_CONVERSION_FUNNEL.md C1.2).
 *
 * Pure: the raw `cycleMaapsForSign` node and the viewer in, rows out. The rules
 * are `voteOnMaap`'s own, read the same way, so the page never offers a click
 * the action would refuse:
 *   - the standing round is the highest vote `order` (a counter opens the next);
 *   - a cycle waits for the viewer while they have no vote in that round;
 *   - until the responsible member reported the month's amount
 *     (`quantityDelivered`), nobody else can approve it (`awaitingReport`);
 *   - the responsible member's yes *is* the report, so for them the row carries
 *     the amount that will be recorded — the reported one, else the planned
 *     `pricePerUnit` — and they may correct it before signing.
 *
 * Each cycle stays its own vote. Signing "all" is one `voteOnMaap` per row,
 * each with the figure the row showed; nothing is decided for a cycle the
 * viewer did not see.
 */

export type CycleState = 'sign' | 'awaitingReport';

export interface CycleRow {
  id: string;
  index: number | null;
  start: string | null;
  end: string | null;
  /** What a yes records: the reported amount, else the planned one. */
  amount: number;
  /** The responsible member already reported this month's amount. */
  reported: boolean;
  state: CycleState;
}

export interface CycleSignView {
  engineId: string;
  name: string;
  projectId: string | null;
  /** The member who reports each month's amount, as the name helpers take it. */
  responsible: Record<string, unknown> | null;
  isResponsible: boolean;
  planned: number | null;
  /** Cycles waiting for the viewer, oldest first. */
  cycles: CycleRow[];
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

const voterOf = (v: any): string =>
  String(v?.users_permissions_user?.data?.id ?? v?.users_permissions_user?.id ?? v?.users_permissions_user ?? '');

/** The standing round: the highest vote order on the cycle. */
export function standingRound(vots: unknown): number {
  const list: any[] = Array.isArray(vots) ? vots : [];
  return list.reduce((max, v) => Math.max(max, Number(v?.order) || 0), 0);
}

/** The viewer has not voted in the standing round. */
export function waitsFor(vots: unknown, uid: string): boolean {
  const list: any[] = Array.isArray(vots) ? vots : [];
  const round = standingRound(list);
  return !list.some((v) => voterOf(v) === String(uid) && (Number(v?.order) || 0) === round);
}

export function cycleSignView(engine: any, uid: string): CycleSignView | null {
  if (!engine?.id) return null;
  const a = engine.attributes ?? {};
  const owner = a.users_permissions_user?.data ?? null;
  const responsibleId = owner?.id != null ? String(owner.id) : '';
  const isResponsible = !!responsibleId && responsibleId === String(uid);
  const planned = num(a.pricePerUnit);

  const cycles: CycleRow[] = [];
  for (const node of a.maaps?.data ?? []) {
    const m = node?.attributes ?? {};
    if (!node?.id) continue;
    // A closed clock already decided (or ended) this cycle.
    if (m.timegrama?.data?.attributes?.done === true) continue;
    if (!waitsFor(m.vots, uid)) continue;
    const delivered = num(m.quantityDelivered);
    const reported = delivered != null;
    cycles.push({
      id: String(node.id),
      index: num(m.cycleIndex),
      start: m.cycleStart ?? null,
      end: m.cycleEnd ?? null,
      amount: delivered ?? planned ?? 0,
      reported,
      state: !isResponsible && !reported ? 'awaitingReport' : 'sign'
    });
  }
  cycles.sort((x, y) => (x.index ?? Infinity) - (y.index ?? Infinity) || Number(x.id) - Number(y.id));

  return {
    engineId: String(engine.id),
    name: typeof a.name === 'string' ? a.name : '',
    projectId: a.project?.data?.id != null ? String(a.project.data.id) : null,
    responsible: owner ? { id: String(owner.id), ...(owner.attributes ?? {}) } : null,
    isResponsible,
    planned,
    cycles
  };
}

/** The `voteOnMaap` params for signing one row — the amount only from the responsible member. */
export function signParams(
  row: Pick<CycleRow, 'id' | 'amount'>,
  projectId: string,
  isResponsible: boolean,
  amount?: number
): { askId: string; projectId: string; what: true; amount?: number } {
  return {
    askId: row.id,
    projectId,
    what: true,
    ...(isResponsible ? { amount: Number.isFinite(amount) ? Number(amount) : row.amount } : {})
  };
}
