/**
 * The split a scheduled run makes on its own (docs/inprogress/PLAN_SPLIT_SCHEDULE.md §3).
 *
 * Pure. It is `splitPreview` — the same port of the split screen's arithmetic
 * the sales page already shows — run over exactly the sales the split screen
 * would put into a new proposal, cut at `closesAt`. Nothing here decides
 * anything the split screen would not: a member who opened it at that instant
 * and pressed "propose" would have sent these numbers.
 */

import { splitPreview, type PreviewContribution, type PreviewStipend, type PreviewUser } from '$lib/revenue/splitPreview';

type Rel = { data?: { id?: string | number | null } | null } | null | undefined;

export type AutoSplitSale = {
  id: string | number;
  attributes: {
    in: number | string | null;
    date?: string | null;
    splited?: boolean | null;
    pending?: boolean | null;
    holderStatus?: string | null;
    tosplits?: { data?: Array<{ id: string | number }> | null } | null;
    users_permissions_user?: Rel;
  };
};

export type AutoSplitTransfer = { from: string; to: string; amount: number };

export type AutoSplitHervach = {
  users_permissions_user: number;
  amount: number;
  mekabel: boolean;
  noten: boolean;
  nirsham: false;
};

export type AutoSplitPlan = {
  /** Total of the sales going into this split. */
  revach: number;
  saleIds: string[];
  transfers: AutoSplitTransfer[];
  hervachti: AutoSplitHervach[];
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * A sale enters a split only when it is effective (its holder consented —
 * `holderStatus` `open` is still a claim), not yet split, and not already in
 * another proposal. `ownTosplitId` lets the run count the sales its own
 * proposal (an agreed-date split) had already linked.
 */
export function eligibleSale(sale: AutoSplitSale, closesAt: Date, ownTosplitId?: string | null): boolean {
  const a = sale.attributes ?? ({} as AutoSplitSale['attributes']);
  if (a.holderStatus === 'open') return false;
  if (a.splited) return false;
  const links = (a.tosplits?.data ?? []).map((t) => String(t.id));
  const own = ownTosplitId != null ? String(ownTosplitId) : null;
  const foreign = links.filter((id) => id !== own);
  if (foreign.length > 0) return false;
  if (a.pending && !(own && links.includes(own))) return false;
  if (a.date) {
    const d = new Date(a.date);
    if (!Number.isNaN(d.getTime()) && d.getTime() > closesAt.getTime()) return false;
  }
  return Number(a.in ?? 0) > 0;
}

export function planAutoSplit(input: {
  users: readonly PreviewUser[];
  fmiData?: readonly PreviewContribution[];
  rikmashes?: readonly PreviewContribution[];
  stipendPayments?: readonly PreviewStipend[];
  sales: readonly AutoSplitSale[];
  closesAt: Date;
  ownTosplitId?: string | null;
}): AutoSplitPlan {
  const sales = input.sales.filter((s) => eligibleSale(s, input.closesAt, input.ownTosplitId));
  const { revach, rows } = splitPreview({
    users: input.users,
    fmiData: input.fmiData,
    rikmashes: input.rikmashes,
    stipendPayments: input.stipendPayments,
    // splitPreview filters on `splited` only; these are already the eligible ones.
    sales: sales.map((s) => ({ attributes: { ...s.attributes, splited: false } }))
  });

  const transfers: AutoSplitTransfer[] = [];
  for (const r of rows) {
    for (const t of r.le) {
      const amount = round2(t.amount);
      if (amount > 0) transfers.push({ from: String(r.uid), to: String(t.toId), amount });
    }
  }

  // The split screen's hervachti: everyone with a fair share above zero, and
  // whether they give or receive — the flags `hervachDeltasFrom` reads.
  const hervachti: AutoSplitHervach[] = rows
    .filter((r) => r.x > 0)
    .map((r) => ({
      users_permissions_user: Number(r.uid),
      amount: r.x,
      mekabel: r.meca > 0,
      noten: r.noten > 0,
      nirsham: false as const
    }));

  return { revach: round2(revach), saleIds: sales.map((s) => String(s.id)), transfers, hervachti };
}
