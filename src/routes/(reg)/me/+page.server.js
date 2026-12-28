import { redirect } from '@sveltejs/kit';
import { sendViaProxy } from '$lib/server/sendViaProxy.js';
import { ssrApiBase } from '$lib/server/ssrApiBase.js';
import { sendToSer } from '$lib/send/sendToSer.js';
import { summarizeRatsonNodes, withNoticeUpdates } from '$lib/concierge/summary.js';
import { loadWishNotices } from '$lib/server/concierge/notices';
import { rtKey } from '$lib/realtime/scopes.js';
import { loadProductDraftPage } from '$lib/server/prefill/productDraftPage';
import { localizeVocabRows, vocabFor } from '$lib/server/translation/vocabMap.js';

const DEFAULT_PIC =
  'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png';

/** The member's own skills, roles, values and work-ways, named in the language they read. */
const VOCAB_FIELDS = {
  skills: 'skillName',
  tafkidims: 'roleDescription',
  vallues: 'valueName',
  work_ways: 'workWayName'
};

/**
 * Build the (transformed) avatar url + the plain small url used for the uPic
 * store, mirroring the original client logic.
 */
function buildPics(profilePic) {
  const pic = profilePic?.data?.attributes;
  if (!pic) return { picLink: DEFAULT_PIC, avatarSmall: '' };

  const small = pic.formats?.small?.url || pic.url;
  // Cloudinary face-thumb transform, inserted after the upload segment
  const transform = '/ar_1.0,c_thumb,g_face,w_0.6,z_0.7/r_max';
  const picLink = [small.slice(0, 48), transform, small.slice(48)].join('');
  return { picLink, avatarSmall: small };
}

export async function load({ locals, fetch, depends, url }) {
  depends(rtKey('user:*'));
  // Lets socket notifications / actions refresh just this page via
  // invalidate('app:meProfile') instead of a full reload.
  depends('app:meProfile');

  const tok = locals.tok;
  const uid = locals.uid;
  const lang = locals.lang || 'he';

  // No valid session → straight to login (server-side, JWT never leaves cookie)
  if (!tok || !uid) {
    throw redirect(303, '/login');
  }

  // A product an agent prepared, waiting for the member's approval.
  const productDraftPromise =
    url.searchParams.get('action') === 'createproduct'
      ? loadProductDraftPage(url.searchParams.get('draft') ?? '', String(uid), fetch)
      : null;

  // The concierge summary (drafts / on order / updates) rides alongside the
  // profile, not after it — and never fails the page: null just hides the
  // badge. See $lib/concierge/summary.js.
  const noticesPromise = loadWishNotices(uid, fetch);
  const conciergePromise = sendToSer(
    { uid: String(uid) },
    '106listMyRatsons',
    0,
    0,
    false,
    fetch
  )
    .then((res) => summarizeRatsonNodes(res?.data?.ratsons?.data ?? []))
    .catch((e) => {
      console.warn('me: concierge summary failed', e);
      return null;
    })
    // "Updates" counted as the bell counts them — whose move it is, not every
    // open proposal (PLAN_SMART_NOTICES). Notices that fail keep the old count.
    .then(async (summary) => withNoticeUpdates(summary, await noticesPromise));

  try {
    const [data, concierge, productDraft] = await Promise.all([
      sendViaProxy(fetch, 'meProfile', { uid: String(uid) }),
      conciergePromise,
      productDraftPromise
    ]);

    const userData = data?.usersPermissionsUser?.data;
    if (!userData || !userData.attributes) {
      // Token rejected / user gone → login
      throw redirect(303, '/login');
    }

    const meData = userData.attributes;

    await Promise.all(
      Object.entries(VOCAB_FIELDS).map(async ([key, field]) => {
        if (meData[key]?.data) meData[key].data = await localizeVocabRows(meData[key].data, field, lang, fetch);
      })
    );

    // Their resources carry the names of catalog templates; the rest is their own words.
    const vocab = await vocabFor({ names: (meData.sps?.data ?? []).map((s) => s.attributes?.name ?? '') }, lang, fetch);

    // selected2 scratch arrays the Edit component expects
    for (const key of ['skills', 'tafkidims', 'sps', 'vallues', 'work_ways']) {
      if (meData[key]?.data && meData[key].data.selected2 === undefined) {
        meData[key].data.selected2 = [];
      }
    }

    const { picLink, avatarSmall } = buildPics(meData.profilePic);

    return {
      tok: true,
      uid,
      lang,
      meData,
      vocab,
      picLink,
      avatarSmall,
      total: meData.hervachti ?? 0,
      showGuide: meData.profilManualAlready !== true,
      concierge,
      productDraft,
      // The GitHub connect flow runs on the API host (settings page card).
      githubConnectBase: ssrApiBase(),
      business: locals.theme === 'business',
      loadError: false
    };
  } catch (e) {
    // Re-throw SvelteKit redirects untouched
    if (e && typeof e === 'object' && 'status' in e && 'location' in e) throw e;

    // Network / parse failure: keep the user on the page so the client can
    // show the last-good (cached) data with an offline banner.
    console.error('me load error', e);
    return {
      tok: true,
      uid,
      lang,
      meData: null,
      picLink: DEFAULT_PIC,
      avatarSmall: '',
      total: 0,
      showGuide: false,
      concierge: null,
      productDraft: null,
      business: locals.theme === 'business',
      loadError: true
    };
  }
}
