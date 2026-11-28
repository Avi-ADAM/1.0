/**
 * The graph of rikma stakes (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §2.1, §3).
 *
 * An edge `partner → host` means "the partner rikma holds a share in the host".
 * Pure: the caller loads the `rikma-stake` rows, this only reasons about them.
 *
 * Two questions live here:
 *   - would a new stake close a cycle? (forbidden — checked at creation and at
 *     maturation, so two proposals racing each other cannot slip one through);
 *   - which rikmas, transitively, hold a share in a host? Their members are the
 *     host's extra signers. No depth limit: a member three rikmas away is really
 *     affected, and the "no cycles" rule keeps the closure finite.
 */

export type StakeId = string | number;
export type StakeStatus = 'proposed' | 'active' | 'ended';

export type StakeEdge = {
  host: StakeId;
  partner: StakeId;
  status: StakeStatus;
};

export const sid = (x: StakeId | null | undefined): string => (x == null ? '' : String(x));

/**
 * Would `partner` holding a share in `host` close a cycle?
 *
 * Every edge counts, whatever its status: a proposed stake may still mature, and
 * an ended one can still carry accrued value — money keeps flowing along it —
 * so a cycle through either would be a loop in the money.
 */
export function wouldCreateCycle(edges: readonly StakeEdge[], host: StakeId, partner: StakeId): boolean {
  const h = sid(host);
  const p = sid(partner);
  if (!h || !p) return false;
  if (h === p) return true;

  // A cycle appears iff the host already holds (transitively) a share in the
  // partner: walk "x holds a share in …" from the host and look for the partner.
  const holdsIn = new Map<string, string[]>();
  for (const e of edges) {
    const from = sid(e.partner);
    const to = sid(e.host);
    if (!from || !to) continue;
    const list = holdsIn.get(from);
    if (list) list.push(to);
    else holdsIn.set(from, [to]);
  }

  const seen = new Set<string>([h]);
  const queue = [h];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const next of holdsIn.get(cur) ?? []) {
      if (next === p) return true;
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

export type ClosureEntry = {
  /** A rikma holding (directly or through others) a share in the host. */
  project: string;
  /**
   * The path from the host's direct partner down to `project`, inclusive.
   * Length 1 = a direct partner. Shown on the signer tile ("via X ← Y").
   */
  chain: string[];
};

/**
 * Every rikma whose members sign the host's value decisions, nearest first
 * (breadth-first), each once, with the shortest chain that reaches it.
 *
 * Only `active` stakes make signers: a proposed stake is not in force yet, and
 * an ended one leaves the signer count even while it keeps receiving its share
 * (§2.3) — the same rule as a member who left.
 */
export function stakeClosure(edges: readonly StakeEdge[], host: StakeId): ClosureEntry[] {
  const h = sid(host);
  if (!h) return [];

  const partnersOf = new Map<string, string[]>();
  for (const e of edges) {
    if (e.status !== 'active') continue;
    const to = sid(e.host);
    const from = sid(e.partner);
    if (!from || !to || from === to) continue;
    const list = partnersOf.get(to);
    if (list) {
      if (!list.includes(from)) list.push(from);
    } else partnersOf.set(to, [from]);
  }

  const out: ClosureEntry[] = [];
  // Defensive: the data should never hold a cycle, but a visited set makes sure
  // a bad row cannot hang a request.
  const seen = new Set<string>([h]);
  const queue: ClosureEntry[] = [];
  for (const p of partnersOf.get(h) ?? []) {
    if (seen.has(p)) continue;
    seen.add(p);
    queue.push({ project: p, chain: [p] });
  }
  while (queue.length) {
    const cur = queue.shift()!;
    out.push(cur);
    for (const p of partnersOf.get(cur.project) ?? []) {
      if (seen.has(p)) continue;
      seen.add(p);
      queue.push({ project: p, chain: [...cur.chain, p] });
    }
  }
  return out;
}
