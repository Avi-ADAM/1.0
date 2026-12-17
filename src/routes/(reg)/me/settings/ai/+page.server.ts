import { ownKeyView } from '$lib/server/ai/ownKey/service';

/**
 * The member's own AI key for the chat (docs/inprogress/PLAN_OWN_AI_KEY.md).
 * The identity is the signed session's, never a cookie value, and what leaves
 * the server is the provider and the last characters — never the key or its
 * sealed form.
 */
export async function load({ locals, depends }) {
  depends('app:ownAiKey');
  return { uid: locals.uid ? String(locals.uid) : '', ownKey: await ownKeyView(locals.uid || null) };
}
