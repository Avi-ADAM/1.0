// src/lib/server/apiKeys.ts
import crypto from 'crypto';
import 'dotenv/config';

import { STRAPI_URL } from '$lib/server/strapiUrl.js';
const STRAPI_TOKEN = process.env.STRAPI_API_NEW!;

export const KEY_PREFIX = '1lev1_';
const ALLOWED_HOSTS = (process.env.MCP_ALLOWED_HOSTS ?? '').split(',');

export function isValidCallback(url: string): boolean {
  try {
    const parsed = new URL(url);
    const isLocalhost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    const isAllowed   = ALLOWED_HOSTS.includes(parsed.hostname);
    const isHttps     = parsed.protocol === 'https:';
    return isLocalhost || (isHttps && isAllowed);
  } catch {
    return false;
  }
}
// ⚠️ חובה להגדיר ב-.env — מחרוזת ארוכה ואקראית
const NONCE = process.env.API_KEY_NONCE!;
if (!NONCE || NONCE.length < 32) {
  throw new Error('API_KEY_NONCE חייב להיות מוגדר ולהכיל לפחות 32 תווים');
}

// ─── Encoding helpers ────────────────────────────────────────────

function encodeUserId(id: number): string {
  return id.toString(36); // קומפקטי: 71 → "1z", 1000 → "rs"
}

function decodeUserId(encoded: string): number {
  return parseInt(encoded, 36);
}

// ─── יצירה ────────────────────────────────────────────────────────

export function generateApiKey(userId: number): {
  raw: string;
  hash: string;
  prefix: string;
} {
  const userPart = encodeUserId(userId);
  const randPart = crypto.randomBytes(24).toString('hex');
  const raw      = `${KEY_PREFIX}${userPart}_${randPart}`;
  const hash     = hashKey(raw);
  const prefix   = raw.slice(-4);
  // Never log `raw`: only its HMAC is stored, and a log line would undo that.
  return { raw, hash, prefix };
}

// ─── HMAC במקום SHA-256 פשוט ─────────────────────────────────────

export function hashKey(raw: string): string {
  return crypto
    .createHmac('sha256', NONCE)
    .update(raw)
    .digest('hex');
}

// ─── חילוץ userId ממפתח גולמי ────────────────────────────────────

export function extractUserIdFromKey(raw: string): number | null {
  if (!raw.startsWith(KEY_PREFIX)) return null;
  // אחרי הפרפיקס: "{userPart}_{randPart}"
  const withoutPrefix = raw.slice(KEY_PREFIX.length);
  const underscoreIdx = withoutPrefix.indexOf('_');
  if (underscoreIdx === -1) return null;

  const userPart = withoutPrefix.slice(0, underscoreIdx);
  const userId   = decodeUserId(userPart);
  return Number.isFinite(userId) ? userId : null;
}

// ─── Cache קצר-טווח למניעת שאילתות כפולות לStrapi ──────────────

export interface VerifiedApiKey {
  /** The key's owner (reporter). Kept as `{ id }` for legacy callers. */
  user: { id: string; [k: string]: any };
  /** Strapi api-key record id (for lastUsedAt updates). */
  keyId: string;
  name: string | null;
  /** Rikma the key is scoped to, if any. Sales-API keys always carry one. */
  project: { id: string } | null;
  /**
   * Raw `scopes` JSON from Strapi. Two shapes coexist:
   *  - a flat array of scope strings (e.g. ["sales:report"]) — checked with
   *    `assertScope` by the External Sales API.
   *  - `{ projects?, ops? }` (or a legacy plain array of project ids) — read
   *    via `normalizeApiKeyScopes` by the static authz layer (see authz/types.ts).
   * Empty/absent ⇒ legacy/unscoped key.
   */
  scopes: unknown;
  revoked: boolean;
  /** Optional hardening: allowed request origins. */
  allowedOrigins: string[];
  lastUsedAt: string | null;
}

