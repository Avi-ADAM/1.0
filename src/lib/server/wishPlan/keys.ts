/**
 * The keys of a living wish (docs/inprogress/PLAN_LIVING_WISH.md §3).
 *
 *   share key    in the link everyone gets, `/plan/<id>.<mac>` — the same key a
 *                rikma preview uses ($lib/server/assistant/shareKey). Reads, and
 *                offers answers.
 *   manage key   for a plan opened without an account: whoever holds it edits the
 *                plan and may keep it in their account. It travels after a `#`, so
 *                it never reaches a server log, and it stops working the moment the
 *                plan belongs to an account.
 *   edit key     for one person the owner chose, `#e=<editor>.<mac>`: changes the rows.
 *                It works for as long as that person is on the plan's list of editors.
 */

import crypto from 'crypto';
import { b64url, previewShareKey, safeEqual } from '$lib/server/oauth/secret.js';

const KEY = /(\d{1,12}\.[A-Za-z0-9_-]{43})(?![A-Za-z0-9_-])/;
const MANAGE = /#m=([A-Za-z0-9_-]{43})(?![A-Za-z0-9_-])/;
const EDIT = /#e=([A-Za-z0-9_-]{8}\.[A-Za-z0-9_-]{43})(?![A-Za-z0-9_-])/;

export function mintManageKey(id: string, claimExpiresAt: string, secret: Buffer = previewShareKey()): string {
  const ms = new Date(claimExpiresAt).getTime();
  return b64url(crypto.createHmac('sha256', secret).update(`plan-manage|${id}|${ms}`).digest());
}

export interface Manageable {
  id: string;
  status: string;
  userId: string | null;
  claimExpiresAt: string | null;
}

export function manageKeyOk(key: unknown, row: Manageable, now: Date = new Date(), secret: Buffer = previewShareKey()): boolean {
  if (typeof key !== 'string' || key.length !== 43) return false;
  if (row.userId || row.status !== 'pending' || !row.claimExpiresAt) return false;
  if (!(new Date(row.claimExpiresAt).getTime() > now.getTime())) return false;
  return safeEqual(key, mintManageKey(row.id, row.claimExpiresAt, secret));
}

export const mintEditorId = (): string => crypto.randomBytes(6).toString('base64url');

export function mintEditKey(sessionId: string, editorId: string, secret: Buffer = previewShareKey()): string {
  return `${editorId}.${b64url(crypto.createHmac('sha256', secret).update(`plan-edit|${sessionId}|${editorId}`).digest())}`;
}

/** The editor whose key this is, if they are still one. */
export function editorOf<E extends { id: string }>(key: unknown, sessionId: string, editors: readonly E[], secret: Buffer = previewShareKey()): E | null {
  if (typeof key !== 'string' || key.length !== 52) return null;
  const found = editors.find((e) => e.id === key.slice(0, 8));
  return found && safeEqual(key, mintEditKey(sessionId, found.id, secret)) ? found : null;
}

/** The keys in whatever was pasted: a whole link, or the bare share key. */
export function keysFrom(link: unknown): { key: string | null; manage: string | null; edit: string | null } {
  const s = typeof link === 'string' ? link.slice(0, 2000) : '';
  return { key: KEY.exec(s)?.[1] ?? null, manage: MANAGE.exec(s)?.[1] ?? null, edit: EDIT.exec(s)?.[1] ?? null };
}
