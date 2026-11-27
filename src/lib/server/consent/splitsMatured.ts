// F3 batch 1 (PLAN_S2_SUPPORTED_SERVER) — the profit splits of a rikma that
// already took effect, for the client that signs them lazily.
//
// A split (Tosplit) is applied by applyTosplitApproval either when every
// member signed it (approveHaluka — its client signs haluka.approve through
// the registry) or when the rikma's restime ran out with nobody countering
// (the timegrama finalizer, which holds no member's key). The second kind
// leaves the chain with halukas that stay `pending` forever. The first
// member's client that syncs reads this list and signs what is missing:
// consensus.timeout on the tosplit (silence only), then haluka.approve for
// each transfer. Status only — no hervachDeltas, exactly like A2 batch 1.
//
// Read-only and advisory, like the settings, timer and genesis exports.
// "Applied" in Strapi = `finished: true`; the halukas it owes are `ushar`.

/** How many recent applied splits one read covers. */
export const MATURED_SPLITS_PAGE = 50;

export type MaturedSplit = {
  tosplitId: string;
  /** the transfers the split made owed (Haluka.ushar) */
  halukaIds: string[];
  /** 'vote' = every member said yes in the closing round; otherwise silence */
  maturedBy: 'vote' | 'silence';
  /** the round that closed — the highest `order` among the votes, 0 without any */
  closingRound: number;
  /** ms — the split's creation (round 0 opened) */
  roundStart: number | null;
  /** ms — when it was marked finished (updatedAt) */
  maturedAt: number | null;
  /** ms — the timegrama deadline silence matured it at */
  expectedEnd: number | null;
  /** members whose yes is on the closing round */
  counted: string[];
};

export function splitsMaturedQuery(projectId: string): string {
  const q = [
    `filters[project][id][$eq]=${projectId}`,
    'filters[finished][$eq]=true',
    'fields[0]=createdAt',
    'fields[1]=updatedAt',
    'populate[halukas][fields][0]=ushar',
    'populate[timegrama][fields][0]=date',
    'populate[vots][populate][users_permissions_user][fields][0]=username',
    'sort[0]=updatedAt:desc',
    `pagination[pageSize]=${MATURED_SPLITS_PAGE}`
  ];
  return `/api/tosplits?${q.join('&')}`;
}

export function projectMembersQuery(projectId: string): string {
  return `/api/projects/${projectId}?fields[0]=projectName&populate[user_1s][fields][0]=username`;
}

type Row = { id?: unknown; attributes?: Record<string, any> };

const ms = (x: unknown): number | null => {
  const t = typeof x === 'string' ? Date.parse(x) : NaN;
  return Number.isFinite(t) ? t : null;
};

/** Ids compared as code units, like sortedIds in projectAmend. */
const sortIds = (xs: Iterable<string>): string[] => [...xs].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

export function membersFromProject(projectBody: unknown): string[] {
  const rel = (projectBody as { data?: Row })?.data?.attributes?.user_1s;
  return Array.isArray(rel?.data) ? rel.data.map((u: Row) => u?.id).filter((x: unknown) => x != null).map(String) : [];
}

export function maturedSplitsFromRest(splitsBody: unknown, members: string[]): MaturedSplit[] {
  const rows = (splitsBody as { data?: unknown })?.data;
  if (!Array.isArray(rows)) return [];

  const out: MaturedSplit[] = [];
  for (const row of rows as Row[]) {
    const a = row?.attributes;
    if (row?.id == null || !a) continue;

    const vots: any[] = Array.isArray(a.vots) ? a.vots : [];
    let closingRound = 0;
    for (const v of vots) if (typeof v?.order === 'number' && v.order > closingRound) closingRound = v.order;
    const yes = new Set<string>();
    for (const v of vots) {
      const order = typeof v?.order === 'number' ? v.order : 0;
      const voter = v?.users_permissions_user?.data?.id ?? v?.ide;
      if (order === closingRound && v?.what === true && voter != null) yes.add(String(voter));
    }
    const allYes = members.length > 0 && members.every((m) => yes.has(m));

    const halukas: Row[] = Array.isArray(a.halukas?.data) ? a.halukas.data : [];
    const halukaIds = sortIds(
      halukas.filter((h) => h?.id != null && h.attributes?.ushar === true).map((h) => String(h.id))
    );

    out.push({
      tosplitId: String(row.id),
      halukaIds,
      maturedBy: allYes ? 'vote' : 'silence',
      closingRound,
      roundStart: ms(a.createdAt),
      maturedAt: ms(a.updatedAt),
      expectedEnd: ms(a.timegrama?.data?.attributes?.date),
      counted: sortIds(yes)
    });
  }
  return out;
}
