// What a member's device signs so the chain's balances follow the splits
// Strapi settled: one tosplit.settle per phase (SPEC §6.7).
//
// Strapi settles a split in many ways — a vote, silence, a scheduled run, a
// rikma of one, a receipt confirmed in the heart or closed by its clock — and
// most leave no signature. So nothing here depends on the way: the server lists
// every phase that moved money, and this decides which ones the chain is
// missing.
//
// The trap is the opening state (genesis): it imported balances that already
// contain the splits settled before it, and signing one of those would count it
// twice. A split CREATED after the genesis is certainly missing. One created
// before it and touched after it may have settled on either side; it is signed
// only when the arithmetic leaves one answer — exactly one set of such phases
// explains the whole remaining difference between Strapi and the chain.

import type { ConsentSpec } from '$lib/server/actions/types';
import type { ProjectState } from '../projection';
import { isSplitPhase, parseSettleEntries, settleKey, type SettleEntry, type SplitPhase } from '../splitSettle';
import type { LazySignJob } from './splitLazy';

export const settleConsentSpec: ConsentSpec = {
  action: 'tosplit.settle',
  subjectType: 'tosplit',
  subjectIdParam: 'tosplitId',
  requireConsensus: false,
  restimeFrom: 'project',
  predicateFromParams: (params) => ({ order: params.phase, entries: params.entries })
};

/** One row of /api/consent/settlements/[projectId]. */
export type SettledPhaseRow = {
  tosplitId: string;
  phase: SplitPhase;
  entries: SettleEntry[];
  /** ms — the split's creation */
  createdAt: number | null;
  /** ms — the last write to the split or one of its transfers */
  updatedAt: number | null;
};

/** The genesis carries its signer's clock, the rows the server's. */
export const CLOCK_SLACK_MS = 10 * 60_000;
/** 2^n subsets are tried; past this many doubtful phases nothing is guessed. */
export const MAX_DOUBTFUL = 12;

type Amounts = Map<string, bigint>;

const plus = (into: Amounts, more: Amounts, sign = 1n): Amounts => {
  const out = new Map(into);
  for (const [m, a] of more) out.set(m, (out.get(m) ?? 0n) + sign * a);
  return out;
};
const isZero = (a: Amounts) => [...a.values()].every((v) => v === 0n);

/** The only subset that sums to `target`; null when there is none, or more than one. */
function onlySubset<T extends { amounts: Amounts }>(items: T[], target: Amounts): T[] | null {
  let found: T[] | null = null;
  for (let mask = 1; mask < 1 << items.length; mask++) {
    const pick = items.filter((_, i) => mask & (1 << i));
    if (!isZero(pick.reduce((left, p) => plus(left, p.amounts, -1n), target))) continue;
    if (found) return null;
    found = pick;
  }
  return found;
}

export function planSettleSigns(rows: SettledPhaseRow[], state: ProjectState, projectId: string): LazySignJob[] {
  // Before an opening state there is nothing the phases can be added to.
  if (state.balances.size === 0) return [];
  // The genesis that was imported is the first one; a compacted replica has no
  // mark of it, and then every phase is doubtful.
  const genesisAt = state.snapshots.find((s) => s.upTo === 'genesis')?.ts ?? null;

  const all = rows
    .filter((r) => typeof r?.tosplitId === 'string' && isSplitPhase(r.phase))
    .flatMap((row) => {
      const amounts = parseSettleEntries(row.entries);
      if (!amounts) return [];
      // Only members have an opening balance to compare: what a split paid
      // someone who has left since would be a gap nothing can close.
      const ofMembers = new Map([...amounts].filter(([m]) => state.members.has(m)));
      return [{ row, amounts: ofMembers }];
    });
  const missing = all.filter(({ row }) => !state.rounds.has(settleKey(row.tosplitId, row.phase)));

  const isCertain = (r: SettledPhaseRow) =>
    genesisAt !== null && r.createdAt !== null && r.createdAt > genesisAt + CLOCK_SLACK_MS;
  const certain = missing.filter(({ row }) => isCertain(row));
  const doubtful = missing.filter(
    ({ row, amounts }) =>
      !isCertain(row) &&
      !isZero(amounts) &&
      (genesisAt === null || row.updatedAt === null || row.updatedAt > genesisAt - CLOCK_SLACK_MS)
  );

  // What Strapi paid in all, less what the chain has and is about to get.
  let gap: Amounts = new Map();
  for (const p of all) gap = plus(gap, p.amounts);
  gap = plus(gap, new Map([...state.balances].filter(([m]) => state.members.has(m))), -1n);
  for (const p of certain) gap = plus(gap, p.amounts, -1n);

  const resolved =
    isZero(gap) || doubtful.length === 0 || doubtful.length > MAX_DOUBTFUL ? null : onlySubset(doubtful, gap);

  return [...certain, ...(resolved ?? [])].map(({ row }) => ({
    spec: settleConsentSpec,
    params: { projectId, tosplitId: row.tosplitId, phase: row.phase, entries: row.entries }
  }));
}
