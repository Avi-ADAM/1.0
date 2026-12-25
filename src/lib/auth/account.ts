/**
 * The browser's side of the accounts module ($lib/server/auth): passkeys, the
 * list of open sessions, and the daily renewal of this one. Every one of these
 * answers 404 while Strapi does the signing in, and then there is nothing to show.
 */
import { b64urlEncode } from '$lib/crypto/b64';
import { signDeviceCert } from '$lib/crypto/deviceCert';
import { ensureIdentity, loadIdentity, type IdentityRecord } from '$lib/crypto/identity';
import { personKeyFrom, prfRequest, prfSecret, withoutSecret } from './personKey';
import { signDeviceProof } from './proof';

export type Session = { id: string; how: string; label: string | null; bound: boolean; current: boolean; createdAt: number; seenAt: number };
export type Passkey = { id: string; label: string | null; personKey: string | null; createdAt: number; usedAt: number | null };
type Reply<T> = { ok: true; body: T } | { ok: false; status: number; code: string };

async function ask<T = Record<string, never>>(action: string, body: object = {}): Promise<Reply<T>> {
  try {
    const res = await fetch(`/api/auth/${action}`, {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, body: data as T } : { ok: false, status: res.status, code: String(data?.error?.details?.code ?? '') };
  } catch {
    return { ok: false, status: 0, code: 'offline' };
  }
}
const cookie = (name: string) => document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? null;

export const passkeysHere = () => typeof window !== 'undefined' && 'PublicKeyCredential' in window;

/** The open sessions, or null when there is no such list (Strapi signs in). */
export async function listSessions(): Promise<Session[] | null> {
  const r = await ask<{ sessions: Session[] }>('session/list');
  return r.ok ? r.body.sessions : null;
}
export const disconnect = async (what: { id: string } | { others: true }) => (await ask('session/disconnect', what)).ok;

export async function listPasskeys(): Promise<Passkey[] | null> {
  const r = await ask<{ passkeys: Passkey[] }>('passkey/list');
  return r.ok ? r.body.passkeys : null;
}
export const removePasskey = async (id: string) => (await ask('passkey/remove', { id })).ok;

/** Puts a device on its member's list, vouched for by one that is there already. */
async function register(device: IdentityRecord, label: string, by: IdentityRecord): Promise<boolean> {
  const cert = await signDeviceCert(by, { userId: device.userId, devicePubKey: device.devicePubB64, deviceLabel: label });
  const res = await fetch('/api/consent/keys/register', {
    method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: device.userId, devicePubB64: device.devicePubB64, algo: device.algo, pubSpkiB64: b64urlEncode(device.pubSpki), label, cert })
  });
  return res.ok;
}

export type Added = 'added' | 'password' | 'cancelled' | 'failed';

/**
 * A new passkey for the member who is signed in. Where the authenticator can, it
 * also becomes their own key, signed for by this device. Many give the secret only
 * when the passkey is used, so the person may be asked to unlock twice.
 */
export async function addPasskey(password = ''): Promise<Added> {
  const options = await ask<any>('passkey/add-options', { password });
  if (options.ok === false) return options.code === 'password' ? 'password' : 'failed';
  const { startRegistration, startAuthentication } = await import('@simplewebauthn/browser');
  let made;
  try {
    made = await startRegistration({ optionsJSON: { ...options.body, extensions: { ...options.body.extensions, ...prfRequest() } } });
  } catch {
    return 'cancelled';
  }
  const added = await ask<{ id: string }>('passkey/add', { response: withoutSecret(made) });
  if (!added.ok) return 'failed';

  // From here on the passkey works. The rest is the better half, and may be missing.
  try {
    const me = await loadIdentity();
    let secret = prfSecret(made.clientExtensionResults);
    const can = (made.clientExtensionResults as { prf?: { enabled?: boolean } }).prf?.enabled;
    if (!secret && can) {
      const once = await ask<any>('passkey/login-options');
      if (once.ok) {
        const used = await startAuthentication({ optionsJSON: { ...once.body, allowCredentials: [{ id: made.id, type: 'public-key' }], extensions: prfRequest() } });
        secret = prfSecret(used.clientExtensionResults);
      }
    }
    const person = secret && me && me.userId === cookie('id') ? await personKeyFrom(secret, me.userId) : null;
    if (person && me && (await register(person, '🔑 passkey', me))) await ask('passkey/tie', { id: made.id, personKey: person.devicePubB64 });
  } catch {
    // It signs in all the same.
  }
  return 'added';
}

/** Signs in, and vouches for this device with the person's own key where the passkey carries one. */
export async function loginWithPasskey(): Promise<'in' | 'cancelled' | 'failed' | 'off'> {
  const options = await ask<any>('passkey/login-options');
  if (options.ok === false) return options.status === 404 ? 'off' : 'failed';
  const { startAuthentication } = await import('@simplewebauthn/browser');
  let used;
  try {
    used = await startAuthentication({ optionsJSON: { ...options.body, extensions: { ...options.body.extensions, ...prfRequest() } } });
  } catch {
    return 'cancelled';
  }
  const entered = await ask<{ user: { id: number } }>('passkey/login', { response: withoutSecret(used) });
  if (!entered.ok) return 'failed';
  const secret = prfSecret(used.clientExtensionResults);
  if (secret) {
    try {
      const userId = String(entered.body.user.id);
      const person = await personKeyFrom(secret, userId);
      if (person) await register(await ensureIdentity(userId), navigator.userAgent.slice(0, 40), person);
    } catch {
      // The device then joins the way any other does.
    }
  }
  return 'in';
}

const LAST = 'session.renewed';
const DAY = 86_400_000;

/**
 * Another 90 days, asked for once a day. The session is put on this device's key
 * the first time, and from then on only that key renews it.
 */
export async function keepSession(): Promise<void> {
  const userId = cookie('id');
  if (!userId) return;
  // `when` is the time of this sign-in, and a renewal moves it: read again each time.
  const mark = () => `${userId}:${cookie('when') ?? ''}:${Math.floor(Date.now() / DAY)}`;
  try {
    if (localStorage.getItem(LAST) === mark()) return;
  } catch {
    return;
  }
  type Renewed = { proof?: 'needed' | 'welcome'; challenge?: string };
  const first = await ask<Renewed>('session/renew');
  if (first.ok === false && first.status !== 404) return;
  if (first.ok && first.body.proof && first.body.challenge) {
    const me = await loadIdentity().catch(() => undefined);
    // A browser on its first page has no key yet; the next page asks again.
    if (me?.userId !== userId) return;
    const { challenge } = first.body;
    await ask('session/renew', { challenge, proof: await signDeviceProof(me, '1lev1.com', challenge) });
  }
  try {
    localStorage.setItem(LAST, mark());
  } catch {
    // Asked again on the next page; nothing is lost.
  }
}
