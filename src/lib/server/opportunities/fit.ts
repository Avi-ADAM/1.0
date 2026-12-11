/**
 * The fit of a member's opportunities, kept on the rows themselves
 * (PLAN_DISCOVERY_NETWORK stage 3).
 *
 * Why not `match-suggestion`: an opportunity already belongs to exactly one
 * member, so a suggestion row would only duplicate it — and the heart reads
 * `match-suggestion` directly (qid 209), which knows missions and resources
 * only. The score, the words that made it, and the member's own "fits / doesn't
 * fit" sit on the opportunity.
 *
 * Scoring is cheap and pure, so it runs every time the box is read: the profile
 * may have changed since. Only a changed score is written back.
 */
import { scoreOpportunityFit, type FitProfile, type FitReasons } from '../../opportunities/fit';
import { COMPENSATIONS, type Compensation } from '../../opportunities/normalize';
import type { Exec } from './ingest';

const names = (rel: any, field: string): string[] =>
  (Array.isArray(rel?.data) ? rel.data : []).flatMap((d: any) => {
    const a = d?.attributes ?? {};
    const own = typeof a[field] === 'string' ? [a[field]] : [];
    const loc = (a.localizations?.data ?? []).map((l: any) => l?.attributes?.[field]).filter((v: any) => typeof v === 'string');
    return [...own, ...loc];
  });

export function shapeFitProfile(data: any): FitProfile | null {
  const u = data?.usersPermissionsUser?.data?.attributes;
  if (!u) return null;
  const pref = data?.discoveryPrefs?.data?.[0]?.attributes ?? {};
  const accept = Array.isArray(pref.compensationAccept)
    ? (pref.compensationAccept.filter((c: unknown) => (COMPENSATIONS as readonly unknown[]).includes(c)) as Compensation[])
    : [];
  return {
    skills: [...new Set([...names(u.skills, 'skillName'), ...names(u.tafkidims, 'roleDescription')])],
    brief: [pref.seeking, pref.offering].filter((s) => typeof s === 'string').join('\n'),
    accept
  };
}

/** The profile, or null when it cannot be read — the box still opens, unscored. */
export async function loadFitProfile(userId: string, exec: Exec): Promise<FitProfile | null> {
  try {
    return shapeFitProfile((await exec('opportunityFitProfile', { uid: String(userId) }))?.data);
  } catch (e) {
    console.warn('[opportunities] fit profile unavailable:', (e as Error)?.message);
    return null;
  }
}

export interface Scorable {
  title: string;
  summary: string;
  skills: string[];
  compensation: string;
  trust: string;
}

export function fitFields(item: Scorable, profile: FitProfile, now: number) {
  const f = scoreOpportunityFit(item, profile);
  return { fitScore: f.score, fitReasons: f.reasons, fitAt: new Date(now).toISOString() };
}

const sameReasons = (a: FitReasons | null, b: FitReasons) => JSON.stringify(a ?? null) === JSON.stringify(b);

/**
 * Score rows against the profile; write back the ones whose fit changed. A
 * changed fit drops the cached explanation, which was written for the old one.
 * Returns the rows with their current fit.
 */
export async function rescore<
  R extends Scorable & { id: string; fitScore: number | null; fit: FitReasons | null; reason: string | null }
>(rows: R[], profile: FitProfile, exec: Exec, now: number = Date.now()): Promise<R[]> {
  const out: R[] = [];
  for (const r of rows) {
    const f = scoreOpportunityFit(r, profile);
    if (r.fitScore === f.score && sameReasons(r.fit, f.reasons)) {
      out.push(r);
      continue;
    }
    const scoreMoved = r.fitScore !== f.score;
    try {
      await exec('opportunityUpdate', {
        id: r.id,
        data: {
          fitScore: f.score,
          fitReasons: f.reasons,
          fitAt: new Date(now).toISOString(),
          ...(scoreMoved ? { reasonText: null, reasonLang: null } : {})
        }
      });
    } catch (e) {
      // The page still shows the fresh fit; the row is rewritten on the next read.
      console.warn('[opportunities] fit write failed for', r.id, (e as Error)?.message);
    }
    out.push({ ...r, fitScore: f.score, fit: f.reasons, reason: scoreMoved ? null : r.reason });
  }
  return out;
}
