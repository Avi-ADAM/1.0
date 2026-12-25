/**
 * The suppliers of a wish that several people pay for: what it costs with the prices agreed
 * so far, and what waits for the buyers' answer (docs/inprogress/PLAN_GROUP_BUYERS.md).
 * Reading only; the rule itself is `$lib/wish/payers`.
 */

import { nameFieldsOf } from '$lib/translation/displayName.js';
import { costWith, standingOf, splitByCeilings, type AskView, type Payer, type SupplierPrice } from '$lib/wish/payers.js';
import { isTurnOf, proposalPath, standing, type ProposalPath, type Standing } from '$lib/wish/proposalRounds.js';
import { lastSignedAt, proposalDeadline, silenceApplies } from '$lib/wish/restime.js';
import type { AssistantState } from '$lib/assistant/types.js';
import { rowAt, rowKey, type RowKind } from '$lib/wishPlan/link.js';
import type { PlanAsk } from '$lib/wishPlan/types.js';
import { addsToHigh, estimate } from '$lib/wishPlan/view.js';
import type { StrapiLike } from '../assistant/session.js';
import { readWishRestime } from './clock.js';
import { coveredVersion, wishDigestOf } from './proposal.js';

type Attrs = Record<string, any>;

/** A wish as qid 105 reads it. */
export interface WishRead {
  attrs: Attrs;
  proposals: any[];
}

/** Something the buyers are about to put before a supplier, on a proposal that is there. */
export interface Move {
  id: string;
  do: 'approve' | 'counter';
  price: number | null;
}

/** Someone the buyers are about to ask. */
export interface Invite {
  kind: RowKind;
  name: string;
  price: number;
}

const OPEN = new Set(['suggested', 'viewed']);
const norm = (s: unknown): string => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

export const pathOf = (a: Attrs): ProposalPath | null =>
  proposalPath({ kind: a.kind, hasMatanot: !!a.matanot?.data?.id, hasProject: !!a.project?.data?.id, hasOpenMission: !!a.open_mission?.data?.id });

/** Where a proposal stands between the buyers and its supplier. Null for one that is not negotiated here. */
export function standingWith(attrs: Attrs, a: Attrs): Standing | null {
  const path = pathOf(a);
  if (!path) return null;
  const ids = (list: any) => (list?.data ?? []).map((u: any) => String(u.id));
  return standing(
    { wisherIds: ids(attrs.users_permissions_users), proposerIds: ids(a.proposer_users), openedBy: path === 'volunteer' ? 'provider' : 'wisher' },
    a.ratson_willingness_entry ?? [],
    coveredVersion(a).version,
    wishDigestOf(attrs)
  );
}

/** Does this proposal wait for the buyers? */
export const waitsForBuyers = (attrs: Attrs, node: any): boolean => {
  const a = node?.attributes ?? {};
  const st = OPEN.has(a.status_proposal ?? 'suggested') ? standingWith(attrs, a) : null;
  return !!st && isTurnOf('wisher', st);
};

export interface Suppliers {
  /** Up to how much it may cost, with what is agreed and out now, and with `next` on top. */
  cost(next?: Move | Invite): number | null;
  /** What a proposal is for. */
  nameOf(node: any): string;
}

/**
 * The wish's suppliers, read once. A volunteer's proposal names the wish's row by its id or
 * its place; an invitation names the line it opened in the product, and that line's name is
 * the only way back to the row.
 */
