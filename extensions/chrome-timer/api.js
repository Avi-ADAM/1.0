// Talking to 1lev1's two widget endpoints (/api/timer-widget and
// /api/meeting-widget) with the member's own 1lev1 session cookie.
// The extension never sees or stores the cookie: Chrome attaches it because
// the extension holds host permission for 1lev1.com.

export const DEFAULT_ORIGIN = 'https://www.1lev1.com';

export async function getOrigin() {
  const { origin } = await chrome.storage.sync.get('origin');
  return typeof origin === 'string' && /^https?:\/\//.test(origin) ? origin.replace(/\/+$/, '') : DEFAULT_ORIGIN;
}

async function call(path, body) {
  const origin = await getOrigin();
  let res;
  try {
    res = await fetch(`${origin}${path}`, {
      method: body ? 'POST' : 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    return { ok: false, error: 'offline' };
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* not JSON */
  }
  if (res.ok && data) return { ok: true, state: data };
  return { ok: false, status: res.status, error: data?.error ?? 'unavailable', message: data?.message ?? '' };
}

export const readState = () => call('/api/timer-widget');
export const act = (action, missionId, allowSwitch = false) =>
  call('/api/timer-widget', { action, ...(missionId ? { missionId } : {}), ...(allowSwitch ? { switch: true } : {}) });

export const readMeetings = () => call('/api/meeting-widget');
/** `on`, `off`, or `extend` (move the end of what is already on). */
export const actMeetings = (action, durationMinutes) =>
  call('/api/meeting-widget', { action, ...(durationMinutes ? { durationMinutes } : {}) });
