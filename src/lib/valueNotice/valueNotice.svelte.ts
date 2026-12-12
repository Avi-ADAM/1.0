/**
 * "This amount is a value in the rikma, not a wage" — whether to show the notice.
 *
 * One state for the whole page, shared by every <ValueNotice> on it, so a click
 * on one hides them all. The answer lives in the DB (`User.valueNoticeSeen`, read
 * through /api/value-notice, written through `updateUserBasic`); localStorage only
 * spares the round-trip on the device where the click happened, and is keyed by
 * user so a second account on the same device still sees the notice.
 *
 * Until the answer is known the notice stays hidden, so a member who dismissed
 * it never sees it flash. A guest has no DB row: their click is kept on the
 * device only.
 */
import { executeAction } from '$lib/client/actionClient';

const storageKey = (uid: string | number | null | undefined) =>
  `valueNoticeSeen:${uid ? String(uid) : 'guest'}`;

type Status = 'unknown' | 'loading' | 'show' | 'hidden';

let status = $state<Status>('unknown');
let forUid: string | null = null;

function readLocal(uid: string | null): boolean {
  try {
    return localStorage.getItem(storageKey(uid)) === '1';
  } catch {
    return false;
  }
}

function writeLocal(uid: string | null) {
  try {
    localStorage.setItem(storageKey(uid), '1');
  } catch {
    /* private mode — the DB still has it */
  }
}

/** Resolve whether the notice shows for this user. Safe to call from every instance. */
export function ensureValueNotice(uid: string | number | null | undefined, loggedIn: boolean) {
  if (typeof window === 'undefined') return;
  const key = uid ? String(uid) : null;
  if (forUid !== key) {
    forUid = key;
    status = 'unknown';
  }
  if (status !== 'unknown') return;

  if (readLocal(key)) {
    status = 'hidden';
    return;
  }
  if (!loggedIn || !key) {
    status = 'show';
    return;
  }
  status = 'loading';
  fetch('/api/value-notice')
    .then((r) => (r.ok ? r.json() : { seen: false }))
    .then((body: { seen?: boolean }) => {
      if (forUid !== key) return;
      if (body?.seen === true) {
        writeLocal(key);
        status = 'hidden';
      } else {
        status = 'show';
      }
    })
    .catch(() => {
      if (forUid === key) status = 'show';
    });
}

export function valueNoticeVisible(): boolean {
  return status === 'show';
}

/** "I understood, don't show again": hide everywhere now, remember on the device and in the DB. */
export async function dismissValueNotice(loggedIn: boolean) {
  status = 'hidden';
  writeLocal(forUid);
  if (!loggedIn || !forUid) return;
  try {
    await executeAction('updateUserBasic', { valueNoticeSeen: true });
  } catch (e) {
    // Field not deployed yet, or offline: this device still remembers.
    console.warn('[valueNotice] could not save the dismissal', e);
  }
}
