/**
 * Where a report is written (PLAN_REPORTS §7). Under the service token: a guest has none, and
 * no role may read the collection, since a report carries its sender's address.
 */
import { STRAPI_GRAPHQL } from '$lib/server/strapiUrl.js';
import type { ReportContext } from '$lib/report/context.js';
import { qids } from '../../../routes/api/send/qids.js';

/** D-R6. The report stays; what the browser and the server kept beside it does not. */
export const CONTEXT_DAYS = 90;

export type NewReport = {
  type: string;
  description: string;
  page: string | null;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  lang: string;
};

type Answer = { data?: { createSiteReport?: { data?: { id?: string | number } } }; errors?: { message?: string; extensions?: { code?: string } }[] };

export async function saveReport(
  report: NewReport,
  context: ReportContext | null,
  deps: { adminToken: string; fetch: typeof globalThis.fetch; now?: Date }
): Promise<number | null> {
  const now = deps.now ?? new Date();
  const run = async (qid: 'createSiteReport' | 'createSiteReportWithContext', more: Record<string, unknown>) => {
    const res = await deps.fetch(STRAPI_GRAPHQL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${deps.adminToken}` },
      body: JSON.stringify({ query: qids[qid], variables: { ...report, now: now.toISOString(), ...more } })
    });
    return (await res.json().catch(() => ({}))) as Answer;
  };

  let answer: Answer;
  if (context) {
    answer = await run('createSiteReportWithContext', {
      context,
      contextUntil: new Date(now.getTime() + CONTEXT_DAYS * 86_400_000).toISOString()
    });
    // A server whose schema has no such field yet refuses the text of the query itself, so
    // nothing was written, and what the person wrote still is.
    if (answer.errors?.some((e) => e.extensions?.code === 'GRAPHQL_VALIDATION_FAILED')) {
      console.warn('[report] the schema has no `context` yet; saved without it');
      answer = await run('createSiteReport', {});
    }
  } else answer = await run('createSiteReport', {});

  const id = answer.data?.createSiteReport?.data?.id;
  if (id == null) {
    console.warn('[report] not saved:', (answer.errors ?? []).map((e) => e.message).join('; ').slice(0, 200));
    return null;
  }
  return Number(id);
}
