// Talking to /api/timer-widget with the member's own 1lev1 session cookie.
// The extension never sees or stores the cookie: Chrome attaches it because
// the extension holds host permission for 1lev1.com.

export const DEFAULT_ORIGIN = 'https://www.1lev1.com';

export async function getOrigin() {
  const { origin } = await chrome.storage.sync.get('origin');
  return typeof origin === 'string' && /^https?:\/\//.test(origin) ? origin.replace(/\/+$/, '') : DEFAULT_ORIGIN;
}

async function call(method, body) {
  const origin = await getOrigin();
  let res;
  try {
    res = await fetch(`${origin}/api/timer-widget`, {
      method,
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
  if (res.ok) return { ok: true, state: data };
  return { ok: false, status: res.status, error: data?.error ?? 'unavailable', message: data?.message ?? '' };
}

export const readState = () => call('GET');
export const act = (action, missionId, allowSwitch = false) =>
  call('POST', { action, ...(missionId ? { missionId } : {}), ...(allowSwitch ? { switch: true } : {}) });
