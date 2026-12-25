import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { log } from '$lib/server/log.js';
import { strapiClient } from '$lib/server/actions/index.js';
import { mayHandleReports } from '$lib/server/report/access';
import { withServerLines, type ReportRow } from '$lib/server/report/upkeep';

export const load: PageServerLoad = async ({ params, locals, cookies, fetch }) => {
  const uid = locals.uid ? String(locals.uid) : null;
  if (!/^\d{1,9}$/.test(params.id)) error(404, 'Not found');
  if (!(await mayHandleReports(uid, cookies.get('jwt'), fetch, strapiClient))) error(404, 'Not found');

  const run = (qid: string, vars: Record<string, unknown>) => strapiClient.execute(qid, vars, undefined, fetch);
  const row = (await run('siteReportFull', { id: params.id }))?.data?.siteReport?.data as (ReportRow & { attributes: Record<string, any> }) | null;
  if (!row) error(404, 'Not found');
  // Who read a report, and when, is itself kept.
  log.info('report opened', { reportId: params.id, userId: uid });

  const a = row.attributes;
  return {
    report: {
      id: String(row.id),
      type: String(a.type ?? 'contact'),
      status: String(a.status ?? 'new'),
      text: String(a.description ?? ''),
      page: a.page ? String(a.page) : '',
      lang: a.lang ? String(a.lang) : '',
      userId: a.userId ? String(a.userId) : '',
      email: a.userEmail ? String(a.userEmail) : '',
      at: String(a.createdAt ?? ''),
      until: a.contextUntil ? String(a.contextUntil) : ''
    },
    context: await withServerLines(row, run)
  };
};
