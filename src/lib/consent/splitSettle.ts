// The vocabulary of tosplit.settle (SPEC §6.7): the two moments a split moves
// money, the key its "already counted" mark is kept under, and its entries.
// The moments are Strapi's own — see rikmaBalances.ts.

export const SPLIT_PHASES = ['approved', 'received'] as const;
export type SplitPhase = (typeof SPLIT_PHASES)[number];

export const isSplitPhase = (x: unknown): x is SplitPhase => x === 'approved' || x === 'received';

/** Key in ProjectState.rounds that marks a phase as counted. */
export const settleKey = (tosplitId: string, phase: SplitPhase): string => `tosplit.settle:${tosplitId}:${phase}`;

export type SettleEntry = { member: string; amount: string };

/** member → agorot, or null when anything in the list is malformed. */
export function parseSettleEntries(x: unknown): Map<string, bigint> | null {
  if (!Array.isArray(x) || x.length === 0) return null;
  const out = new Map<string, bigint>();
  for (const e of x as Array<Partial<SettleEntry> | null>) {
    if (!e || typeof e.member !== 'string' || !e.member || out.has(e.member)) return null;
    if (typeof e.amount !== 'string' || !/^-?\d{1,18}$/.test(e.amount)) return null;
    out.set(e.member, BigInt(e.amount));
  }
  return out;
}

/** Sorted by code units, so the same phase is the same bytes on every device. */
export function settleEntries(amounts: ReadonlyMap<string, bigint>): SettleEntry[] {
  return [...amounts]
    .filter(([, a]) => a !== 0n)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([member, a]) => ({ member, amount: a.toString() }));
}
