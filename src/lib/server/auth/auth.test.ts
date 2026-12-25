import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { sqlite } from '$lib/dataLayer/dialect';
import { memoryDb, ownTables } from '$lib/dataLayer/memoryDb';
import { modelOf } from '$lib/dataLayer/model';
import { createAuth, deviceLabel, Refused, SESSION_MS, type Asker, type Deps, type Mail } from './auth';
import { signHs256, verifyHs256 } from './hs256';
import { hashPassword } from './password';
import { createPasskeys } from './passkeys';

const SECRET = 'test-secret';
const DAY = 86_400_000;
const ROLES = modelOf('plugin::users-permissions.role').table;
const me: Asker = { ip: '203.0.113.5', agent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/130', lang: 'fr' };


function place(more: Partial<Deps> = {}) {
  const { db, run: raw } = memoryDb(['plugin::users-permissions.user', 'plugin::users-permissions.role'], ['alter table "users-permissions_user" add column password text', ...ownTables()]);
  const run: Deps['run'] = (sql, params) => raw(sql.replace(/\$(\d+)/g, '?$1'), params);
  const mails: Mail[] = [];
  const clock = { at: Date.UTC(2026, 0, 1) };
  const auth = createAuth({
    run, dialect: sqlite, secret: SECRET, rounds: 4, now: () => clock.at, mail: (m) => mails.push(m),
    tx: async (fn) => {
      db.exec('begin');
      try {
        const out = await fn(run);
        db.exec('commit');
        return out;
      } catch (e) {
        db.exec('rollback');
        throw e;
      }
    },
    ...more
  });
  db.exec(`insert into "${ROLES}" (id, name, type) values (1, 'Authenticated', 'authenticated')`);
  const join = async (username: string, email: string, password = 'Passw0rd!') => {
    await auth.register({ username, email, password }, { ...me, ip: null });
    return auth.confirm({ confirmation: mails.at(-1)!.token }, me, true);
  };
  return { auth, run, mails, clock, join };
}
const why = (p: Promise<unknown>) => p.then(() => 'let in', (e) => (e instanceof Refused ? e.message : `threw ${e}`));
const jwtOf = (a: { body: Record<string, unknown> }) => a.body.jwt as string;

describe('joining', () => {
  it('opens an account that can be entered only after the address was confirmed, once', async () => {
    const { auth, mails } = place();
    const made = await auth.register({ username: 'Dana', email: 'Dana@Example.test', password: 'Passw0rd!' }, me);
    expect(made.body).toEqual({ user: { id: 1, username: 'Dana', email: 'dana@example.test', confirmed: false, blocked: false, lang: null } });
    expect(mails).toMatchObject([{ kind: 'confirm', to: 'dana@example.test', lang: 'fr' }]);
    const enter = () => why(auth.login({ identifier: 'dana@example.test', password: 'Passw0rd!' }, me));
    expect(await enter()).toBe('Your account email is not confirmed');
    const { token } = mails[0];
    expect(jwtOf(await auth.confirm({ confirmation: token }, me, true))).toBeTruthy();
    expect(await why(auth.confirm({ confirmation: token }, me, true))).toBe('Invalid token');
    expect(await enter()).toBe('let in');
  });

  it('refuses an address or a name that is somebody else’s, and a password bcrypt would cut', async () => {
    const { auth, join } = place();
    await join('Dana', 'dana@example.test');
    const go = (username: string, email: string, password = 'Passw0rd!') => why(auth.register({ username, email, password }, me));
    expect(await go('other', 'DANA@example.test')).toBe('Email or Username are already taken');
    expect(await go('Dana', 'new@example.test')).toBe('Email or Username are already taken');
    expect(await go('dana@example.test', 'new@example.test')).toBe('Email or Username are already taken');
    expect(await go('long', 'long@example.test', 'é'.repeat(40))).toContain('72 bytes');
    expect(await go('long', 'not an address')).toContain('valid email');
  });

  it('still takes the confirmation Strapi mailed before the switch', async () => {
    const { auth, run, mails } = place();
    await auth.register({ username: 'Dana', email: 'dana@example.test', password: 'Passw0rd!' }, me);
    await run('update "users-permissions_user" set confirmation_token = \'from-strapi\'', []);
    expect((await auth.confirm({ confirmation: 'from-strapi' }, me, false)).status).toBe(302);
    expect(await why(auth.confirm({ confirmation: mails[0].token }, me, false))).toBe('Invalid token');
  });
});

describe('a session', () => {
  it('lives 90 days from the last visit', async () => {
    const { auth, clock, join } = place();
    let jwt = jwtOf(await join('Dana', 'dana@example.test'));
    clock.at += 80 * DAY;
    jwt = jwtOf(await auth.renew(jwt, {}, me));
    clock.at += 80 * DAY;
    expect(await auth.identity(jwt)).toEqual({ id: '1', username: 'Dana' });
    clock.at += 11 * DAY;
    expect(await auth.identity(jwt)).toBeNull();
    expect(SESSION_MS).toBe(90 * DAY);
  });

  it('is listed, and disconnected from another device', async () => {
    const { auth, join } = place();
    const here = jwtOf(await join('Dana', 'dana@example.test'));
    const phone = jwtOf(await auth.login({ identifier: 'Dana', password: 'Passw0rd!' }, { ...me, agent: 'Mozilla/5.0 (iPhone) Safari' }));
    const list = (await auth.sessions(here)).body.sessions as { id: string; label: string; current: boolean }[];
    expect(list.map((s) => [s.label, s.current]).sort()).toEqual([['Chrome · Windows', true], ['Safari · iPhone', false]]);
    await auth.disconnect(here, { id: list.find((s) => !s.current)!.id });
    expect(await auth.identity(phone)).toBeNull();
    expect(await auth.identity(here)).not.toBeNull();
  });

  it('of somebody else cannot be closed', async () => {
    const { auth, join } = place();
    const dana = jwtOf(await join('Dana', 'dana@example.test'));
    const ruth = jwtOf(await join('Ruth', 'ruth@example.test'));
    const id = ((await auth.sessions(ruth)).body.sessions as { id: string }[])[0].id;
    await auth.disconnect(dana, { id });
    expect(await auth.identity(ruth)).not.toBeNull();
  });

  it('opened by Strapi goes on, and becomes one that can be closed', async () => {
    const { auth, clock, join } = place();
    await join('Dana', 'dana@example.test');
    const iat = Math.floor(clock.at / 1000);
    const old = signHs256({ id: 1, iat, exp: iat + 1e6 }, SECRET);
    expect(await auth.identity(old)).toEqual({ id: '1', username: 'Dana' });
    const jwt = jwtOf(await auth.renew(old, {}, me));
    expect(verifyHs256(jwt, SECRET)).toMatchObject({ id: 1, sid: expect.any(String) });
    clock.at += 60_000;
    await auth.disconnect(jwt, { others: true });
    expect(await auth.identity(old)).toBeNull();
    expect(await auth.identity(jwt)).not.toBeNull();
  });

  it('ends with the account, with signing out, and with a forged token never begins', async () => {
    const { auth, run, join } = place();
    const jwt = jwtOf(await join('Dana', 'dana@example.test'));
    const other = jwtOf(await auth.login({ identifier: 'Dana', password: 'Passw0rd!' }, me));
    await auth.logout(other);
    expect(await auth.identity(other)).toBeNull();
    expect(await auth.identity(signHs256({ id: 1, iat: 1, exp: 9e9 }, 'another secret'))).toBeNull();
    const [head, , sig] = jwt.split('.');
    expect(await auth.identity(`${head}.${Buffer.from('{"id":2}').toString('base64url')}.${sig}`)).toBeNull();
    await run('update "users-permissions_user" set blocked = 1', []);
    expect(await auth.identity(jwt)).toBeNull();
  });

  it('bound to a device is renewed by its signature only', async () => {
    let signer: string | null = 'device-a';
    const { auth, join } = place({ deviceSigned: async () => signer });
    const jwt = jwtOf(await join('Dana', 'dana@example.test'));
    const first = (await auth.renew(jwt, {}, me)).body;
    expect(first).toMatchObject({ proof: 'welcome', jwt: expect.any(String) });
    await auth.renew(jwt, { proof: {}, challenge: first.challenge }, me);
    const asked = (await auth.renew(jwt, {}, me)).body;
    expect(asked).toEqual({ proof: 'needed', challenge: expect.any(String) });
    expect((await auth.renew(jwt, { proof: {}, challenge: asked.challenge }, me)).body.jwt).toBeTruthy();
    expect((await auth.renew(jwt, { proof: {}, challenge: '9999999999999.made-up' }, me)).body.jwt).toBeUndefined();
    signer = 'device-b';
    expect((await auth.renew(jwt, { proof: {}, challenge: asked.challenge }, me)).body.jwt).toBeUndefined();
    await auth.disconnectDevice(1, 'device-a');
    expect(await auth.identity(jwt)).toBeNull();
  });
});

describe('the password', () => {
  it('changed here disconnects everywhere else', async () => {
    const told: string[] = [];
    const { auth, join } = place({ wrote: async (_on, op, _member, fields) => void told.push(`${op} ${fields.at(-1)}`) });
    const here = jwtOf(await join('Dana', 'dana@example.test'));
    const there = jwtOf(await auth.login({ identifier: 'Dana', password: 'Passw0rd!' }, me));
    const change = (currentPassword: string, password: string) =>
      auth.changePassword(here, { currentPassword, password, passwordConfirmation: password }, me);
    expect(await why(change('wrong', 'Newpass1!'))).toBe('The provided current password is invalid');
    expect(await why(change('Passw0rd!', 'Passw0rd!'))).toContain('must be different');
    const jwt = jwtOf(await change('Passw0rd!', 'Newpass1!'));
    expect(await auth.identity(there)).toBeNull();
    expect(await auth.identity(jwt)).not.toBeNull();
    // What is kept about a member's row: which fields changed, and only for a change that happened.
    expect(told).toEqual(['create password', 'update confirmed', 'update password']);
    expect(await why(auth.login({ identifier: 'Dana', password: 'Passw0rd!' }, me))).toBe('Invalid identifier or password');
  });

  it('is reset by a code that lives an hour and works once, and says nothing about who is registered', async () => {
    const { auth, mails, clock, join } = place();
    const before = jwtOf(await join('Dana', 'dana@example.test'));
    expect(await auth.forgot({ email: 'nobody@example.test' }, me)).toEqual(await auth.forgot({ email: 'Dana@example.test' }, me));
    const code = mails.at(-1)!.token;
    const reset = (c: string) => auth.reset({ code: c, password: 'Newpass1!', passwordConfirmation: 'Newpass1!' }, me);
    expect(mails.at(-1)).toMatchObject({ kind: 'reset', to: 'dana@example.test' });
    expect(jwtOf(await reset(code))).toBeTruthy();
    expect(await auth.identity(before)).toBeNull();
    expect(await why(reset(code))).toBe('Incorrect code provided');
    await auth.forgot({ email: 'dana@example.test' }, me);
    clock.at += 61 * 60_000;
    expect(await why(reset(mails.at(-1)!.token))).toBe('Incorrect code provided');
  });

  it('cannot be guessed at length, nor a mailbox flooded', async () => {
    const { auth, mails, clock, join } = place();
    await join('Dana', 'dana@example.test');
    const guess = () => why(auth.login({ identifier: 'dana@example.test', password: 'nope' }, me));
    for (let i = 0; i < 8; i++) expect(await guess()).toBe('Invalid identifier or password');
    expect(await guess()).toContain('Too many requests');
    expect(await why(auth.login({ identifier: 'dana@example.test', password: 'Passw0rd!' }, { ...me, ip: '198.51.100.1' }))).toBe('let in');
    clock.at += 16 * 60_000;
    expect(await guess()).toBe('Invalid identifier or password');
    const n = mails.length;
    for (let i = 0; i < 9; i++) await auth.forgot({ email: 'dana@example.test' }, me);
    expect(mails.length - n).toBe(4);
  });

  it('hashed by Strapi opens the door', async () => {
    const { auth, run, join } = place();
    await join('Dana', 'dana@example.test');
    await run('update "users-permissions_user" set password = ?1', [(await hashPassword('OldOne99', 4)).replace('$2b$', '$2a$')]);
    expect(await why(auth.login({ identifier: 'dana@example.test', password: 'OldOne99' }, me))).toBe('let in');
  });
});

it('signs in with Google whoever is registered, and nobody else', async () => {
  let claims: Record<string, unknown> | null = { email: 'Dana@example.test', email_verified: true };
  const { auth, join } = place({ google: async () => claims });
  const go = () => auth.google({ idToken: 'x' }, me).then(() => 'let in', (e) => e.details.code);
  expect(await go()).toBe('no_account');
  await join('Dana', 'dana@example.test');
  expect(await go()).toBe('let in');
  claims = { email: 'dana@example.test', email_verified: false };
  expect(await go()).toBe('invalid');
});

it('names a device so that a person knows it', () => {
  expect(deviceLabel('Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile Safari/537')).toBe('Chrome · Android');
  expect(deviceLabel(null)).toBe('');
});

/** A phone, as far as a site can tell: one key pair, and the two things it says with it. */
function phone(rpID = 'example.test', origin = 'https://www.example.test') {
  const cbor = (v: unknown): Buffer => {
    const head = (major: number, n: number) =>
      n < 24 ? Buffer.from([(major << 5) | n]) : n < 256 ? Buffer.from([(major << 5) | 24, n]) : Buffer.from([(major << 5) | 25, n >> 8, n & 255]);
    if (typeof v === 'number') return v < 0 ? head(1, -1 - v) : head(0, v);
    if (typeof v === 'string') return Buffer.concat([head(3, Buffer.byteLength(v)), Buffer.from(v)]);
    if (Buffer.isBuffer(v)) return Buffer.concat([head(2, v.length), v]);
    const entries = [...(v as Map<unknown, unknown>)];
    return Buffer.concat([head(5, entries.length), ...entries.flatMap(([k, x]) => [cbor(k), cbor(x)])]);
  };
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const { x, y } = publicKey.export({ format: 'jwk' });
  const id = randomBytes(16);
  let counter = 0;
  const said = (flags: number, more = Buffer.alloc(0)) => {
    const count = Buffer.alloc(4);
    count.writeUInt32BE(++counter);
    return Buffer.concat([createHash('sha256').update(rpID).digest(), Buffer.from([flags]), count, more]);
  };
  const client = (type: string, challenge: string) => Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false }));
  const answer = (response: object) => ({ id: id.toString('base64url'), rawId: id.toString('base64url'), type: 'public-key', clientExtensionResults: {}, response });
  return {
    make(challenge: string) {
      const key = cbor(new Map<number, unknown>([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(x!, 'base64url')], [-3, Buffer.from(y!, 'base64url')]]));
      const authData = said(0x45, Buffer.concat([Buffer.alloc(16), Buffer.from([0, id.length]), id, key]));
      const attestation = cbor(new Map<string, unknown>([['fmt', 'none'], ['attStmt', new Map()], ['authData', authData]]));
      return answer({ clientDataJSON: client('webauthn.create', challenge).toString('base64url'), attestationObject: attestation.toString('base64url'), transports: ['internal'] });
    },
    use(challenge: string, flags = 0x05) {
      const [authData, clientData] = [said(flags), client('webauthn.get', challenge)];
      const signature = sign('sha256', Buffer.concat([authData, createHash('sha256').update(clientData).digest()]), privateKey);
      return answer({ clientDataJSON: clientData.toString('base64url'), authenticatorData: authData.toString('base64url'), signature: signature.toString('base64url') });
    }
  };
}

