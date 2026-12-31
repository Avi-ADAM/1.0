import { get } from 'svelte/store';
import { sendToSer } from '$lib/send/sendToSer.js';
import { uPic } from '$lib/stores/uPic.js';

/** Whose picture was already asked for. */
let asked = '';

/**
 * The member's own picture, for the few screens that show it and do not read the
 * profile themselves (the concierge's header, a payment card). It used to come
 * with the list of conversations, which no longer loads with every page.
 * A picture that could not be read leaves the initials: never an error.
 * @param {string | number | null | undefined} uid
 */
export async function loadMyPic(uid) {
  if (!uid || asked === String(uid) || get(uPic)) return;
  asked = String(uid);
  try {
    const res = await sendToSer({ id: String(uid) }, '52GetUserById', 0, 0, false, fetch, { silent: true });
    const pic = res?.data?.usersPermissionsUser?.data?.attributes?.profilePic?.data?.attributes;
    if (pic && !get(uPic)) uPic.set(pic.formats?.small?.url || pic.formats?.thumbnail?.url || pic.url);
  } catch {
    asked = '';
  }
}
