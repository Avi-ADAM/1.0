import { sendToSer } from '$lib/send/sendToSer.js';
import { resourceListing } from '$lib/server/discovery/listings.js';
import { normalizeOpenMashaabim } from '$lib/server/map/normalizeMapItems.js';
import { translateSurface, resourceCardGroups } from '$lib/server/translation/surfaces.js';
import { rtKey } from '$lib/realtime/scopes.js';

// Public requested-resources directory — same anonymous/service-token split as
// the other (regandnon) discovery pages (see demand/+page.server.ts). QID 284
// is a field superset of the map qid, so one query feeds cards + map items.
export const load = async ({ locals, fetch, cookies, depends }) => {
  depends(rtKey('resource:*'));
  const isReg = !!/** @type {any} */ (locals)?.uid;

  let resources = [];
  let mapItems = [];
  try {
    const res = await sendToSer({}, '284discoverResources', 0, 0, !isReg, fetch);
    const listing = resourceListing(res?.data?.openMashaabims?.data);
    const nodes = listing.nodes;
    resources = listing.resources;
    mapItems = nodes.map(normalizeOpenMashaabim).filter((r) => r !== null);
  } catch (error) {
    console.error('Error loading resources directory:', error);
  }

  // UGC translation (PLAN_UGC_TRANSLATION §7.1) — the same contract as
  // /availableMission: at most one extra query, only when `TRANSLATE_SURFACES`
  // names this page, never an LLM call, and a miss renders the author's words.
  const { translations, pending } = await translateSurface(
    'availableResource',
    resourceCardGroups(resources),
    /** @type {any} */ (locals)?.lang,
    fetch,
    cookies.get('autoTranslate')
  );

  return {
    isLoggedIn: isReg,
    resources,
    mapItems,
    translations,
    pending
  };
};
