/**
 * For whoever writes a plugin (docs/HOWTO_ADD_PLUGIN.md). The way in is code in
 * this repo; the form below it is for a tool that must run on its own address
 * (docs/inprogress/PLAN_PLUGINS.md, "The catalog"), with what the signed-in
 * developer registered and where it stands.
 */
import type { PageServerLoad } from './$types';
import { sendToSer } from '$lib/send/sendToSer.js';
import { catalogFromRow } from '$lib/plugins/catalog';
import { catalogRikma, readCatalog } from '$lib/server/plugins/catalog';

export const load: PageServerLoad = async ({ fetch, parent }) => {
  const { uid } = await parent();
  const run = (qid: string, vars: Record<string, unknown>) => sendToSer(vars, qid, 0, 0, true, fetch);

  const [catalog, mineRes] = await Promise.all([
    readCatalog(run),
    uid ? run('pluginCatalogOfUser', { uid: String(uid) }).catch(() => null) : Promise.resolve(null)
  ]);
  const mineRows = mineRes?.data?.plugins?.data;
  const mine = Array.isArray(mineRows)
    ? mineRows.flatMap((r: any) => {
        const p = catalogFromRow(r);
        return p ? [{ key: p.key, name: p.name, page: p.page, state: p.state }] : [];
      })
    : [];

  // Before 1.0b has the collection the read is refused; the page says so instead of failing on "send".
  return { available: catalog !== null, mine, catalogRikma: catalogRikma() };
};
