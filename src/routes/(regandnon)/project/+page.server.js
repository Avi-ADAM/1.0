import { sendToSer } from '$lib/send/sendToSer.js';
import { projectListing } from '$lib/server/discovery/listings.js';
import { translateSurface, projectCardGroups } from '$lib/server/translation/surfaces.js';
import { rtKey } from '$lib/realtime/scopes.js';

// Public projects directory — same anonymous/service-token split as the other
// (regandnon) discovery pages (see the note in demand/+page.server.ts).
export const load = async ({ locals, fetch, cookies, depends }) => {
  depends(rtKey('project:*'));
  const isReg = !!/** @type {any} */ (locals)?.uid;

  let projects = [];
  try {
    const res = await sendToSer({}, '281discoverProjects', 0, 0, !isReg, fetch);
    projects = projectListing(res?.data?.projects?.data);
  } catch (error) {
    console.error('Error loading projects directory:', error);
  }

  // UGC translation (PLAN_UGC_TRANSLATION §7.1): the rikma's name and the card's
  // excerpt of its public description. One extra query at most, no LLM call.
  const { translations, pending } = await translateSurface(
    'projectDirectory',
    projectCardGroups(projects),
    /** @type {any} */ (locals)?.lang,
    fetch,
    cookies.get('autoTranslate')
  );

  return {
    isLoggedIn: isReg,
    projects,
    translations,
    pending
  };
};