export async function readSuppliers(strapi: StrapiLike, wish: WishRead, state: AssistantState | null, fetchFn?: typeof fetch): Promise<Suppliers> {
  const { attrs, proposals } = wish;
  const rows: Record<RowKind, any[]> = { mission: attrs.extracted_missions ?? [], resource: attrs.extracted_resources ?? [] };
  const lines = new Map<string, string[]>();
  const productId = attrs.derivedComplexMatanot?.data?.id;
  if (productId && proposals.some((n) => pathOf(n?.attributes ?? {}) === 'invite')) {
    const res = await strapi.execute('168wishRecipeForMaterialize', { id: String(productId) }, undefined, fetchFn);
    const p = res?.data?.matanot?.data?.attributes;
    // Left unread, every invited supplier would be counted beside the row they do.
    if (!p) throw new Error('The lines of the wish were not read');
    const add = (kind: RowKind, list: any, spec: 'pendm' | 'pmash') => {
      for (const l of list?.data ?? []) lines.set(`${kind}:${l.id}`, [l.attributes?.[spec]?.data?.attributes?.name, l.attributes?.notes].filter(Boolean));
    };
    add('mission', p.matanot_recipe_missions, 'pendm');
    add('resource', p.matanot_recipe_resources, 'pmash');
  }

  const byName = (kind: RowKind, names: string[]): string | null => {
    const i = rows[kind].findIndex((r) => names.some((n) => norm(n) && norm(n) === norm(r?.name)));
    return i < 0 ? null : rowKey(kind, i);
  };
  const slotOf = (a: Attrs) => {
    const { slot } = coveredVersion(a);
    if (!slot || slot.idx === null) return { row: null, names: [] as string[] };
    if (pathOf(a) === 'invite') {
      const names = lines.get(`${slot.kind}:${slot.idx}`) ?? [];
      return { row: byName(slot.kind, names), names };
    }
    const byId = rows[slot.kind].findIndex((r) => r?.id != null && String(r.id) === slot.idx);
    const i = byId >= 0 ? byId : Number(slot.idx);
    const own = rows[slot.kind][i];
    return own ? { row: rowKey(slot.kind, i), names: [String(own.name ?? '')] } : { row: null, names: [] };
  };

  const high = state ? (estimate(state).range?.high ?? null) : null;
  const share = (row: string): number => {
    const it = state && rowAt(state, row);
    return it ? addsToHigh(state, it) : 0;
  };

  return {
    nameOf: (node) => slotOf(node?.attributes ?? {}).names[0] ?? '',
    cost(next) {
      const prices = proposals.flatMap((n): SupplierPrice[] => {
        const a = n?.attributes ?? {};
        const mine = next && 'id' in next && next.id === String(n.id) ? next : null;
        const st = OPEN.has(a.status_proposal ?? 'suggested') ? standingWith(attrs, a) : null;
        const agreed = mine ? mine.do === 'approve' : a.status_proposal === 'accepted';
        const { slot, version } = coveredVersion(a);
        const out = !!mine || (!!slot && st?.signedBy === 'wisher');
        if (!agreed && !out) return [];
        const price = mine ? mine.price : version.price;
        // A product whose price is not known yet: its row's own figure stands until it is.
        if (price === null || (price === 0 && !pathOf(a))) return [];
        return [{ row: slotOf(a).row, price, agreed }];
      });
      if (next && 'name' in next) prices.push({ row: byName(next.kind, [next.name]), price: next.price, agreed: false });
      return costWith(high, share, prices);
    }
  };
}

/** The suppliers who wait for the buyers, as one of those who pay sees them. */
export async function asksOf(
  strapi: StrapiLike,
  ratsonId: string,
  wish: WishRead,
  read: { suppliers: Suppliers; payers: Payer[]; version: string; asks: PlanAsk[]; uid: string | null },
  fetchFn?: typeof fetch
): Promise<AskView[]> {
  const waiting = wish.proposals.filter((n) => waitsForBuyers(wish.attrs, n));
  if (!waiting.length) return [];
  const { suppliers, payers, version, asks, uid } = read;
  const ceilings = payers.map((p) => p.ceiling);
  const me = payers.findIndex((p) => p.userId === uid);
  const rounds = new Map(waiting.map((n) => [n, standingWith(wish.attrs, n.attributes)!]));
  const pace = [...rounds.values()].some((s) => silenceApplies(s.round)) ? await readWishRestime(strapi as any, { jwt: undefined as any, fetch: fetchFn }, ratsonId) : undefined;

  // A clock that ran out while it was outside answered nothing, and does not run again.
  const ahead = (iso: string | null): string | null => (iso && Date.parse(iso) > Date.now() ? iso : null);

  return waiting.map((n): AskView => {
    const a = n.attributes;
    const st = rounds.get(n)!;
    const { slot, version: theirs } = coveredVersion(a);
    const held = asks.find((x) => x.id === String(n.id) && x.round === st.round) ?? null;
    const total = suppliers.cost({ id: String(n.id), do: held?.do ?? 'approve', price: held ? held.price : theirs.price });
    const { ready, short } = standingOf(payers, version, total);
    const supplier = a.proposer_users?.data?.[0];
    return {
      id: String(n.id),
      name: suppliers.nameOf(n),
      supplier: supplier ? { ...nameFieldsOf(supplier), username: String(supplier.attributes?.username ?? '') } : null,
      kind: slot?.kind ?? 'mission',
      amount: theirs.amount,
      price: theirs.price,
      note: st.counters.filter((c) => c.by === 'provider').at(-1)?.note ?? '',
      round: st.round,
      until: ready && !held && silenceApplies(st.round) ? ahead(proposalDeadline(lastSignedAt(a.ratson_willingness_entry, a.createdAt), pace)) : null,
      canCounter: !!slot,
      inside: ready,
      short,
      part: total === null || me < 0 ? null : splitByCeilings(total, ceilings).parts[me],
      held: held && { do: held.do, amount: held.amount, price: held.price, note: held.note ?? '' }
    };
  });
}