const KEY_CACHE = new Map<string, { verified: VerifiedApiKey; expiresAt: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 דקות
/** Deleted key ids → when the note may be dropped. Closes the race where a
 *  verification already in flight would cache a key again after its deletion. */
const DELETED_KEYS = new Map<string, number>();

/** Drop a key's cached verification, so a change to it applies on the next call. */
export function forgetApiKey(keyId: string | number): void {
  const id = String(keyId);
  for (const [raw, entry] of KEY_CACHE) if (entry.verified.keyId === id) KEY_CACHE.delete(raw);
}

/**
 * Call after a key was deleted: without it the key kept working for up to the
 * cache TTL, which is exactly when somebody is deleting it because it leaked.
 * The cache is per process; another instance still ages it out by TTL.
 */
export function markApiKeyDeleted(keyId: string | number): void {
  const now = Date.now();
  for (const [id, until] of DELETED_KEYS) if (until <= now) DELETED_KEYS.delete(id);
  DELETED_KEYS.set(String(keyId), now + CACHE_TTL_MS);
  forgetApiKey(keyId);
}

// ─── Scopes ──────────────────────────────────────────────────────
// Op/project scopes narrow what a key may do on behalf of its owning user:
//   { projects: [projectIds], ops: ['action:createTask', ...] }
// A legacy plain array is treated as project ids (per-project scoping).

export interface ApiKeyScopes {
  projects?: string[];
  ops?: string[];
}

/**
 * "Connect your agent to this rikma" (PLAN_AGENT_WORK AW2): an MCP key that
 * reaches one rikma only. One per (member, rikma) — re-minting replaces it, the
 * same way the CLI's `MCP` key replaces itself. The scope is the object shape,
 * never a flat array: a flat array on a rikma key is read as op scopes by the
 * public APIs, and a `{ projects }` object passes none of them.
 */
export function mcpRikmaKey(projectId: string): { name: string; scopes: ApiKeyScopes } {
  const pid = String(projectId);
  return { name: `MCP · rikma ${pid}`, scopes: { projects: [pid] } };
}

/**
 * "A key for my agent" (PLAN_DISCOVERY_NETWORK §6.2): no rikma, and only the
 * opportunity capabilities — read what the member seeks, hand in what was found
 * into their own box. Over MCP it reaches those three tools and nothing else
 * (mcp/keyAccess.ts PERSONAL_CAPABILITIES); over REST, /api/v1/opportunities.
 * One per member, like the CLI's key: re-minting replaces it.
 */
export function opportunitiesAgentKey(): { name: string; scopes: string[] } {
  return { name: 'Agent · opportunities', scopes: ['opportunities:read', 'opportunities:write'] };
}

/**
 * A personal key that reaches read-only MCP tools and nothing else - what an
 * OAuth client gets when it asked for the `mcp:read` scope. The ops list also
 * closes every REST op to it (authz: an op-scoped key gets only its ops).
 */
export const MCP_READ_ONLY_SCOPES: ApiKeyScopes = { ops: ['mcp:read'] };

export function normalizeApiKeyScopes(raw: unknown): ApiKeyScopes | null {
  if (raw == null) return null;
  if (Array.isArray(raw)) {
    const projects = raw.map(String).filter(Boolean);
    return projects.length ? { projects } : null;
  }
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const projects = Array.isArray(obj.projects) ? obj.projects.map(String).filter(Boolean) : undefined;
    const ops = Array.isArray(obj.ops) ? obj.ops.map(String).filter(Boolean) : undefined;
    if (!projects?.length && !ops?.length) return null;
    return {
      ...(projects?.length ? { projects } : {}),
      ...(ops?.length ? { ops } : {})
    };
  }
  return null;
}

/**
 * Full verification: returns the owning user plus the key's scoping metadata
 * (project, scopes, revoked, allowed_origins). Returns the record even when
 * `revoked` is true so callers can distinguish "revoked" from "unknown key"
 * — the thin `verifyApiKey` wrapper below maps revoked ⇒ null.
 */
