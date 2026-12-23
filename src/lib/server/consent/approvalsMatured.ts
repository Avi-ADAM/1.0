// F3 batch 2 (PLAN_S2_SUPPORTED_SERVER) — the finish/hours approvals
// (Finiapruval) of a rikma that already closed, for the client that signs
// them lazily.
//
// An approval closes in closeFiniapruval when every member signed the version
// on the table (its client signs mission.approve through the registry, A2
// batch 3), or when the rikma's restime ran out (the timegrama, which holds no
// member's key). The second kind leaves the chain with votes and no close.
// The first member's client that syncs reads this list and signs what is
// missing: consensus.timeout on the finiapruval (silence only) and, for a
// FINISH approval, mission.approve on the mission's stage. No amount — the
// balances decision of A2 holds here too.
//
// "Closed" in Strapi = `archived: true`. Hours held for a customer's
// signature stay unarchived (closeFiniapruval), so they are never listed.
// The round and kind rules are read from $lib/finiapruval, the same ones the
// action and the timegrama use.

import { allSigned, standingOrder, standingVotes, voterId } from '$lib/finiapruval/rounds';
import { isHoursApproval } from '$lib/finiapruval/kind';
import { resolveRate } from '$lib/timers/rate';

/** How many recent closed approvals one read covers. */
export const MATURED_APPROVALS_PAGE = 50;

export type MaturedApproval = {
  finiapruvalId: string;
  /** 'finish' closes the mission; 'hours' banks hours and leaves it running */
  kind: 'finish' | 'hours';
  /** the mesimabetahalich id — mission.approve's subject, as mission.complete */
  stageId: string | null;
  /** who did the work */
  payee: string | null;
  maturedBy: 'vote' | 'silence';
  /** the standing round when it closed */
  closingRound: number;
  /** ms — the approval's creation */
  roundStart: number | null;
  /** ms — when it was archived (updatedAt) */
  maturedAt: number | null;
  /** ms — the timegrama deadline silence matured it at */
  expectedEnd: number | null;
  /** members whose yes is on the standing round */
  counted: string[];
};

export function approvalsMaturedQuery(projectId: string): string {
  const q = [
    `filters[mesimabetahalich][project][id][$eq]=${projectId}`,
    'filters[archived][$eq]=true',
    'fields[0]=createdAt',
    'fields[1]=updatedAt',
    'fields[2]=isTimerSave',
    'fields[3]=iskvua',
    'fields[4]=month',
    'populate[timer][fields][0]=createdAt',
    'populate[timegrama][fields][0]=date',
    'populate[mesimabetahalich][fields][0]=createdAt',
    'populate[users_permissions_user][fields][0]=username',
    'populate[vots][populate][users_permissions_user][fields][0]=username',
    'sort[0]=updatedAt:desc',
    `pagination[pageSize]=${MATURED_APPROVALS_PAGE}`
  ];
  return `/api/finiapruvals?${q.join('&')}`;
}

type Row = { id?: unknown; attributes?: Record<string, any> };

const ms = (x: unknown): number | null => {
  const t = typeof x === 'string' ? Date.parse(x) : NaN;
  return Number.isFinite(t) ? t : null;
};

const relId = (rel: any): string | null => (rel?.data?.id != null ? String(rel.data.id) : null);

const sortIds = (xs: Iterable<string>): string[] => [...xs].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

export function maturedApprovalsFromRest(body: unknown, members: string[]): MaturedApproval[] {
  const rows = (body as { data?: unknown })?.data;
  if (!Array.isArray(rows)) return [];

  const out: MaturedApproval[] = [];
  for (const row of rows as Row[]) {
    const a = row?.attributes;
    if (row?.id == null || !a) continue;
    const vots = Array.isArray(a.vots) ? a.vots : [];
    const counted = new Set<string>();
    for (const v of standingVotes(vots)) {
      const who = voterId(v);
      if (v.what === true && who) counted.add(who);
    }
    out.push({
      finiapruvalId: String(row.id),
      kind: isHoursApproval(a) ? 'hours' : 'finish',
      stageId: relId(a.mesimabetahalich),
      payee: relId(a.users_permissions_user),
      maturedBy: members.length > 0 && allSigned(vots, members) ? 'vote' : 'silence',
      closingRound: standingOrder(vots),
      roundStart: ms(a.createdAt),
      maturedAt: ms(a.updatedAt),
      expectedEnd: ms(a.timegrama?.data?.attributes?.date),
      counted: sortIds(counted)
    });
  }
  return out;
}

/** Hours a member reported from outside the site: their own yes, which no device signed. */
export type ReportedHours = {
  finiapruvalId: string;
  reporter: string;
  recorded: { hours: number; perhour: number };
};

export function reportedHoursQuery(projectId: string, userId: string): string {
  const q = [
    `filters[mesimabetahalich][project][id][$eq]=${projectId}`,
    `filters[users_permissions_user][id][$eq]=${userId}`,
    'fields[0]=noofhours',
    'fields[1]=perhour',
    'fields[2]=archived',
    'populate[timer][fields][0]=rate',
    'populate[timegrama][fields][0]=date',
    'populate[mesimabetahalich][fields][0]=perhour',
    'populate[users_permissions_user][fields][0]=username',
    'populate[vots][populate][users_permissions_user][fields][0]=username',
    'sort[0]=createdAt:desc',
    `pagination[pageSize]=${MATURED_APPROVALS_PAGE}`
  ];
  return `/api/finiapruvals?${q.join('&')}`;
}

/**
 * The reports whose only vote is still the reporter's own yes, with the clock
 * running. Later the row may not say what was reported any more: a counter rewrites
 * `noofhours`, and so does a deal's ceiling when the approval closes.
 */
export function reportedHoursFromRest(body: unknown, now: number): ReportedHours[] {
  const rows = (body as { data?: unknown })?.data;
  if (!Array.isArray(rows)) return [];
  const out: ReportedHours[] = [];
  for (const row of rows as Row[]) {
    const a = row?.attributes;
    const reporter = relId(a?.users_permissions_user);
    if (row?.id == null || !a || !reporter) continue;
    const vots = Array.isArray(a.vots) ? a.vots : [];
    const deadline = ms(a.timegrama?.data?.attributes?.date);
    const own = vots.length === 1 && vots[0]?.what === true && !vots[0].order && voterId(vots[0]) === reporter;
    if (!own || a.archived === true || a.noofhours == null || deadline === null || deadline <= now) continue;
    const perhour = resolveRate(
      a.perhour,
      a.timer?.data?.attributes?.rate,
      a.mesimabetahalich?.data?.attributes?.perhour
    );
    out.push({
      finiapruvalId: String(row.id),
      reporter,
      recorded: { hours: Number(a.noofhours), perhour }
    });
  }
  return out;
}
