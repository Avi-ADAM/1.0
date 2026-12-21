/**
 * The shared plugin catalog, for whoever builds a plugin
 * (docs/inprogress/PLAN_PLUGINS.md, "The catalog"): what is listed, what the
 * signed-in developer registered and where it stands, and the form to register
 * a new one. Registering runs `registerCatalogPlugin`; adding a plugin to a
 * rikma is done from that rikma's tools screen.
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
  const listed = (catalog ?? [])
    .filter((c) => c.state === 'active')
    .map(({ key, name, description, page, icon, source }) => ({ key, name, description, page, icon, source }));

  // Before 1.0b has the collection the read is refused; the page says so instead of failing on "send".
  return { available: catalog !== null, listed, mine, catalogRikma: catalogRikma() };
};
