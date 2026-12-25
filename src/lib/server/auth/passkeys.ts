/**
 * Signing in with a passkey: the phone's or the computer's own lock instead of a
 * password. The password stays, as the way back in.
 *
 * What this server keeps is a public key. The passkey's second job, vouching for
 * a new device with no server in between, never passes here ($lib/auth/personKey).
 */
import {
  generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse,
  type AuthenticationResponseJSON, type RegistrationResponseJSON
} from '@simplewebauthn/server';
import { Refused, deviceLabel, type Answer, type Asker, type Auth } from './auth';
import { passwordHolds } from './password';

const FIVE_MINUTES = 5 * 60_000;
/** Somebody who signed in this lately is asked for nothing more before adding one. */
const FRESH = 15 * 60_000;
const MOST = 20;

export type Site = { id: string; name: string; origins: string[] };
type Data = Record<string, unknown>;

export function createPasskeys(auth: Auth, site: Site) {
  const { run, tx, now, byId, open, signedIn, mustBeOpen, mayEnter, newCode, takeCode } = auth.parts;
  const refused = () => new Refused('Passkey refused', 400, 'BadRequestError', { code: 'invalid' });
  const transportsOf = (v: unknown) => (typeof v === 'string' && v ? (v.split(',') as never) : undefined);
  /** The challenge is a code like any other: ours, unexpired, and spent by this look. */
  const spend = (kind: string, user: number | null) => async (challenge: string) => {
    const code = await takeCode(run, kind, challenge);
    return code !== null && code.user === user;
  };
  const verified = async <T extends { verified: boolean }>(p: Promise<T>): Promise<T> => {
    const v = await p.catch(() => null);
    if (!v?.verified) throw refused();
    return v;
  };

  return {
    async loginOptions(): Promise<Answer> {
      const challenge = await newCode(run, 'passkey-in', null, FIVE_MINUTES);
      return {
        status: 200,
        body: { ...(await generateAuthenticationOptions({ rpID: site.id, userVerification: 'required', challenge: Buffer.from(challenge, 'base64url') })) }
      };
    },

    async login(body: Data, who: Asker): Promise<Answer> {
      const response = body.response as AuthenticationResponseJSON | undefined;
      if (typeof response?.id !== 'string') throw refused();
      const [row] = await run('select id, user_id, public_key, counter, transports from auth.passkeys where id = $1', [response.id]);
      const member = row ? await byId(Number(row.user_id)) : null;
      if (!row || !member) throw refused();
      const { authenticationInfo } = await verified(verifyAuthenticationResponse({
        response, expectedChallenge: spend('passkey-in', null), expectedOrigin: site.origins, expectedRPID: site.id, requireUserVerification: true,
        credential: {
          id: String(row.id), publicKey: new Uint8Array(Buffer.from(String(row.public_key), 'base64url')),
          counter: Number(row.counter), transports: transportsOf(row.transports)
        }
      }));
      mayEnter(member);
      return tx(async (on) => {
        await on('update auth.passkeys set counter = $1, used_at = $2 where id = $3', [authenticationInfo.newCounter, now(), row.id]);
        return signedIn(member, await open(on, member, 'passkey', who));
      });
    },

    /** A passkey is a way in for good, so an open page is not enough to add one. */
    async addOptions(jwt: string | null | undefined, body: Data): Promise<Answer> {
      const { claims, member } = await mustBeOpen(jwt);
      const [session] = await run('select created_at, how from auth.sessions where id = $1', [claims.sid ?? '']);
      const fresh = session && session.how !== 'strapi' && Number(session.created_at) > now() - FRESH;
      if (!fresh && !(await passwordHolds(String(body.password ?? ''), (await byId(member.id))?.password))) {
        throw new Refused('The provided current password is invalid', 403, 'ForbiddenError', { code: 'password' });
      }
      const have = await run('select id, transports from auth.passkeys where user_id = $1', [member.id]);
      if (have.length >= MOST) throw refused();
      const challenge = await newCode(run, 'passkey-new', member.id, FIVE_MINUTES);
      const options = await generateRegistrationOptions({
        rpName: site.name, rpID: site.id, userName: member.email, userDisplayName: member.username,
        userID: new TextEncoder().encode(String(member.id)), challenge: Buffer.from(challenge, 'base64url'),
        excludeCredentials: have.map((r) => ({ id: String(r.id), transports: transportsOf(r.transports) })),
        authenticatorSelection: { residentKey: 'required', userVerification: 'required' }
      });
      return { status: 200, body: { ...options } };
    },

    async add(jwt: string | null | undefined, body: Data, who: Asker): Promise<Answer> {
      const { member } = await mustBeOpen(jwt);
      const { registrationInfo } = await verified(verifyRegistrationResponse({
        response: body.response as RegistrationResponseJSON, expectedChallenge: spend('passkey-new', member.id),
        expectedOrigin: site.origins, expectedRPID: site.id, requireUserVerification: true
      }));
      const { credential } = registrationInfo!;
      const added = await run(
        'insert into auth.passkeys (id, user_id, public_key, counter, transports, label, created_at) values ($1, $2, $3, $4, $5, $6, $7) on conflict (id) do nothing returning id',
        [credential.id, member.id, Buffer.from(credential.publicKey).toString('base64url'), credential.counter, credential.transports?.join(',') ?? null, deviceLabel(who.agent), now()]
      );
      if (!added.length) throw refused();
      return { status: 200, body: { id: credential.id } };
    },

    async list(jwt: string | null | undefined): Promise<Answer> {
      const { member } = await mustBeOpen(jwt);
      const rows = await run('select id, label, person_key, created_at, used_at from auth.passkeys where user_id = $1 order by created_at', [member.id]);
      return {
        status: 200,
        body: { passkeys: rows.map((r) => ({ id: r.id, label: r.label, personKey: r.person_key, createdAt: Number(r.created_at), usedAt: r.used_at === null ? null : Number(r.used_at) })) }
      };
    },

    /** Which signing key a passkey can make again: so that removing the one can revoke the other. */
    async tie(jwt: string | null | undefined, body: Data): Promise<Answer> {
      const { member } = await mustBeOpen(jwt);
      const key = typeof body.personKey === 'string' && body.personKey.length < 200 ? body.personKey : null;
      await run('update auth.passkeys set person_key = $1 where id = $2 and user_id = $3', [key, String(body.id ?? ''), member.id]);
      return { status: 200, body: { ok: true } };
    },

    async remove(jwt: string | null | undefined, body: Data): Promise<Answer> {
      const { member } = await mustBeOpen(jwt);
      await run('delete from auth.passkeys where id = $1 and user_id = $2', [String(body.id ?? ''), member.id]);
      return { status: 200, body: { ok: true } };
    }
  };
}
export type Passkeys = ReturnType<typeof createPasskeys>;
