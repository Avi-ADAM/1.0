import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { strapiClient } from '$lib/server/actions/index.js';
import { mayHandleReports } from '$lib/server/report/access';

export const load: PageServerLoad = async ({ locals, cookies, fetch }) => {
  if (!(await mayHandleReports(locals.uid ? String(locals.uid) : null, cookies.get('jwt'), fetch, strapiClient))) error(404, 'Not found');
  const res = await strapiClient.execute('siteReportsList', { limit: 100 }, undefined, fetch);
  return {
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
