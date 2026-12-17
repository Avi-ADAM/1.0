/**
 * A member's own AI provider key for the site chat
 * (docs/inprogress/PLAN_OWN_AI_KEY.md): what both the browser and the server
 * need to know about it. No secrets and no server imports here.
 */

export const OWN_KEY_PROVIDERS = ['openai', 'anthropic', 'google'] as const;
export type OwnKeyProvider = (typeof OWN_KEY_PROVIDERS)[number];

export const isOwnKeyProvider = (v: unknown): v is OwnKeyProvider =>
  typeof v === 'string' && (OWN_KEY_PROVIDERS as readonly string[]).includes(v);

/** Brand names, the same in every language, and where a member makes a key. */
export const OWN_KEY_PROVIDER_INFO: Record<OwnKeyProvider, { name: string; keysUrl: string }> = {
  openai: { name: 'OpenAI', keysUrl: 'https://platform.openai.com/api-keys' },
  anthropic: { name: 'Anthropic (Claude)', keysUrl: 'https://console.anthropic.com/settings/keys' },
  google: { name: 'Google Gemini', keysUrl: 'https://aistudio.google.com/apikey' }
};

/**
 * Why a member's key did not answer. Each has its sentence in
 * `bot.ownKey.fail.<code>`; the provider's own error text is never shown or
 * logged, because some providers quote part of the key back in it.
 */
export const OWN_KEY_FAILURES = [
  'invalidKey',
  'noCredit',
  'notAllowed',
  'rateLimited',
  'modelUnavailable',
  'providerDown',
  'rejected',
  'unreadable'
] as const;
export type OwnKeyFailure = (typeof OWN_KEY_FAILURES)[number];

/** Who answers the chat, as the browser is told. Never any part of a key. */
export interface ChatAiSource {
  source: 'platform' | 'own';
  /** The provider's name; null when the site's models answer and it is not known yet which. */
  provider: string | null;
}

/**
 * The provider a key visibly belongs to, or null when its shape says nothing.
 * Used to refuse a key pasted under the wrong provider before it is sent there.
 */
export function providerOfKey(key: string): OwnKeyProvider | null {
  if (key.startsWith('sk-ant-')) return 'anthropic';
  if (key.startsWith('AIza')) return 'google';
  if (key.startsWith('sk-')) return 'openai';
  return null;
}