describe('a passkey', () => {
  const site = { id: 'example.test', name: 'Example', origins: ['https://www.example.test'] };
  async function withPasskey() {
    const here = place();
    const keys = createPasskeys(here.auth, site);
    const jwt = jwtOf(await here.join('Dana', 'dana@example.test'));
    const mine = phone();
    const { challenge } = (await keys.addOptions(jwt, {})).body as { challenge: string };
    await keys.add(jwt, { response: mine.make(challenge) }, me);
    const ask = async () => ((await keys.loginOptions()).body as { challenge: string }).challenge;
    return { ...here, keys, jwt, mine, ask };
  }

  it('signs its member in with no password, once for each challenge', async () => {
    const { auth, keys, mine, ask } = await withPasskey();
    const response = mine.use(await ask());
    const entered = await keys.login({ response }, me);
    expect(await auth.identity(jwtOf(entered))).toEqual({ id: '1', username: 'Dana' });
    expect(await why(keys.login({ response }, me))).toBe('Passkey refused');
  });

  it('is refused from another site, without an unlock, and for a challenge that is not ours', async () => {
    const { keys, jwt, mine, ask } = await withPasskey();
    expect(await why(keys.login({ response: mine.use(randomBytes(32).toString('base64url')) }, me))).toBe('Passkey refused');
    expect(await why(keys.login({ response: mine.use(await ask(), 0x01) }, me))).toBe('Passkey refused');
    expect(await why(keys.login({ response: phone().use(await ask()) }, me))).toBe('Passkey refused');
    const elsewhere = phone('evil.test', 'https://evil.test');
    const { challenge } = (await keys.addOptions(jwt, {})).body as { challenge: string };
    expect(await why(keys.add(jwt, { response: elsewhere.make(challenge) }, me))).toBe('Passkey refused');
  });

  it('is added by somebody who has just signed in or gives the password, and stops working when removed', async () => {
    const { clock, keys, jwt, mine, ask } = await withPasskey();
    clock.at += DAY;
    expect(await why(keys.addOptions(jwt, {}))).toContain('current password');
    expect(await why(keys.addOptions(jwt, { password: 'Passw0rd!' }))).toBe('let in');
    const { passkeys } = (await keys.list(jwt)).body as { passkeys: { id: string }[] };
    await keys.remove(jwt, { id: passkeys[0].id });
    expect(await why(keys.login({ response: mine.use(await ask()) }, me))).toBe('Passkey refused');
  });
});
