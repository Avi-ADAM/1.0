import { sendToSer } from '$lib/send/sendToSer.js';
import { vocabFor } from '$lib/server/translation/vocabMap.js';
import { isHeld, withoutHeld } from '$lib/server/discovery/held.js';
import { rtKey } from '$lib/realtime/scopes.js';


async function awaitapi(userId, lang, tok, fetch) {
  const isSer = tok === false;
  let userData = null;
  try {
    const data = await sendToSer({ id: userId }, '52GetUserById', null, null, isSer, fetch);
    console.log(data);
    if (data.data.usersPermissionsUser.data != null) {
      let datar = data.data.usersPermissionsUser.data;
      userData = datar;
      console.log(userData);
    }
  } catch (error) {
    console.error("Error fetching user data:", error);
    userData = null;
  }
  return userData;
}

// Public storefront (PLAN_USER_OFFERINGS §4.5 / M7): the user's
// customer-facing offerings — products, resources offered for sale, and
// priced mission offers. Non-fatal: the page renders without it.
async function fetchStorefront(userId, viewer, fetch) {
  // Always read via the service token: this is public storefront data, and
  // logged-in viewers' JWTs may lack find permission on newer collections.
  try {
    const res = await sendToSer({ uid: String(userId) }, '268getUserStorefront', null, null, true, fetch);
    const d = res?.data ?? {};
    // Whoever owns it still sees what is hidden from the others.
    const shown = (/** @type {string} */ type, /** @type {any[]} */ list) => (String(viewer) === String(userId) ? list : withoutHeld(type, list));
    return {
      resources: shown('sp', d.sps?.data ?? []).filter(
        (s) =>
          s.attributes?.matanot?.data &&
          !s.attributes.matanot.data.attributes?.archived &&
          !isHeld('matanot', s.attributes.matanot.data.id)
      ),
      missionOffers: shown('missionOffer', d.missionOffers?.data ?? []),
      products: withoutHeld('matanot', /** @type {any[]} */ (d.matanots?.data ?? [])).filter((m) => !m.attributes?.sp?.data),
      // What the rikmas they are a member of sell — a member is their
      // rikmas' storefront too, not only their own.
      rikmaProducts: withoutHeld('matanot', /** @type {any[]} */ (d.rikmaProducts?.data ?? []))
    };
  } catch (e) {
    console.warn('storefront load failed (non-fatal):', e);
    return { resources: [], missionOffers: [], products: [], rikmaProducts: [] };
  }
}

export const load = async ({ locals, params, fetch, depends }) => {
  depends(rtKey(`user:${params.id}`));
  const userId = params.id;
  const lang = locals.lang;
  const tok = locals.tok;
  const uid = locals.uid;

  let isRegisteredUser = tok != false;
  const userData = await awaitapi(userId, lang, tok, fetch);
  const sps = userData?.attributes?.sps;
  if (sps?.data && String(uid) !== String(userId)) sps.data = withoutHeld('sp', sps.data);
  return {
    userId,
    lang,
    tok: tok == false ? false : true,
    userData,
    // Skills, roles, values and work-ways in the reader's language, for the first render.
    // Their resources carry the names of catalog templates.
    vocab: await vocabFor(
      { source: userData, names: (userData?.attributes?.sps?.data ?? []).map((s) => s.attributes?.name ?? '') },
      lang, fetch),
    isRegisteredUser,
    storefront: await fetchStorefront(userId, uid, fetch),
  };
};
