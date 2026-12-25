/**
 * Which engine answers sign-in, and its door on /api/auth.
 *
 * AUTH_ENGINE: `strapi` (the default) · `shadow` (Strapi answers, and ours is asked
 * whether it would have said the same) · `own`. The last two need DATA_WRITE_URL and
 * JWT_SECRET; without them it is Strapi whatever the switch says.
 */
import { env } from '$env/dynamic/private';
import { keepLines } from '$lib/dataLayer/audit';
import { postgres } from '$lib/dataLayer/dialect';
import { Invalid } from '$lib/dataLayer/write';
import { deviceProved } from '$lib/auth/proof';
import { log } from '$lib/server/log.js';
import { actor } from '$lib/server/dataLayer/actor';
import { canWrite, runWrite, transaction } from '$lib/server/dataLayer/writeDb';
import { createAuth, Refused, type Answer, type Asker, type Auth } from './auth';
import { verifyGoogleToken } from './googleToken';
import { sendAuthMail } from './mail';
import { createPasskeys, type Passkeys } from './passkeys';

export type AuthEngine = 'strapi' | 'shadow' | 'own';
export function authEngine(): AuthEngine {
  const v = env.AUTH_ENGINE;
  return (v === 'own' || v === 'shadow') && canWrite() && env.JWT_SECRET ? v : 'strapi';
}

/** Said in every device's proof, so that it is worth nothing to anyone else. */
export const AUDIENCE = '1lev1.com';
const DEV = import.meta.env.DEV;
const SITE = DEV
  ? { id: 'localhost', name: '1lev1', origins: ['http://localhost:5173', 'http://localhost:4173', 'http://localhost:3000'] }
  : { id: '1lev1.com', name: '1💗1', origins: ['https://www.1lev1.com', 'https://1lev1.com'] };

let made: { auth: Auth; passkeys: Passkeys } | undefined;
export function serverAuth() {
  if (made) return made;
  const auth = createAuth({
    run: runWrite, tx: transaction, dialect: postgres, secret: String(env.JWT_SECRET).trim(),
    mail: (m) => void sendAuthMail(m),
    wrote: (on, op, id, fields) => {
      const { user, ...by } = actor();
      const line = { op, uid: 'plugin::users-permissions.user', id, space: `user:${id}`, fields };
      return keepLines(on, postgres, [line], { ...by, user: user ?? id, caller: 'accounts' });
    },
    ...(env.GOOGLE_LOGIN_CLIENT_ID ? { google: (t: string) => verifyGoogleToken(t, String(env.GOOGLE_LOGIN_CLIENT_ID).trim()) } : {}),
    deviceSigned: async (proof, member, challenge) => {
      const { resolveFromStore } = await import('$lib/server/consent/verifyServerSide');
      return deviceProved(proof, { actor: String(member), audience: AUDIENCE, challenge }, resolveFromStore);
    }
  });
  return (made = { auth, passkeys: createPasskeys(auth, SITE) });
}

type Body = Record<string, unknown>;
type Op = (body: Body, who: Asker, jwt: string | undefined) => Promise<Answer>;
const a = () => serverAuth().auth;
const p = () => serverAuth().passkeys;

/** Strapi's paths, answered by us. */
const SAME: Record<string, Op> = {
  local: (b, w) => a().login(b, w),
  'local/register': (b, w) => a().register(b, w),
  'change-password': (b, w, jwt) => a().changePassword(jwt, b, w),
  'forgot-password': (b, w) => a().forgot(b, w),
  'reset-password': (b, w) => a().reset(b, w),
  'send-email-confirmation': (b, w) => a().resendConfirmation(b, w),
  'email-confirmation': (b, w) => a().confirm(b, w, false),
  'email-confirmation-login': (b, w) => a().confirm(b, w, true),
  'google-login': (b, w) => a().google(b, w)
};
/** What only our own engine has. */
const MORE: Record<string, Op> = {
  'session/renew': (b, w, jwt) => a().renew(jwt, b, w),
  'session/list': (_b, _w, jwt) => a().sessions(jwt),
  'session/disconnect': (b, _w, jwt) => a().disconnect(jwt, b),
  'passkey/login-options': () => p().loginOptions(),
  'passkey/login': (b, w) => p().login(b, w),
  'passkey/add-options': (b, _w, jwt) => p().addOptions(jwt, b),
  'passkey/add': (b, w, jwt) => p().add(jwt, b, w),
  'passkey/tie': (b, _w, jwt) => p().tie(jwt, b),
  'passkey/list': (_b, _w, jwt) => p().list(jwt),
  'passkey/remove': (b, _w, jwt) => p().remove(jwt, b)
};
export const isOwnAction = (path: string) => Object.hasOwn(MORE, path);

const refusal = (status: number, name: string, message: string, details: Body = {}): Answer => ({
  status, body: { data: null, error: { status, name, message, details } }
});

/** The answer our engine gives, or null when this path is Strapi's to answer. */
export async function answerAuth(path: string, body: Body, who: Asker, jwt: string | undefined): Promise<Answer | null> {
  const engine = authEngine();
  const op = Object.hasOwn(SAME, path) ? SAME[path] : MORE[path];
  if (engine !== 'own') return isOwnAction(path) ? refusal(404, 'NotFoundError', 'Not Found') : null;
  if (!op) return refusal(404, 'NotFoundError', 'Not Found');
  try {
    return await op(body, who, jwt);
  } catch (e) {
    if (e instanceof Refused) return refusal(e.status, e.error, e.message, e.details);
    if (e instanceof Invalid) return refusal(400, 'ValidationError', e.message);
    // The message may quote what was sent; the code says enough.
    const { code, name } = e as { code?: string; name?: string };
    log.error('auth failed', { path, code: code ?? name });
    return refusal(500, 'InternalServerError', 'Internal Server Error');
  }
}

/** Shadow: the outcome of a sign-in Strapi has just answered, beside what ours would have been. No names, no secrets. */
export async function compareLogin(body: Body, strapi: { ok: boolean; message?: string }): Promise<void> {
  try {
    const ours = await a().wouldEnter(body);
    const theirs = strapi.ok ? 'ok' : (strapi.message ?? 'refused');
    log[ours === theirs ? 'info' : 'warn']('auth-shadow', { same: ours === theirs, strapi: theirs, ours });
  } catch (e) {
    log.warn('auth-shadow', { failed: (e as { code?: string }).code ?? (e as Error).name });
  }
}
