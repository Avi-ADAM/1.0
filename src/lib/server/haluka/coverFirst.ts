/**
 * The server's side of "cover first, then surplus"
 * (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md §4).
 *
 * A mistake in one split is carried into every split after it, so the numbers a
 * browser proposes are computed again here from the rikma's own books, and what
 * each one was covered (`Tosplit.cover`) is written from this computation alone.
 *
 * Until every rikma that already divided money has its opening point (§12,
 * stage 5), the rule runs only where `COVER_FIRST=on`. Off, nothing here reads
 * or writes a new field, so the site can go up before 1.0b has them. What does
 * not wait for the switch is that a split divides its own sales and no other
 * money (`booksOfSplit`).
 */

import { env } from '$env/dynamic/private';
import { ActionError } from '$lib/server/actions/errors.js';
import { resolveRate } from '$lib/timers/rate';
import { roundHours, workValue } from '$lib/timers/precision';
import { freeSale, type AutoSplitSale } from '$lib/haluka/autoSplit';
import { coveredBefore, type CoveringSplit, type CoverRecord } from '$lib/revenue/covered';
import { rikmaKey } from '$lib/revenue/memberShares';
import { splitPreview, type PreviewContribution, type PreviewStipend, type PreviewUser } from '$lib/revenue/splitPreview';

/** Runs a qid as the service account. */
type Run = (qid: string, vars: Record<string, unknown>) => Promise<any>;

export const coverFirst = (): boolean => env.COVER_FIRST === 'on';

/** The rikma's books as `splitRunFinancials` reads them, in the words of `splitPreview`. */
export function booksOf(attributes: any): {
  users: PreviewUser[];
  fmiData: PreviewContribution[];
  rikmashes: PreviewContribution[];
  stipendPayments: PreviewStipend[];
  sales: AutoSplitSale[];
} {
  const rows = (rel: any): any[] => rel?.data ?? [];
  return {
    users: rows(attributes.user_1s).map((u) => ({ id: String(u.id), attributes: { username: u.attributes?.username ?? '' } })),
    fmiData: rows(attributes.finnished_missions),
    rikmashes: rows(attributes.rikmashes),
    stipendPayments: rows(attributes.stipend_payments),
    sales: rows(attributes.sales).map((s) => ({ id: s.id, attributes: s.attributes ?? {} }))
  };
}

async function readCover(run: Run, projectId: string): Promise<{ opening: unknown; splits: CoveringSplit[] }> {
  const res = await run('splitCoverRead', { pid: String(projectId) });
  const project = res?.data?.project?.data;
  // Never read as "nothing covered": that would cover everyone's hours again.
  if (!project) throw new Error(`what was covered in rikma ${projectId} was not read`);
  return {
    opening: project.attributes?.coverOpening,
    splits: (project.attributes?.tosplits?.data ?? []).map((t: any) => ({
      id: String(t.id),
      planState: t.attributes?.planState,
      cover: t.attributes?.cover
    }))
  };
}

/**
 * What was covered before the run of `tosplitId`, or `null` where the split
 * goes by the shares alone: the rule is off, or the rikma has no opening point
 * yet. Throws when it could not be read.
 */
export async function coveredForRun(run: Run, projectId: string, tosplitId: string): Promise<Record<string, number> | null> {
  if (!coverFirst()) return null;
  const { opening, splits } = await readCover(run, projectId);
  return coveredBefore({ opening, splits, except: tosplitId });
}

/**
 * For the screens: what was covered before this split (`null` where it goes by
 * the shares alone), and what the proposal `tosplitId` itself wrote down.
 */
export async function coverOf(
  run: Run,
  projectId: string,
  tosplitId?: string | null
): Promise<{ covered: Record<string, number> | null; cover: CoverRecord | null }> {
  if (!coverFirst()) return { covered: null, cover: null };
  const { opening, splits } = await readCover(run, projectId);
  const own = tosplitId ? splits.find((s) => s.id === tosplitId)?.cover : null;
  // A proposal opened by the old rule closes by it (§6).
  if (tosplitId && own == null) return { covered: null, cover: null };
  return { covered: coveredBefore({ opening, splits, except: tosplitId }), cover: (own as CoverRecord) ?? null };
}

/** The value of hours that wait for the rikma's approval, by member: a split made now does not count them. */
export async function hoursWaiting(run: Run, projectId: string): Promise<{ uid: string; amount: number }[]> {
  const rows = (await run('splitHoursWaiting', { pid: String(projectId) }))?.data?.finiapruvals?.data ?? [];
  const sum = new Map<string, number>();
  for (const { attributes: a } of rows) {
    const uid = a?.users_permissions_user?.data?.id;
    if (uid == null) continue;
    // The hours and the rate the approval will bank (closeFiniapruval).
    const rate = resolveRate(a.perhour, a.timer?.data?.attributes?.rate, a.mesimabetahalich?.data?.attributes?.perhour);
    sum.set(String(uid), (sum.get(String(uid)) ?? 0) + workValue(roundHours(a.noofhours ?? 0), rate));
  }
  return [...sum].map(([uid, amount]) => ({ uid, amount })).filter((w) => w.amount > 0);
}

