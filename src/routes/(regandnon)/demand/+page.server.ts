import { loadDiscoveryMapData } from '$lib/server/map/loadMapData.js';
import { translateSurface, demandMapGroups } from '$lib/server/translation/surfaces.js';
import { vocabFor } from '$lib/server/translation/vocabMap.js';
import type { PageServerLoad } from './$types';
import { rtKey } from '$lib/realtime/scopes.js';

export const load: PageServerLoad = async ({ locals, fetch, cookies, depends }) => {
  depends(rtKey('mission:*'));
  depends(rtKey('resource:*'));
  // Public page: anonymous visitors have no JWT cookie, so — like the other
  // (regandnon) pages (e.g. availableMission) — anonymous reads go through the
  // service token (isSer = !isReg). This uses the internal-secret-authenticated
  // proxy, so these vetted read-only qids never depend on Strapi *Public* role
  // permissions. Logged-in users read with their own JWT (find permission).
  const isReg = !!(locals as any)?.uid;

  const mapData = await loadDiscoveryMapData(fetch, !isReg);

  // UGC translation (PLAN_UGC_TRANSLATION §17.4): every item's title and the
  // rikma name badge, exactly as the list and the pin card render them.
  const { translations, pending } = await translateSurface(
    'demandMap',
    demandMapGroups(mapData),
    (locals as any)?.lang,
    fetch,
    cookies.get('autoTranslate')
  );

  // The skill badges of the missions.
  const vocab = await vocabFor(
    { names: mapData.missions.flatMap((m) => (m.meta?.skills as string[] | undefined) ?? []) },
    (locals as any)?.lang,
    fetch
  );

  return {
    vocab,
    isLoggedIn: isReg,
    mapData,
    translations,
    pending
  };
};
