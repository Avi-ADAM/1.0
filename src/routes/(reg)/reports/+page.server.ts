import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { strapiClient } from '$lib/server/actions/index.js';
import { mayHandleReports } from '$lib/server/report/access';
import { listCases, openedByScan, waitsForPerson } from '$lib/server/report/content';
import { contentReportsOpen } from '$lib/server/report/open';

export const load: PageServerLoad = async ({ locals, cookies, fetch }) => {
  if (!(await mayHandleReports(locals.uid ? String(locals.uid) : null, cookies.get('jwt'), fetch, strapiClient))) error(404, 'Not found');
  const run = (qid: string, vars: Record<string, unknown>) => strapiClient.execute(qid, vars, undefined, fetch);
  const [res, cases] = await Promise.all([run('siteReportsList', { limit: 100 }), contentReportsOpen() ? listCases(run) : []]);
  // What waits for somebody first, and in it what cannot wait.
  const rank = (c: (typeof cases)[number]['attributes']) =>
    (c.status === 'closed' ? 4 : c.status === 'talking' ? 2 : 0) + (c.reason === 'danger' || c.reason === 'private' || waitsForPerson(c) ? 0 : 1);
  return {
    cases: cases
      .map(({ id, attributes: c }) => ({
        id,
        rank: rank(c),
        type: c.itemType,
        name: c.copy?.name || c.words?.slice(0, 160) || c.itemId,
        reason: c.reason,
        status: c.status,
        outcome: c.outcome ?? null,
        held: c.held === true,
        waits: waitsForPerson(c),
        scan: openedByScan(c),
        at: c.createdAt ?? ''
      }))
      .sort((a, b) => a.rank - b.rank),
    reports: (res?.data?.siteReports?.data ?? []).map((r: any) => ({
      id: String(r.id),
      type: String(r.attributes?.type ?? 'contact'),
      status: String(r.attributes?.status ?? 'new'),
      text: String(r.attributes?.description ?? '').slice(0, 160),
      page: r.attributes?.page ? String(r.attributes.page) : '',
      at: String(r.attributes?.createdAt ?? '')
    }))
  };
};
