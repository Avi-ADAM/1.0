/**
 * The split a scheduled run makes on its own (docs/done/PLAN_SPLIT_SCHEDULE.md §3).
 *
 * Pure. It is `splitPreview` — the same port of the split screen's arithmetic
 * the sales page already shows — run over exactly the sales the split screen
 * would put into a new proposal, cut at `closesAt`. Nothing here decides
 * anything the split screen would not: a member who opened it at that instant
 * and pressed "propose" would have sent these numbers.
 */

import { givesToMember, splitPreview, type PreviewContribution, type PreviewStipend, type PreviewUser } from '$lib/revenue/splitPreview';
import type { CoverRecord } from '$lib/revenue/covered';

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

/** To a member (`to`), or to a partner rikma (`toProject`) whose holder is not known yet. */
export type AutoSplitTransfer =
  | { from: string; to: string; toProject?: undefined; amount: number }
  | { from: string; to: null; toProject: string; amount: number };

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
  /** For `Tosplit.cover`. Meaningful only where `covered` was given. */
  cover: CoverRecord;
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * A sale enters a split only when it is effective (its holder consented —
 * `holderStatus` `open` is still a claim), not yet split, and not already in
 * another proposal. `ownTosplitId` lets a split count the sales it had already
 * linked itself.
 */
export function freeSale(sale: AutoSplitSale, ownTosplitId?: string | null): boolean {
  const a = sale.attributes ?? ({} as AutoSplitSale['attributes']);
  if (a.holderStatus === 'open') return false;
  if (a.splited) return false;
  const links = (a.tosplits?.data ?? []).map((t) => String(t.id));
  const own = ownTosplitId != null ? String(ownTosplitId) : null;
  const foreign = links.filter((id) => id !== own);
  if (foreign.length > 0) return false;
  return !(a.pending && !(own && links.includes(own)));
}

/** A free sale the scheduled run takes: money that came in by the closing instant. */
export function eligibleSale(sale: AutoSplitSale, closesAt: Date, ownTosplitId?: string | null): boolean {
  if (!freeSale(sale, ownTosplitId)) return false;
  const a = sale.attributes;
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
  /** What earlier splits covered (`coveredBefore`). */
  covered?: Readonly<Record<string, number>>;
}): AutoSplitPlan {
  const sales = input.sales.filter((s) => eligibleSale(s, input.closesAt, input.ownTosplitId));
  const { revach, rows, cover } = splitPreview({
    users: input.users,
    covered: input.covered,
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
      if (amount <= 0) continue;
      if (t.toProject != null) transfers.push({ from: String(r.uid), to: null, toProject: t.toProject, amount });
      else transfers.push({ from: String(r.uid), to: String(t.toId), amount });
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
      noten: givesToMember(r),
      nirsham: false as const
    }));

  return { revach: round2(revach), saleIds: sales.map((s) => String(s.id)), transfers, hervachti, cover };
}