export async function verifyApiKeyDetailed(rawKey: string): Promise<VerifiedApiKey | null> {
  // 1. חלץ userId מהמפתח — בלי לשאול את Strapi
  const userId = extractUserIdFromKey(rawKey);
  console.log(`[API Keys] Verifying key for userId: ${userId}`);
  if (!userId) return null;

  // 2. בדוק cache לפני שאילתה לStrapi
  const cached = KEY_CACHE.get(rawKey);
  if (cached && cached.expiresAt > Date.now()) {
    console.log(`[API Keys] Cache hit for userId: ${userId}`);
    return cached.verified;
  }

  // 3. שלוף רק מפתחות של אותו משתמש (סט קטן בהרבה)
  const hash = hashKey(rawKey);
  console.log(`[API Keys] Generated hash: ${hash.slice(0, 10)}...`);
  const query = `
    query GetApiKey($hash: String!) {
      apiKeys(filters: { key_hash: { eq: $hash } }) {
        data {
          id
          attributes {
            name
            scopes
            revoked
            allowed_origins
            lastUsedAt
            users_permissions_user {
              data {
                id
              }
            }
            project {
              data {
                id
              }
            }
          }
        }
      }
    }
  `;

  const res = await fetch(`${STRAPI_URL}/graphql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${STRAPI_TOKEN}`
    },
    body: JSON.stringify({
      query,
      variables: { hash }
    })
  });

  console.log(`[API Keys] GraphQL request status: ${res.status}`);

  if (!res.ok) {
    const errorText = await res.text();
    console.error(`[API Keys] GraphQL error: ${errorText}`);
    return null;
  }

  const { data: gqlData, errors } = await res.json();

  const keys = gqlData?.apiKeys?.data || [];

  // Strapi answers 200 with *partial* data plus a non-fatal `errors` array when
  // the service token may not read one of the requested relations. `project` and
  // `scopes` decide how far the key reaches, so a key whose scoping we could not
  // read must fail closed: treating an unreadable `project` as "unscoped" would
  // widen the key instead of narrowing it. Say why, though — a bare "Forbidden
  // access" here reads as one broken key, when what it actually means is that
  // every API key on the deployment is being refused.
  if (errors) {
    console.error(
      `[API Keys] GraphQL errors while verifying (matched ${keys.length} key(s)). ` +
        `The service token (STRAPI_API_NEW) is most likely missing find/findOne on a ` +
        `related content-type - "project" is the one this query pulls. Refusing the ` +
        `key rather than guessing its scope. ${JSON.stringify(errors)}`
    );
    return null;
  }

  console.log(`[API Keys] GraphQL returned ${keys.length} matching keys`);

  if (keys.length === 0) return null;

  const keyId = keys[0].id;
  const keyData = keys[0].attributes;
  const userObj = keyData.users_permissions_user?.data;
  const keyUserId = userObj?.id;

  console.log(`[API Keys] Extracted keyUserId: ${keyUserId}`);

  if (!keyUserId || parseInt(String(keyUserId), 10) !== userId) {
    console.warn(`[API Keys] Key exists but user mismatch: Key belongs to ${keyUserId}, request is for ${userId}`);
    return null;
  }

  console.log(`[API Keys] Match found! Authorized as user ${keyUserId}`);

  const verified: VerifiedApiKey = {
    user: userObj,
    keyId: String(keyId),
    name: keyData.name ?? null,
    project: keyData.project?.data ? { id: String(keyData.project.data.id) } : null,
    scopes: keyData.scopes ?? null,
    revoked: !!keyData.revoked,
    allowedOrigins: Array.isArray(keyData.allowed_origins) ? keyData.allowed_origins : [],
    lastUsedAt: keyData.lastUsedAt ?? null
  };

  if ((DELETED_KEYS.get(verified.keyId) ?? 0) > Date.now()) return null;

  KEY_CACHE.set(rawKey, { verified, expiresAt: Date.now() + CACHE_TTL_MS });
  return verified;
}

// ─── verifyApiKey מהיר יותר עם userId ────────────────────────────
// Backwards-compatible wrapper: returns just the owning user object (or null),
// with normalized `{ projects, ops }` scopes attached when present — this is
// what the authz layer's Principal.scopes reads (see authz/principal.ts).
// A revoked key resolves to null everywhere it is used.

export async function verifyApiKey(rawKey: string) {
  const verified = await verifyApiKeyDetailed(rawKey);
  if (!verified || verified.revoked) return null;
  const scopes = normalizeApiKeyScopes(verified.scopes);
  return scopes ? { ...verified.user, scopes } : verified.user;
}

/** True iff the verified key was granted the given (flat-string) scope. */
export function assertScope(key: VerifiedApiKey, scope: string): boolean {
  return Array.isArray(key.scopes) && key.scopes.includes(scope);
}

/**
 * Fire-and-forget "seen last at" stamp. Never throws and never blocks the
 * response — a failed stamp must not fail a sale report.
 */
export function touchLastUsed(keyId: string, fetchFn: typeof globalThis.fetch = fetch): void {
  const mutation = `
    mutation TouchApiKeyLastUsed($id: ID!, $lastUsedAt: DateTime!) {
      updateApiKey(id: $id, data: { lastUsedAt: $lastUsedAt }) {
        data { id }
      }
    }
  `;
  fetchFn(`${STRAPI_URL}/graphql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${STRAPI_TOKEN}`
    },
    body: JSON.stringify({
      query: mutation,
      variables: { id: keyId, lastUsedAt: new Date().toISOString() }
    })
  }).catch((err) => console.warn('[API Keys] lastUsedAt update failed:', err));
}
