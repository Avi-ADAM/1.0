/**
 * "Your application got a yes — approved by silence on Thursday" — the brief's
 * line for the reader's own candidacies (PLAN_DAILY_DIGEST §4.7).
 *
 * The rest of the brief is about what waits *for* the reader. This is the one
 * piece of news that waits on nobody but the clock: a member of the rikma said
 * yes to the reader's application (a mission, a resource, a purchase), nobody
 * objected, and unless someone does, silence approves it at the deadline. A
 * newcomer who has just applied mostly has nothing else in the brief at all,
 * and this is exactly the line that tells them it is working.
 *
 * Reads `493digestBacked` / `494digestBackedFor` (running clocks on the
 * reader's asks, askms and purchase requests) and keeps only the backed ones,
 * by the same rule the clocks themselves apply:
 *  - ask / askm: some member other than the candidate said yes at the standing
 *    round (the latest negotiation round), and nobody said "not these terms"
 *    there. An assigned offer is left out — the assignee's silence is not a
 *    yes, so "approved by silence" would be false.
 *  - purchase: a member of the selling rikma said yes to the version on the
 *    table, nobody objected to it, and it has a price.
 *
 * Pure.
 */

export type BackedKind = 'ask' | 'askm' | 'product';

/** How many lines the brief carries; the rest is on the site. */
export const MAX_BACKED_ITEMS = 5;

export interface BackedItem {
  id: string;
  kind: BackedKind;
  title: string;
  projectId: string;
  projectName: string;
  /** When silence approves it (ISO). */
  deadline: string;
  url: string;
}

export interface BackedSummary {
  count: number;
  /** The nearest first. */
  items: BackedItem[];
}

export function emptyBackedSummary(): BackedSummary {
  return { count: 0, items: [] };
}

const idOf = (rel: any): string => {
  const id = rel?.data?.id ?? rel?.id ?? rel;
  return id == null || typeof id === 'object' ? '' : String(id);
};

interface Vote {
  what: boolean;
  order: number;
  userId: string;
}

function votesFrom(rows: any[]): Vote[] {
  return (rows ?? []).map((v: any) => {
    const a = v?.attributes ?? v ?? {};
    return {
      what: a.what === true,
      order: Number(a.order ?? 0),
      userId: idOf(a.users_permissions_user)
    };
  });
}

/**
 * A member's yes at the standing round, nobody's "no" there. `atOrAbove`:
 * candidacies count every vote at order ≥ L (computeNegoGate), purchases only
 * the round itself (silenceOutcome).
 */
export function isBacked(
  votes: Vote[],
  { round, memberIds, candidateId, atOrAbove }: { round: number; memberIds: string[]; candidateId: string; atOrAbove: boolean }
): boolean {
  const members = new Set(memberIds);
  const inRound = votes.filter((v) => (atOrAbove ? v.order >= round : v.order === round));
  if (inRound.some((v) => !v.what)) return false;
  return inRound.some((v) => v.what && v.userId !== candidateId && members.has(v.userId));
}

function memberIdsOf(attrs: any): string[] {
  return (attrs?.project?.data?.attributes?.user_1s?.data ?? []).map((m: any) => String(m.id));
}

function topOrder(list: any): number {
  return (list?.data ?? []).reduce((max: number, r: any) => Math.max(max, Number(r?.attributes?.ordern ?? 0)), 0);
}

export function processBacked(raw: any, uid: string, now: number = Date.now()): BackedSummary {
  const out = emptyBackedSummary();
  const rows = raw?.data?.backedClocks?.data ?? [];
  const me = String(uid);
  const seen = new Set<string>();

  for (const row of rows) {
    const t = row?.attributes ?? {};
    if (t.done === true) continue;
    const at = t.date ? new Date(t.date).getTime() : NaN;
    if (!Number.isFinite(at) || at <= now) continue;
    const deadline = new Date(at).toISOString();

    const ask = t.ask?.data;
    const askm = t.askm?.data;
    const pend = t.sheirutpend?.data;

    let item: BackedItem | null = null;

    if (ask) {
      const a = ask.attributes ?? {};
      const om = a.open_mission?.data?.attributes ?? {};
      if (a.archived === true || om.isRishon === true || idOf(a.users_permissions_user) !== me) continue;
      const backed = isBacked(votesFrom(a.vots), {
        round: topOrder(a.negopendmissions),
        memberIds: memberIdsOf(a),
        candidateId: me,
        atOrAbove: true
      });
      if (backed) {
        item = {
          id: String(ask.id),
          kind: 'ask',
          title: om.name ?? '',
          projectId: idOf(a.project),
          projectName: a.project?.data?.attributes?.projectName ?? '',
          deadline,
          url: '/lev'
        };
      }
    } else if (askm) {
      const a = askm.attributes ?? {};
      if (a.archived === true || idOf(a.users_permissions_user) !== me) continue;
      const backed = isBacked(votesFrom(a.vots), {
        round: topOrder(a.nego_mashes),
        memberIds: memberIdsOf(a),
        candidateId: me,
        atOrAbove: true
      });
      if (backed) {
        item = {
          id: String(askm.id),
          kind: 'askm',
          title: a.open_mashaabim?.data?.attributes?.name ?? '',
          projectId: idOf(a.project),
          projectName: a.project?.data?.attributes?.projectName ?? '',
          deadline,
          url: '/lev'
        };
      }
    } else if (pend) {
      const a = pend.attributes ?? {};
      if (a.archived === true || a.appruved === true || a.sheirut?.data || idOf(a.users_permissions_user) !== me) continue;
      const round = (a.sheirutnegos?.data ?? []).length;
      // An open price cannot be approved, by anyone or by silence.
      if (round === 0 && (a.price === null || a.price === undefined)) continue;
      const backed = isBacked(votesFrom(a.votes?.data), {
        round,
        memberIds: memberIdsOf(a),
        candidateId: me,
        atOrAbove: false
      });
      if (backed) {
        item = {
          id: String(pend.id),
          kind: 'product',
          title: a.matanots?.data?.[0]?.attributes?.name ?? '',
          projectId: idOf(a.project),
          projectName: a.project?.data?.attributes?.projectName ?? '',
          deadline,
          url: `/deals/request/${pend.id}`
        };
      }
    }

    if (!item) continue;
    const key = `${item.kind}:${item.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.items.push(item);
  }

  out.items.sort((x, y) => x.deadline.localeCompare(y.deadline));
  out.count = out.items.length;
  out.items = out.items.slice(0, MAX_BACKED_ITEMS);
  return out;
}
