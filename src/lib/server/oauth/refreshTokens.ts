// src/lib/server/oauth/refreshTokens.ts
//
// Refresh tokens for the pre-registered clients that ask for them
// (staticClients.ts). Our access token is an api-key and does not expire, so a
// refresh hands the same key back after checking it is still live. The token is
// an AES-256-GCM envelope around that key, like an authorization code but with
// its own derived key and no expiry: revoking the api-key is what ends both.

import crypto from 'crypto';
import { refreshTokenKey, b64url, fromB64url } from './secret.js';
import type { McpScope } from './scope.js';

export interface RefreshPayload {
  /** The raw api-key this token stands for. */
  key: string;
  clientId: string;
  /** The scope the key was minted for (scope.ts); absent ⇒ `mcp`. */
  scope?: McpScope;
}

export function mintRefreshToken(payload: RefreshPayload): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', refreshTokenKey(), iv);
  const ct = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  return `${b64url(iv)}.${b64url(ct)}.${b64url(cipher.getAuthTag())}`;
}

export function readRefreshToken(token: string): RefreshPayload | null {
  const parts = String(token ?? '').split('.');
  if (parts.length !== 3) return null;
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', refreshTokenKey(), fromB64url(parts[0]), {
      authTagLength: 16
    });
    decipher.setAuthTag(fromB64url(parts[2]));
    const pt = Buffer.concat([decipher.update(fromB64url(parts[1])), decipher.final()]);
    const parsed = JSON.parse(pt.toString('utf8')) as RefreshPayload;
    return parsed.key && parsed.clientId ? parsed : null;
  } catch {
    return null;
  }
}
