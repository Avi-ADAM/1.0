import { redirect } from '@sveltejs/kit';
import { sendViaProxy } from '$lib/server/sendViaProxy.js';
import { ssrApiBase } from '$lib/server/ssrApiBase.js';
import { sendToSer } from '$lib/send/sendToSer.js';
import { summarizeRatsonNodes, withNoticeUpdates } from '$lib/concierge/summary.js';
import { loadWishNotices } from '$lib/server/concierge/notices';
import { rtKey } from '$lib/realtime/scopes.js';
import { loadProductDraftPage } from '$lib/server/prefill/productDraftPage';

const DEFAULT_PIC =
  'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png';

/**
 * Flatten Strapi localizations for he: when an item has a he localization,
 * surface its localized field value onto the base attribute (matches the old
 * client-side behaviour that the page used to do inline).
 */
function localizeList(list, field) {
  const items = list?.data ?? [];
  for (const item of items) {
    const loc = item?.attributes?.localizations?.data;
    if (loc && loc.length > 0 && loc[0]?.attributes?.[field] != null) {
      item.attributes[field] = loc[0].attributes[field];
    }
  }
}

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

    // Localize he variants (always fetched; flattened only for he)
    if (lang === 'he') {
      localizeList(meData.skills, 'skillName');
      localizeList(meData.tafkidims, 'roleDescription');
      localizeList(meData.vallues, 'valueName');
      localizeList(meData.work_ways, 'workWayName');
    }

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
