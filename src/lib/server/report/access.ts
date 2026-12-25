/**
 * Who may read reports: members of the central rikma, narrowed by REPORT_HANDLER_IDS when it
 * is set (PLAN_REPORTS §6.3, D-R2). It can never widen it. Same check as the growth desk's.
 */
import { env } from '$env/dynamic/private';
import { DEFAULT_CENTRAL_PROJECT_ID } from '$lib/server/siteReport';

type Execute = (qid: string, vars: Record<string, unknown>, jwt: string | undefined, fetchFn: any) => Promise<any>;

export async function mayHandleReports(
  userId: string | null | undefined,
  jwt: string | null | undefined,
  fetchFn: typeof fetch,
  strapi: { execute: Execute }
): Promise<boolean> {
  if (!userId || !jwt) return false;
  const named = String(env.REPORT_HANDLER_IDS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (named.length && !named.includes(String(userId))) return false;
  const projectId = String(env.SITE_REPORT_PROJECT_ID || DEFAULT_CENTRAL_PROJECT_ID);
  try {
    const res = await strapi.execute('65checkProjectMembership', { uid: String(userId), projectId }, jwt, fetchFn);
    return (res?.data?.usersPermissionsUser?.data?.attributes?.projects_1s?.data ?? []).length > 0;
  } catch (e) {
    console.error('[report] access check failed:', e);
    return false;
  }
}
