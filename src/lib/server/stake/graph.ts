/**
 * Loading the stake graph from Strapi (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §2.1, §3).
 *
 * The pure reasoning lives in `$lib/stake/stakeGraph` and `$lib/stake/signers`;
 * this only walks the `rikma-stake` rows outward from a few rikmas, one frontier
 * per query, so a request never reads the whole collection.
 */
import { gqlStr, run, type Exec } from '$lib/server/archive/gql.js';
import type { StakeEdge, StakeStatus } from '$lib/stake/stakeGraph';

const PAGE = 500;
/** A safety net against bad data, not a depth rule — the plan has no depth limit. */
const MAX_HOPS = 64;

type Direction = 'partnersOf' | 'hostsOf';

function rowToEdge(row: any): StakeEdge | null {
  const a = row?.attributes ?? {};
  const host = a.host?.data?.id;
  const partner = a.partner?.data?.id;
  if (host == null || partner == null) return null;
  return { host: String(host), partner: String(partner), status: (a.status ?? 'proposed') as StakeStatus };
}

/**
 * Every stake reachable from `start`:
 *   - `partnersOf` — who holds in these rikmas, and who holds in them, … (signers)
 *   - `hostsOf`    — where these rikmas hold, and where those hold, …   (cycle check)
 */
export async function loadStakeEdges(
  exec: Exec,
  start: readonly string[],
  direction: Direction,
  opts: { activeOnly?: boolean } = {}
): Promise<StakeEdge[]> {
  const byId = new Map<string, StakeEdge>();
  const seen = new Set(start.map(String));
  let frontier = Array.from(seen);
  const field = direction === 'partnersOf' ? 'host' : 'partner';

  for (let hop = 0; frontier.length && hop < MAX_HOPS; hop++) {
    const ids = frontier.map(gqlStr).join(', ');
    const status = opts.activeOnly ? ', status: { eq: "active" }' : '';
    const data = await run(
      exec,
      `{ rikmaStakes(filters: { ${field}: { id: { in: [${ids}] } }${status} }, pagination: { limit: ${PAGE} }) {
        data { id attributes { status host { data { id } } partner { data { id } } } }
      } }`,
      'loadStakeEdges'
    );
    const next: string[] = [];
    for (const row of data?.rikmaStakes?.data ?? []) {
      const edge = rowToEdge(row);
      if (!edge) continue;
      byId.set(String(row.id), edge);
      const other = String(direction === 'partnersOf' ? edge.partner : edge.host);
      if (!seen.has(other)) {
        seen.add(other);
        next.push(other);
      }
    }
    frontier = next;
  }
  if (frontier.length) console.warn('[stake/graph] stopped after', MAX_HOPS, 'hops — check rikma-stake rows for a cycle');
  return Array.from(byId.values());
}

export type ProjectBrief = { id: string; projectName: string; restime: string | null; memberIds: string[] };

/** Members (`user_1s`), name and clock of a few rikmas, by id. */
export async function loadProjects(exec: Exec, ids: readonly string[]): Promise<Record<string, ProjectBrief>> {
  const uniq = Array.from(new Set(ids.map(String).filter(Boolean)));
  if (!uniq.length) return {};
  const data = await run(
    exec,
    `{ projects(filters: { id: { in: [${uniq.map(gqlStr).join(', ')}] } }, pagination: { limit: ${PAGE} }) {
      data { id attributes { projectName restime user_1s(pagination: { limit: 500 }) { data { id } } } }
    } }`,
    'loadProjects'
  );
  const out: Record<string, ProjectBrief> = {};
  for (const p of data?.projects?.data ?? []) {
    const a = p.attributes ?? {};
    out[String(p.id)] = {
      id: String(p.id),
      projectName: a.projectName ?? '',
      restime: a.restime ?? null,
      memberIds: (a.user_1s?.data ?? []).map((u: any) => String(u.id))
    };
  }
  return out;
}

export function membersOfMap(projects: Record<string, ProjectBrief>): Record<string, string[]> {
  return Object.fromEntries(Object.values(projects).map((p) => [p.id, p.memberIds]));
}
