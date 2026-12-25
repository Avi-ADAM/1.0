// Whose hands the rikma's money is in, line by line: the `held/` book of the ledger
// (./ledger, V3 of PLAN_VALUE_LEDGER), worked out from its sales, splits and transfers.
//
//   sale         → the whole amount is with its holder, from the moment it is effective
//   split agreed → its sales leave the book; each side holds what it still has to pass
//                  on, or is still waiting to be credited with
//   transfer received → moves from the giver to the receiver; to a partner rikma or
//                  to the site it leaves the rikma
//   last transfer received → what remained is everyone's own (`balances`)
//
// So at every moment: what came in = held + balances + what left. `heldBooks` says so
// split by split, and names the ones where it is not true.
//
// Pure: no browser, no fetch. The server feeds it ($lib/server/consent/heldExport).

import { HELD_BOOK, NOBODY } from './ledger';
import { splitPhaseAmounts, type SplitEntryRow } from './rikmaBalances';
import type { ValueSourceRow } from './specs/ledgerLazy';

export type HeldSale = {
  id: string;
  /** the member the money is with; null = their account is gone */
  holder: string | null;
  /** agorot */
  amount: bigint;
  /** its holder has not agreed yet (`holderStatus: 'open'`): a claim, not money */
  open: boolean;
  /** its holder never answered, and silence agreed for them */
  silent?: boolean;
};

export type HeldTransfer = {
  id: string;
  from: string | null;
  to: string | null;
  /** agorot */
  amount: bigint;
  confirmed: boolean;
  /** money for the site or for a partner rikma leaves this rikma's hands */
  outside: 'site' | 'rikma' | null;
};

export type HeldSplit = {
  id: string;
  /** the rikma agreed to it */
  finished: boolean;
  entries: SplitEntryRow[];
  transfers: HeldTransfer[];
  /** the sales it divided; an old one may not name them */
  sales: HeldSale[];
};

/** `sales`: the ones not divided yet. One that a split already took is counted there. */
export type HeldRows = { sales: HeldSale[]; splits: HeldSplit[] };

export type HeldBooks = {
  /** agorot, every one of them. income = held + paid + out, but for the gaps */
  income: bigint;
  held: bigint;
  /** credited to members by splits (`balances`) */
  paid: bigint;
  /** passed to partner rikmas and to the site */
  out: bigint;
  /** splits that closed without accounting for all their money, beyond rounding */
  gaps: Array<{ split: string; amount: bigint }>;
};

type Sums = Map<string, bigint>;
const add = (m: Sums, who: string, n: bigint) => void m.set(who, (m.get(who) ?? 0n) + n);
const abs = (n: bigint) => (n < 0n ? -n : n);
const sum = (ns: Iterable<bigint>) => [...ns].reduce((a, b) => a + b, 0n);
const entryAgorot = (e: SplitEntryRow) => BigInt(Math.round((Number(e.amount) || 0) * 100));

type Position = { who: string; source: string; amount: bigint; because: string[] };

/** One agreed split: who still holds what of it, and where the rest went. */
function splitPositions(split: HeldSplit): { rows: Position[]; income: bigint; paid: bigint; out: bigint; numbers: number } {
  // A partner rikma's share waits for that rikma alone; the members' part closes without it.
  const gate = split.transfers.filter((t) => t.outside !== 'rikma').map((t) => t.confirmed);
  const { approved, received } = splitPhaseAmounts({ ...split, halukasConfirmed: gate });
  const paid: Sums = new Map();
  for (const part of [approved, received]) for (const [who, n] of part ?? []) add(paid, who, n);
  const waits = split.entries.some((e) => (e.noten === true || e.mekabel === true) && entryAgorot(e) !== 0n);

  /** how many rounded numbers a position is made of: that many agorot are rounding, not money */
  const parts = new Map<string, number>();
  const at: Sums = new Map();
  const move = (who: string | null, n: bigint, rounded = 1) => {
    add(at, who ?? NOBODY, n);
    parts.set(who ?? NOBODY, (parts.get(who ?? NOBODY) ?? 0) + rounded);
  };

  const sales = split.sales.filter((s) => !s.open);
  for (const s of sales) move(s.holder, s.amount, 0);
  if (sales.length === 0) {
    // It does not name its sales, but it says who had what: their own part, and what
    // they were to pass on or to be given.
    for (const e of split.entries) if (e.member) move(e.member, entryAgorot(e));
    for (const t of split.transfers) {
      move(t.from, t.amount);
      if (t.outside === null) move(t.to, -t.amount);
    }
  }
  const income = sum(at.values());

  const because = [`tosplit:${split.id}`];
  let out = 0n;
  for (const t of split.transfers) {
    if (!t.confirmed) continue;
    because.push(`haluka:${t.id}`);
    move(t.from, -t.amount);
    if (t.outside === null) move(t.to, t.amount);
    else out += t.amount;
  }
  for (const [who, n] of paid) move(who, -n);

  const rows: Position[] = [];
  if (waits && received === null) {
    for (const [who, n] of at) {
      if (abs(n) > BigInt(parts.get(who) ?? 0)) rows.push({ who, source: `tosplit:${split.id}`, amount: n, because });
    }
  } else {
    // Its members have all been credited, so nobody holds any of it, whatever its rows add
    // up to: a remainder is a question for the books, never a debt on one person's name.
    for (const t of split.transfers) {
      if (t.outside === 'rikma' && !t.confirmed && t.amount !== 0n) {
        rows.push({ who: t.from ?? NOBODY, source: `haluka:${t.id}`, amount: t.amount, because: [`tosplit:${split.id}`] });
      }
    }
  }
  return { rows, income, paid: sum(paid.values()), out, numbers: split.entries.length + split.transfers.length };
}

function read({ sales, splits }: HeldRows) {
  const agreed = splits.filter((s) => s.finished);
  const taken = new Set(agreed.flatMap((s) => s.sales.map((x) => x.id)));
  return {
    free: sales.filter((s) => !s.open && s.amount !== 0n && !taken.has(s.id)),
    agreed: agreed.map((split) => ({ id: split.id, ...splitPositions(split) }))
  };
}

/** The positions of the held book. */
export function heldSources(rows: HeldRows): ValueSourceRow[] {
  const { free, agreed } = read(rows);
  const line = (p: Position & { silent?: boolean }): ValueSourceRow => ({
    account: `${HELD_BOOK}${p.who === NOBODY ? NOBODY : `user:${p.who}`}`,
    source: p.source,
    amount: String(p.amount),
    because: p.because,
    ...(p.silent ? { silent: true as const } : {})
  });
  return [
    ...free.map((s) =>
      line({ who: s.holder ?? NOBODY, source: `sale:${s.id}`, amount: s.amount, because: [`sale:${s.id}`], silent: s.silent })
    ),
    ...agreed.flatMap((s) => s.rows.map(line))
  ];
}

/** What came in against where it is now. */
export function heldBooks(rows: HeldRows): HeldBooks {
  const { free, agreed } = read(rows);
  const waiting = sum(free.map((s) => s.amount));
  const books: HeldBooks = { income: waiting, held: waiting, paid: 0n, out: 0n, gaps: [] };
  for (const s of agreed) {
    const held = sum(s.rows.map((r) => r.amount));
    books.income += s.income;
    books.held += held;
    books.paid += s.paid;
    books.out += s.out;
    const gap = s.income - held - s.paid - s.out;
    if (abs(gap) > BigInt(s.numbers)) books.gaps.push({ split: s.id, amount: gap });
  }
  return books;
}
