import { vocabFor } from '$lib/server/translation/vocabMap.js';
import { sendToSer } from '$lib/send/sendToSer.js';
import { computeCoverage } from '$lib/revenue/computeCoverage';
import { strapiClient } from '$lib/server/actions/index.js';
import { coverTotals } from '$lib/server/haluka/coverFirst';
import { runAs } from '$lib/server/haluka/splitSchedule';
import { readRikmaIdentity } from '$lib/server/rikmaPublic/loadRikmaPage.js';
import { rtKey } from '$lib/realtime/scopes.js';
import { nameFieldsOf } from '$lib/translation/displayName.js';

/**
 * Public support / home page (PLAN_VOLUNTEER_RIKMA §3).
 *
 * The coverage math runs here, server-side, and only its aggregates travel to
 * the client — raw sales / halukas / finished-mission rows never leave the
 * server, so the public page can be shared freely (an amuta's homepage)
 * without exposing per-member money data.
 *
 * The page is gated by `project.supportPage` (§7): `off` (or null-legacy) is
 * unpublished, `members` is for identified site users, `public` is for anyone.
 * A rikma member always sees it (to preview / toggle), with a banner noting the
 * live gate.
 */
async function fetchSupportData(projectId, tok, fetch) {
  const isSer = tok === false;
  try {
    const data = await sendToSer(
      { id: projectId },
      '213publicSupportPage',
      null,
      null,
      isSer,
      fetch
    );
    return data?.data?.project?.data ?? null;
  } catch (error) {
    console.error('Error fetching support page data:', error);
    return null;
  }
}

export const load = async ({ locals, params, fetch, depends }) => {
  depends(rtKey(`project:${params.id}`));
  const projectId = params.id;
  const tok = locals.tok;
  const uid = locals.uid ? String(locals.uid) : null;
  const isRegisteredUser = tok !== false;
  depends(`project-support:${projectId}`);

  const [projectData, identity] = await Promise.all([
    fetchSupportData(projectId, tok, fetch),
    // The rikma's look (PLAN_RIKMA_SUBDOMAINS S1) colours this page too.
    readRikmaIdentity(projectId).catch(() => ({ look: null }))
  ]);
  const look = identity.look ?? null;

  const attrs = projectData?.attributes;
  const gate = attrs?.supportPage ?? 'off';
  const memberIds = (attrs?.user_1s?.data ?? []).map((m) => String(m.id));
  const isMember = uid ? memberIds.includes(uid) : false;

  // Gate: members always see it (preview/toggle); visitors per supportPage.
  const canView =
    isMember ||
    gate === 'public' ||
    (gate === 'members' && isRegisteredUser);

  if (!projectData || !attrs) {
    return { projectId, lang: locals.lang, isRegisteredUser, gate, isMember, available: false, projectData: null, coverage: null, look };
  }

  if (!canView) {
    // Don't ship the full project payload to someone who may not view it —
    // just enough for a friendly "not available" screen + login prompt.
    return {
      projectId,
      lang: locals.lang,
      isRegisteredUser,
      gate,
      isMember: false,
      available: false,
      projectData: {
        id: projectData.id,
        attributes: {
          projectName: attrs.projectName,
          profilePic: attrs.profilePic ?? null
        }
      },
      coverage: null,
      look
    };
  }

  const splits = await coverTotals(runAs(strapiClient, fetch), projectId).catch((e) => {
    console.error(`[support] what the splits of rikma ${projectId} covered was not read:`, e);
    return null;
  });
  const coverage = computeCoverage({
    splits,
    finishedMissions: (attrs.finnished_missions?.data ?? []).map(
      (d) => d.attributes ?? {}
    ),
    sales: (attrs.sales?.data ?? []).map((d) => ({
      in: d.attributes?.in,
      note: d.attributes?.note,
      holderStatus: d.attributes?.holderStatus,
      date: d.attributes?.date,
      hasProduct: Boolean(d.attributes?.matanot?.data)
    })),
    halukas: (attrs.halukas?.data ?? []).map((d) => d.attributes ?? {}),
    openMissions: (attrs.open_missions?.data ?? []).map((d) => ({
      id: d.id,
      name: d.attributes?.name,
      noofhours: d.attributes?.noofhours,
      perhour: d.attributes?.perhour,
      assigned: (d.attributes?.users?.data ?? []).length > 0
    }))
  });

  // Which missions ask for a subsistence stipend and still have no funder — the
  // one need on this page that money alone does not answer: somebody has to
  // carry the person doing the work (PLAN_STIPEND §13).
  const stipendMissions = (attrs.open_missions?.data ?? [])
    .filter((d) => Number(d.attributes?.stipendRate) > 0)
    .map((d) => ({
      id: String(d.id),
      stipendRate: Number(d.attributes.stipendRate),
      hasFunder: Boolean(d.attributes?.stipendFunder?.data)
    }));

  // The aggregates above are all the page needs — drop the raw money rows
  // so they never reach the (public) client.
  delete attrs.finnished_missions;
  delete attrs.sales;
  delete attrs.halukas;

  // The member list, trimmed to what the donation dialog needs (id + name).
  const members = (attrs.user_1s?.data ?? []).map((m) => ({
    id: String(m.id),
    ...nameFieldsOf(m.attributes), username: m.attributes?.username ?? ''
  }));

  return {
    projectId,
    lang: locals.lang,
    isRegisteredUser,
    uid,
    gate,
    isMember,
    available: true,
    members,
    projectData,
    // Values and skills in the reader's language, for the first render.
    vocab: await vocabFor({ source: [attrs.vallues, attrs.open_missions] }, locals.lang, fetch),
    coverage,
    stipendMissions,
    look
  };
};
