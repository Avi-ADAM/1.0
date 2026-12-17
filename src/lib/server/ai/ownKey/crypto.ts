/**
 * Sealing a member's AI provider key at rest: AES-256-GCM under a key derived
 * from `AI_KEY_SECRET`, which lives only in the site server's environment —
 * Strapi holds the envelope and cannot open it.
 *
 * The member's id and the provider are bound in as authenticated data, so an
 * envelope copied onto another member's row, or relabelled as another
 * provider's, does not open.
 *
 * `AI_KEY_SECRET` is its own variable, with no fallback to another secret: one
 * that leaks must not open the members' keys. Absent ⇒ the feature is off.
 */
import crypto from 'node:crypto';
// `vite dev` does not put .env into process.env.
import 'dotenv/config';

const VERSION = 'v1';
const MIN_SECRET = 32;

function secret(): string {
  return (process.env.AI_KEY_SECRET || '').trim();
}

/** The feature exists here at all. A secret that is set but too short is not "off": see below. */
export function ownKeysEnabled(): boolean {
  return secret().length > 0;
}

function encryptionKey(): Buffer {
  const s = secret();
  // Set but unusable must fail, never read as "off": off means the platform's
  // model answers, which is exactly what a member with a key asked to avoid.
  if (s.length < MIN_SECRET) throw new Error(`AI_KEY_SECRET must be at least ${MIN_SECRET} characters`);
  return Buffer.from(crypto.hkdfSync('sha256', Buffer.from(s), Buffer.alloc(0), Buffer.from('1lev1-own-ai-key-v1'), 32));
}

const bindTo = (userId: string, provider: string) => Buffer.from(`${VERSION}|${userId}|${provider}`);

export function sealOwnKey(raw: string, userId: string, provider: string): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', encryptionKey(), iv);
  c.setAAD(bindTo(userId, provider));
  const ct = Buffer.concat([c.update(raw, 'utf8'), c.final()]);
  return [VERSION, iv.toString('base64url'), ct.toString('base64url'), c.getAuthTag().toString('base64url')].join('.');
}

/** Throws when the envelope is not this member's, was changed, or the secret differs. */
export function openOwnKey(envelope: string, userId: string, provider: string): string {
  const [version, iv, ct, tag] = String(envelope).split('.');
  if (version !== VERSION || !iv || !ct || !tag) throw new Error('unknown own-key envelope');
  const tagBytes = Buffer.from(tag, 'base64url');
  if (tagBytes.length !== 16) throw new Error('unknown own-key envelope');
  const d = crypto.createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(iv, 'base64url'));
  d.setAAD(bindTo(userId, provider));
  d.setAuthTag(tagBytes);
  return Buffer.concat([d.update(Buffer.from(ct, 'base64url')), d.final()]).toString('utf8');
}
