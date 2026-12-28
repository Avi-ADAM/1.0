/**
 * Who may read reports (PLAN_REPORTS §6.3, D-R2): a member of the central rikma who has
 * finished at least one mission there and holds a share of it.
 *
 * The share is the one the split page shows (`memberShares`), not a second opinion of it.
 * Whatever could not be read is a no: a report may carry its sender's address.
 */
import { env } from '$env/dynamic/private';
import { DEFAULT_CENTRAL_PROJECT_ID } from '$lib/server/siteReport';
import { memberShares, type ShareUser } from '$lib/revenue/memberShares';

type Execute = (qid: string, vars: Record<string, unknown>, jwt: string | undefined, fetchFn: any) => Promise<any>;

/** Pure: the two payloads the split page is built from → the ids of who may. */
export function handlersOf(people: any, financials: any): string[] {
  const users: ShareUser[] = people?.data?.project?.data?.attributes?.user_1s?.data ?? [];
  const fin = financials?.data?.project?.data?.attributes ?? {};
  const missions: any[] = fin.finnished_missions?.data ?? [];
  const worked = new Set(
    missions
      .filter((m) => Number(m?.attributes?.noofhours) > 0)
      .map((m) => String(m.attributes.users_permissions_user?.data?.id ?? ''))
  );
  const { rows } = memberShares({
    users,
    fmiData: missions,
    rikmashes: fin.rikmashes?.data ?? [],
    stipendPayments: fin.stipend_payments?.data ?? []
  });
  return rows.filter((r) => r.p > 0 && worked.has(String(r.uid))).map((r) => String(r.uid));
}

/** Shares change when a mission is approved, not between two clicks. Membership is asked every time. */
const KEEP_MS = 5 * 60_000;
let known: { projectId: string; ids: string[]; until: number } | null = null;

/** Everyone who may, as the last check found them. Empty before `mayHandleReports` was asked. */
export const handlerIds = (): string[] => known?.ids ?? [];

/** Tests only. */
export function forgetHandlers(): void {
  known = null;
}

export async function mayHandleReports(
  userId: string | null | undefined,
  jwt: string | null | undefined,
  fetchFn: typeof fetch,
  strapi: { execute: Execute }
): Promise<boolean> {
  if (!userId || !jwt) return false;
  const projectId = String(env.SITE_REPORT_PROJECT_ID || DEFAULT_CENTRAL_PROJECT_ID);
  try {
    const res = await strapi.execute('65checkProjectMembership', { uid: String(userId), projectId }, jwt, fetchFn);
    if (!(res?.data?.usersPermissionsUser?.data?.attributes?.projects_1s?.data ?? []).length) return false;

    if (!known || known.projectId !== projectId || known.until <= Date.now()) {
      // As the site: what a member sees of the rikma is not the question here.
      const [people, financials] = await Promise.all([
        strapi.execute('getProjectPeopleAndRoles', { pid: projectId }, undefined, fetchFn),
        strapi.execute('getProjectFinancials', { pid: projectId }, undefined, fetchFn)
      ]);
      // No rikma in the answer is no answer: not kept, so the next visit asks again.
      if (!people?.data?.project?.data || !financials?.data?.project?.data) return false;
      known = { projectId, ids: handlersOf(people, financials), until: Date.now() + KEEP_MS };
    }
    return known.ids.includes(String(userId));
  } catch (e) {
    console.error('[report] access check failed:', e);
    return false;
  }
}