/** Money from a member to a member (`to`) or to a partner rikma (`toProject`). */
export type ProposedLeg = { from: string; to?: string | null; toProject?: string | null; amount: number };

/** The transfers a proposal links, as rows of the database say them. */
export async function readLegs(run: Run, halukaIds: readonly unknown[]): Promise<ProposedLeg[]> {
  const ids = halukaIds.map(String);
  if (ids.length === 0) return [];
  const rows: any[] = (await run('splitLegsRead', { ids }))?.data?.halukas?.data ?? [];
  if (rows.length !== new Set(ids).size) throw new Error('not every transfer of the split was read');
  return rows.map(({ attributes: a }) => ({
    from: String(a?.usersend?.data?.id ?? ''),
    to: a?.userrecive?.data?.id != null ? String(a.userrecive.data.id) : null,
    toProject: a?.recive_project?.data?.id != null ? String(a.recive_project.data.id) : null,
    amount: Number(a?.amount ?? 0)
  }));
}

const cents = (n: unknown) => Math.round((Number(n) || 0) * 100);

/** What each one ends up receiving (or, below zero, handing on), in cents. */
function movedBy(legs: readonly ProposedLeg[]): Map<string, number> {
  const moved = new Map<string, number>();
  const add = (who: string, c: number) => moved.set(who, (moved.get(who) ?? 0) + c);
  for (const l of legs) {
    add(l.from, -cents(l.amount));
    add(l.toProject ? rikmaKey(l.toProject) : String(l.to ?? ''), cents(l.amount));
  }
  return moved;
}

type ProposedSplit = {
  projectId: string;
  saleIds: readonly string[];
  /** Who earned what, as sent. */
  hervachti: readonly { users_permissions_user?: unknown; amount?: unknown }[];
  legs: () => Promise<ProposedLeg[]>;
  /** The standing proposal being edited, if this is an edit. */
  tosplitId?: string;
};

const changed = (what: 'sales' | 'amounts' | 'transfers') =>
  new ActionError('SPLIT_CHANGED', 'The numbers changed since this split was opened. Refresh and propose it again.', { what });

/**
 * The rikma's books, cut to the sales of this split. Throws unless each of them
 * is free to be divided and the split gives no more than they brought in: a
 * sale that is counted but not linked, or linked to two splits, is paid out
 * again by the next one.
 */
async function booksOfSplit(run: Run, split: ProposedSplit, legs: readonly ProposedLeg[]) {
  const attributes = (await run('splitRunFinancials', { pid: split.projectId }))?.data?.project?.data?.attributes;
  if (!attributes) throw new Error(`the books of rikma ${split.projectId} were not read`);
  const books = booksOf(attributes);
  const wanted = new Set(split.saleIds);
  const sales = books.sales.filter((s) => wanted.has(String(s.id)) && freeSale(s, split.tosplitId));
  if (sales.length !== wanted.size) throw changed('sales');

  const total = (xs: readonly unknown[]) => xs.reduce<number>((t, x) => t + cents(x), 0);
  const income = total(sales.map((s) => s.attributes.in));
  // A partner rikma's share is not in `hervachti`, which is the members'.
  const parts = [...split.hervachti.map((h) => h.amount), ...legs.filter((l) => l.toProject).map((l) => l.amount)];
  // Each part is rounded on its own. Less than the income is right: the value of whoever left is paid to nobody.
  if (total(parts) > income + parts.length) throw changed('amounts');
  return { ...books, sales };
}

/**
 * Compute a proposed split again and return its `cover`, or `null` where the
 * split goes by the shares alone and is kept as it was sent.
 *
 * Throws `SPLIT_CHANGED` when the rikma's books no longer give the numbers that
 * were sent: hours were approved, a sale came in or went into another split,
 * or a member's screen is still on the old rule. Nothing may be written before.
 */
export async function checkedCover(run: Run, split: ProposedSplit): Promise<CoverRecord | null> {
  const legs = await split.legs();
  const books = await booksOfSplit(run, split, legs);
  const { covered } = await coverOf(run, split.projectId, split.tosplitId);
  if (!covered) return null;

  const due = splitPreview({ ...books, covered });
  const sent = new Map(split.hervachti.map((h) => [String(h.users_permissions_user), cents(h.amount)]));
  const earning = due.rows.filter((r) => r.x > 0);
  // Counted by line, not by person: the same person twice would be credited twice.
  if (earning.length !== split.hervachti.length || earning.some((r) => sent.get(String(r.uid)) !== cents(r.x))) {
    throw changed('amounts');
  }

  // Who pays whom may be matched in more than one way; what each one ends up with may not.
  const moved = movedBy(legs);
  const expected = movedBy(
    due.rows.flatMap((r) => r.le.map((l) => ({ from: String(r.uid), to: String(l.toId), toProject: l.toProject, amount: l.amount })))
  );
  // Each transfer is rounded on its own, which can move a sum by a cent per transfer.
  const off = (who: string) => Math.abs((moved.get(who) ?? 0) - (expected.get(who) ?? 0)) > legs.length;
  if ([...new Set([...moved.keys(), ...expected.keys()])].some(off)) throw changed('transfers');

  return due.cover;
}
