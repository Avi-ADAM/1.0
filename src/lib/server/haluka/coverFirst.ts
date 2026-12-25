/**
 * The server's side of "cover first, then surplus"
 * (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md §4).
 *
 * A mistake in one split is carried into every split after it, so the numbers a
 * browser proposes are computed again here from the rikma's own books, and what
 * each one was covered (`Tosplit.cover`) is written from this computation alone.
 *
 * A rikma that divided money before the rule gets its opening point here (§6):
 * worked out from its old splits whenever it is needed, and written with its
 * first split by the rule. Nobody has to do anything for it.
 *
 * `COVER_FIRST=off` takes the whole site back to the shares alone, for an
 * emergency; so does a 1.0b that does not have the new fields yet. Splits made
 * meanwhile are old splits, and join the opening point when the rule is back.
 * That a split divides its own sales and no other money (`booksOfSplit`) holds
 * either way.
 */

import { env } from '$env/dynamic/private';
import { ActionError } from '$lib/server/actions/errors.js';
import { resolveRate } from '$lib/timers/rate';
import { roundHours, workValue } from '$lib/timers/precision';
import { freeSale, type AutoSplitSale } from '$lib/haluka/autoSplit';
import { coveredBefore, openingPoint, type CoverOpening, type CoverRecord, type OldSplit } from '$lib/revenue/covered';
import { memberKey, shareIncome } from '$lib/revenue/coverSplit';
import { memberShares, partnersIn, rikmaKey } from '$lib/revenue/memberShares';
import { splitPreview, type PreviewContribution, type PreviewStipend, type PreviewUser } from '$lib/revenue/splitPreview';

/** Runs a qid as the service account. */
type Run = (qid: string, vars: Record<string, unknown>) => Promise<any>;

export const coverFirst = (): boolean => env.COVER_FIRST !== 'off';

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

type SoFar = {
  /** What was covered before this split. */
  covered: Record<string, number>;
  splits: OldSplit[];
  /** An opening point worked out just now, still to be written with the split. */
  opening: CoverOpening | null;
  /** The rikma has one written already. */
  opened: boolean;
};

const idOf = (rel: any): string | null => (rel?.data?.id != null ? String(rel.data.id) : null);

/** `null`: 1.0b does not have the fields yet, and the site goes on by the shares alone. */
async function readSplits(run: Run, projectId: string): Promise<{ opening: unknown; splits: OldSplit[] } | null> {
  let res: any;
  try {
    res = await run('splitCoverRead', { pid: String(projectId) });
  } catch (e) {
    // The words come inside the body of a 400, so the whole error is searched.
    if (!/Cannot query field/.test(JSON.stringify((e as any)?.errors ?? String(e)))) throw e;
    console.warn('[coverFirst] 1.0b has no cover fields yet: splits go by the shares alone');
    return null;
  }
  const project = res?.data?.project?.data;
  // Never read as "nothing covered": that would cover everyone's hours again.
  if (!project) throw new Error(`what was covered in rikma ${projectId} was not read`);
  return {
    opening: project.attributes?.coverOpening,
    splits: (project.attributes?.tosplits?.data ?? []).map(({ id, attributes: a }: any): OldSplit => {
      const legs = (a?.halukas?.data ?? []).map(({ attributes: l }: any) => {
        const rikma = idOf(l?.recive_project);
        return { who: rikma ? rikmaKey(rikma) : memberKey(idOf(l?.userrecive) ?? ''), amount: Number(l?.amount) || 0, rikma };
      });
      return {
        id: String(id),
        planState: a?.planState,
        finished: a?.finished,
        closesAt: a?.closesAt,
        cover: a?.cover,
        due: [
          ...(a?.hervachti ?? []).map((h: any) => ({ who: memberKey(idOf(h?.users_permissions_user) ?? ''), amount: Number(h?.amount) || 0 })),
          // A partner rikma has no line in `hervachti`: its share is its transfer.
          ...legs.filter((l: any) => l.rikma)
        ],
        received: legs
      };
    })
  };
}

const booksRead = async (run: Run, projectId: string) => {
  const attributes = (await run('splitRunFinancials', { pid: String(projectId) }))?.data?.project?.data?.attributes;
  if (!attributes) throw new Error(`the books of rikma ${projectId} were not read`);
  return booksOf(attributes);
};

