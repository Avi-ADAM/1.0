// src/lib/server/oauth/staticClients.ts
//
// Clients we registered by hand. Most agents register themselves at
// /oauth/register and their client_id carries its own registration (clients.ts).
// A few — Meta's Muse — never call it and only offer a form with Client ID and
// Client Secret fields, so they need a fixed id a person can type.
//
// The secret comes from the environment and the client does not exist without
// it: an unset or short variable reads as "unknown client_id", never as a
// client that accepts anything.

import { env } from '$env/dynamic/private';

export type GrantType = 'authorization_code' | 'refresh_token';

export interface StaticClient {
  client_name: string;
  /** Compared as exact strings, and not added to the shared host allowlist. */
  redirect_uris: readonly string[];
  grant_types: readonly GrantType[];
  secret: string;
}

const MIN_SECRET_LENGTH = 32;

const DEFINITIONS: Record<string, Omit<StaticClient, 'secret'> & { secretEnv: string }> = {
  'meta-muse': {
    client_name: 'Meta Muse',
    redirect_uris: [
      'https://muse.ai/api/hatch/oauth/callback',
      'https://agent.meta.ai/api/hatch/oauth/callback'
    ],
    grant_types: ['authorization_code', 'refresh_token'],
    secretEnv: 'OAUTH_CLIENT_META_MUSE_SECRET'
  }
};

export function staticClient(clientId: string): StaticClient | null {
  if (!Object.hasOwn(DEFINITIONS, clientId)) return null;
  const { secretEnv, ...client } = DEFINITIONS[clientId];
  const secret = env[secretEnv]?.trim() ?? '';
  if (secret.length < MIN_SECRET_LENGTH) {
    console.error(`[OAuth] Client "${clientId}" is disabled: ${secretEnv} is missing or too short`);
    return null;
  }
  return { ...client, secret };
}
