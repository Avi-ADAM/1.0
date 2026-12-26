import { vocabFor } from '$lib/server/translation/vocabMap.js';
import { sendToSer } from '$lib/send/sendToSer.js';
import { joinBoard } from '$lib/server/discovery/joinBoard.js';
import { readRikmaIdentity } from '$lib/server/rikmaPublic/loadRikmaPage.js';
import { rtKey } from '$lib/realtime/scopes.js';
import { joinBoardGroups, translateSurface } from '$lib/server/translation/surfaces.js';

/**
 * Public join / self-nomination page (PLAN_SELF_NOMINATION §4, as a standalone
 * page rather than a modal). Reuses the public project query for identity,
 * values and members, and adds the open board — what the rikma is already
 * looking for — so a visitor can take an existing mission/resource instead of
 * only inventing an offer of their own.
 */
export const load = async ({ locals, params, fetch, depends, cookies }) => {
  depends(rtKey(`project:${params.id}`));
  const projectId = params.id;
  const tok = locals.tok;
  const isSer = tok === false;

  const [projectRes, boardRes, identityRes] = await Promise.allSettled([
    sendToSer({ id: projectId }, '49GetProjectById', null, null, isSer, fetch),
    sendToSer({ id: projectId }, '311projectOpenBoardPublic', null, null, isSer, fetch),
    readRikmaIdentity(projectId)
  ]);

  if (projectRes.status === 'rejected') {
    console.error('Error fetching project for join page:', projectRes.reason);
  }
  if (boardRes.status === 'rejected') {
    console.error('Error fetching open board for join page:', boardRes.reason);
  }

  const boardAttrs =
    boardRes.status === 'fulfilled'
      ? joinBoard(boardRes.value?.data?.project?.data?.attributes)
      : null;

  const projectAttrs =
    projectRes.status === 'fulfilled'
      ? (projectRes.value?.data?.project?.data?.attributes ?? null)
      : null;

  // The openings in the reader's language. The board's strings are the very ones
  // the public directories already keep in the cache, so nothing new is bought.
  const { translations, pending } = await translateSurface(
    'availableMission',
    joinBoardGroups(boardAttrs),
    locals.lang,
    fetch,
    cookies.get('autoTranslate')
  );

  // The support page exists only when the rikma has enabled it (`supportPage`
  // is 'members' or 'public'). Links to it are hidden when it is 'off' (or
  // absent for older records) so visitors never land on a blank page.
  const hasSupportPage =
    projectAttrs?.supportPage === 'members' || projectAttrs?.supportPage === 'public';

  return {
    projectId,
    lang: locals.lang,
    uid: locals.uid ?? null,
    isRegisteredUser: tok !== false,
    projectData:
      projectRes.status === 'fulfilled' ? (projectRes.value?.data?.project?.data ?? null) : null,
    // The board is a nice-to-have: an empty list must never keep the offer
    // form off the page.
    // Values and skills in the reader's language, for the first render.
    vocab: await vocabFor({ source: [projectAttrs?.vallues, boardAttrs?.open_missions] }, locals.lang, fetch),
    openMissions: boardAttrs?.open_missions?.data ?? [],
    openResources: boardAttrs?.open_mashaabims?.data ?? [],
    hasSupportPage,
    translations,
    pending,
    // The rikma's look (PLAN_RIKMA_SUBDOMAINS S1) colours this page too.
    look: identityRes.status === 'fulfilled' ? identityRes.value.look : null
  };
};
