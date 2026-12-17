/**
 * Who answers the signed-in member's chat: the site's models, or the provider
 * whose key they connected (PLAN_OWN_AI_KEY). The chat shows it before the first
 * message. Never any part of the key — changing it is an action, not this.
 * A store that does not answer reads as `own` with no name: the chat would stop
 * rather than use the site's models, so it must not say they are answering.
 */
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { OWN_KEY_PROVIDER_INFO, type ChatAiSource } from '$lib/ai/ownKey';
import { ownKeyView } from '$lib/server/ai/ownKey/service';

export const GET: RequestHandler = async ({ locals }) => {
  const { enabled, key, known } = await ownKeyView(locals.uid ? String(locals.uid) : null);
  const ai: ChatAiSource | null = !enabled
    ? null
    : !known
      ? { source: 'own', provider: null }
      : key
        ? { source: 'own', provider: OWN_KEY_PROVIDER_INFO[key.provider].name }
        : { source: 'platform', provider: null };
  return json({ ai }, { headers: { 'cache-control': 'private, no-store' } });
};