/** The opening point of a rikma that divided money before the rule, from its books as they are now. */
async function openingNow(run: Run, projectId: string, splits: readonly OldSplit[]): Promise<CoverOpening> {
  const { users, sales, ...brought } = await booksRead(run, projectId);
  // Whoever left was paid too, and is counted by name.
  const known = new Set(users.map((u) => memberKey(u.id)));
  const gone = [...new Set(splits.flatMap((s) => s.due.map((d) => d.who)))].filter((who) => who.startsWith('user:') && !known.has(who));
  const shares = memberShares({
    ...brought,
    users: [...users, ...gone.map((who) => ({ id: who.slice('user:'.length), attributes: { username: '' } }))],
    partners: partnersIn(brought.rikmashes)
  });
  const value = new Map([
    ...shares.rows.map((r): [string, number] => [memberKey(r.uid), r.total]),
    ...shares.partnerRows.map((r): [string, number] => [rikmaKey(r.pid), r.total])
  ]);
  return openingPoint({
    splits,
    sales: sales.map(({ attributes: a }) => ({
      amount: Number(a.in) || 0,
      divided: a.splited === true || a.pending === true,
      splits: (a.tosplits?.data ?? []).map((t) => String(t.id))
    })),
    valueOf: (who) => value.get(who) ?? 0
  });
}

/** `null` where a split goes by the shares alone. Throws when it could not be read. */
async function soFar(run: Run, projectId: string, except?: string | null): Promise<SoFar | null> {
  if (!coverFirst()) return null;
  const read = await readSplits(run, projectId);
  if (!read) return null;
  const { splits } = read;
  const opened = read.opening != null;
  const covered = coveredBefore({ opening: read.opening, splits, except });
  if (covered) return { covered, splits, opening: null, opened };
  const opening = await openingNow(run, projectId, splits.filter((s) => s.id !== except));
  return { covered: coveredBefore({ opening, splits, except })!, splits, opening, opened };
}

/** Written once, so that what is brought from here on is never read as paid by an old profit (§2.1). */
async function keepOpening(run: Run, projectId: string, opening: CoverOpening | null) {
  if (opening) await run('splitOpeningWrite', { id: String(projectId), opening });
}

/**
 * What was covered before the run of `tosplitId`, or `null` where it goes by
 * the shares alone. Throws when it could not be read.
 */
export async function coveredForRun(run: Run, projectId: string, tosplitId: string): Promise<Record<string, number> | null> {
  const past = await soFar(run, projectId, tosplitId);
  if (!past) return null;
  await keepOpening(run, projectId, past.opening);
  return past.covered;
}

/** A proposal opened by the old rule closes by it (§6). */
const byOldRule = (past: SoFar, tosplitId?: string | null) =>
  !!tosplitId && past.splits.find((s) => s.id === tosplitId)?.cover == null;

/**
 * For the screens: what was covered before this split (`null` where it goes by
 * the shares alone), and what the proposal `tosplitId` itself wrote down.
 */
export async function coverOf(
  run: Run,
  projectId: string,
  tosplitId?: string | null
): Promise<{ covered: Record<string, number> | null; cover: CoverRecord | null }> {
  const past = await soFar(run, projectId, tosplitId);
  if (!past || byOldRule(past, tosplitId)) return { covered: null, cover: null };
  const own = tosplitId ? past.splits.find((s) => s.id === tosplitId)?.cover : null;
  return { covered: past.covered, cover: (own as CoverRecord) ?? null };
}

/**
 * The rikma as a whole: what everyone together is still missing, and how much
 * money went into splits so far. `null` where splits go by the shares alone.
 * Says nothing about any one person, so it may be read by whoever sees the rikma.
 */
export async function coverTotals(run: Run, projectId: string): Promise<{ missing: number; divided: number } | null> {
  const past = await soFar(run, projectId);
  if (!past) return null;
  const { users, sales, ...brought } = await booksRead(run, projectId);
  const shares = memberShares({ ...brought, users, partners: partnersIn(brought.rikmashes) });
  return {
    missing: shareIncome(0, shares, past.covered).need,
    divided: sales.reduce((t, { attributes: a }) => t + (a.splited || a.pending ? cents(a.in) : 0), 0) / 100
  };
}

/** What each split wrote down, by its id. Splits from before the rule are not here. */
export async function coverRecords(run: Run, projectId: string): Promise<Record<string, CoverRecord>> {
  const splits = (await soFar(run, projectId))?.splits ?? [];
  return Object.fromEntries(splits.filter((s) => s.cover != null).map((s) => [s.id, s.cover as CoverRecord]));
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
  const books = await booksRead(run, split.projectId);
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
 * or a member's screen is still on the old rule. Nothing may be written before;
 * it writes the rikma's opening point itself, once all is well.
 */
export async function checkedCover(run: Run, split: ProposedSplit): Promise<CoverRecord | null> {
  const legs = await split.legs();
  const books = await booksOfSplit(run, split, legs);
  const past = await soFar(run, split.projectId, split.tosplitId);
  if (!past) return null;
  if (byOldRule(past, split.tosplitId)) {
    // Its amounts are about to change, and the opening point speaks for them: worked out again next time.
    if (past.opened) await run('splitOpeningWrite', { id: split.projectId, opening: null });
    return null;
  }

  const due = splitPreview({ ...books, covered: past.covered });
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

  await keepOpening(run, split.projectId, past.opening);
  return due.cover;
}
