/**
 * Accounts and sessions without Strapi (docs/inprogress/PLAN_OWN_DATA_LAYER.md §6).
 *
 * It works on Strapi's own users table, its bcrypt hashes and its JWT secret, and
 * answers with the same bodies and the same error texts. That is what lets it be
 * switched on and off (AUTH_ENGINE) without anybody signing in again, and every
 * caller of /api/auth stay as it is.
 *
 * What it adds: a session is a row. It lives 90 days from the last visit, the
 * member sees where they are signed in and can disconnect any of it, and a new
 * password disconnects everything else.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { decode, quote as q, type Dialect, type Row, type Run } from '$lib/dataLayer/dialect';
import { modelOf } from '$lib/dataLayer/model';
import { createWriter } from '$lib/dataLayer/write';
import { signHs256, verifyHs256 } from './hs256';
import { hashPassword, passwordHolds, weakness } from './password';

const USER = 'plugin::users-permissions.user';
const ROLE = 'plugin::users-permissions.role';
const users = q(modelOf(USER).table);

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
export const SESSION_MS = 90 * DAY;
/** A mail to confirm an address is opened whenever; one to reset a password, now. */
const CONFIRM_MS = 14 * DAY;
const RESET_MS = HOUR;
const CHALLENGE_MS = 5 * MINUTE;

export type Member = {
  id: number; username: string; email: string; confirmed: boolean; blocked: boolean; lang: string | null;
};
export type Asker = { ip?: string | null; agent?: string | null; lang?: string | null };
export type Answer = { status: number; body: Record<string, unknown> };
export type How = 'password' | 'google' | 'mail' | 'passkey' | 'strapi';
export type Mail = { kind: 'confirm' | 'reset'; to: string; lang: string | null; token: string };

export type Deps = {
  /** One statement on its own, and several that are kept or dropped together. */
  run: Run;
  tx: <T>(fn: (run: Run) => Promise<T>) => Promise<T>;
  dialect: Dialect;
  secret: string;
  mail: (m: Mail) => void;
  /** What Google signed about this token, or null when it did not. Absent: sign-in with Google is off. */
  google?: (idToken: string) => Promise<{ email?: unknown; email_verified?: unknown } | null>;
  /** Does this signed object come from a device of that member? */
  deviceSigned?: (proof: unknown, member: number, challenge: string) => Promise<string | null>;
  /** Told of every change to a member's row, inside the transaction that made it. */
  wrote?: (on: Run, op: 'create' | 'update', member: number, fields: string[]) => Promise<void>;
  now?: () => number;
  rounds?: number;
};

/** A "no" in the shape Strapi gives it, so the screens that read it need no change. */
export class Refused extends Error {
  constructor(message: string, readonly status = 400, readonly error = 'ApplicationError', readonly details: Record<string, unknown> = {}) {
    super(message);
  }
}

const sha = (s: string) => createHash('sha256').update(s).digest('base64url');
export const secretToken = (bytes = 32) => randomBytes(bytes).toString('base64url');
const text = (v: unknown, max = 200): string => (typeof v === 'string' && v.length <= max ? v : '');

/** "Chrome · Windows": enough for a person to know which of their own it is. */
export function deviceLabel(agent: string | null | undefined): string {
  const a = agent ?? '';
  const one = (pairs: [RegExp, string][]) => pairs.find(([re]) => re.test(a))?.[1];
  const browser = one([[/Edg/, 'Edge'], [/OPR|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']]);
  const system = one([[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac OS/, 'Mac'], [/CrOS/, 'ChromeOS'], [/Linux/, 'Linux']]);
  return [browser, system].filter(Boolean).join(' · ');
}

export type Auth = ReturnType<typeof createAuth>;

export function createAuth(deps: Deps) {
  const { run, tx, dialect: d, secret } = deps;
  const now = deps.now ?? Date.now;

  // ── Members ──────────────────────────────────────────────────────────────

  const FIELDS = 'id, username, email, confirmed, blocked, lang, password';
  type Stored = Member & { password: string | null };
  const memberOf = (r: Row | undefined): Stored | null => r ? {
    id: Number(r.id), username: String(r.username ?? ''), email: String(r.email ?? ''),
    confirmed: decode('boolean', r.confirmed) === true, blocked: decode('boolean', r.blocked) === true,
    lang: (r.lang as string | null) ?? null, password: (r.password as string | null) ?? null
  } : null;

  const byId = async (id: number, on = run) => memberOf((await on(`select ${FIELDS} from ${users} where id = $1`, [id]))[0]);
  const byEmail = async (email: string) =>
    memberOf((await run(`select ${FIELDS} from ${users} where email = $1 and provider = 'local' order by id limit 1`, [email.trim().toLowerCase()]))[0]);
  /** An address wins over a name that was made to look like one. */
  const byIdentifier = async (v: string) => (await byEmail(v)) ??
    memberOf((await run(`select ${FIELDS} from ${users} where username = $1 and provider = 'local' order by id limit 1`, [v]))[0]);

  const shown = (m: Member) => ({ id: m.id, username: m.username, email: m.email, confirmed: m.confirmed, blocked: m.blocked, lang: m.lang });

  function mayEnter(m: Member) {
    if (!m.confirmed) throw new Refused('Your account email is not confirmed');
    if (m.blocked) throw new Refused('Your account has been blocked by an administrator');
  }

  // ── Limits ───────────────────────────────────────────────────────────────

  type Limit = [key: string, most: number, within: number];
  /** Names and addresses are counted by their hash: the table says nothing about anyone. */
  async function withinLimits(limits: Limit[], refuse = true): Promise<boolean> {
    for (const [key, most, within] of limits) {
      const [row] = await run('select count(*) n from auth.attempts where key = $1 and at > $2', [sha(key), now() - within]);
      if (Number(row.n) < most) continue;
      if (refuse) throw new Refused('Too many requests, please try again later.', 429, 'RateLimitError');
      return false;
    }
    return true;
  }
  async function count(limits: Limit[]) {
    for (const [key] of limits) await run('insert into auth.attempts (key, at) values ($1, $2)', [sha(key), now()]);
  }
  const mailLimits = (kind: string, email: string, who: Asker): Limit[] => [
    [`${kind}:${email}`, 4, HOUR], ...(who.ip ? [[`${kind}-ip:${who.ip}`, 20, HOUR] as Limit] : [])
  ];

  // ── Codes ────────────────────────────────────────────────────────────────

  async function newCode(on: Run, kind: string, user: number | null, lives: number, data: string | null = null): Promise<string> {
    const token = secretToken();
    await on('insert into auth.codes (hash, kind, user_id, data, expires_at) values ($1, $2, $3, $4, $5)', [sha(token), kind, user, data, now() + lives]);
    return token;
  }
  /** Taken once: whoever asks second finds nothing. */
  async function takeCode(on: Run, kind: string, token: string): Promise<{ user: number | null; data: string | null } | null> {
    const [row] = await on('delete from auth.codes where hash = $1 and kind = $2 returning user_id, data, expires_at', [sha(token), kind]);
    if (!row || Number(row.expires_at) < now()) return null;
    return { user: row.user_id === null ? null : Number(row.user_id), data: (row.data as string | null) ?? null };
  }

  // ── Sessions ─────────────────────────────────────────────────────────────

  const tokenOf = (user: number, sid: string) => {
    const iat = Math.floor(now() / 1000);
    return signHs256({ id: user, sid, iat, exp: iat + SESSION_MS / 1000 }, secret);
  };

  async function open(on: Run, member: Member, how: How, who: Asker): Promise<string> {
    const sid = secretToken(16);
    await on(
      'insert into auth.sessions (id, user_id, how, label, created_at, seen_at, expires_at) values ($1, $2, $3, $4, $5, $5, $6)',
      [sid, member.id, how, deviceLabel(who.agent), now(), now() + SESSION_MS]
    );
    // What nobody will look at again goes with somebody's sign-in, so nothing has to be scheduled.
    await on('delete from auth.sessions where user_id = $1 and (expires_at < $2 or revoked_at < $2)', [member.id, now() - 30 * DAY]);
    await on('delete from auth.attempts where at < $1', [now() - DAY]);
    await on('delete from auth.codes where expires_at < $1', [now() - DAY]);
    return tokenOf(member.id, sid);
  }
  const signedIn = (member: Member, jwt: string): Answer => ({ status: 200, body: { jwt, user: shown(member) } });

  type Claims = { user: number; sid: string | null; iat: number };
  function claimsOf(jwt: string | null | undefined): Claims | null {
    const c = jwt ? verifyHs256(jwt, secret) : null;
    const user = Number(c?.id);
    if (!c || !Number.isSafeInteger(user) || user <= 0) return null;
    if (typeof c.exp === 'number' && c.exp * 1000 < now()) return null;
    return { user, sid: typeof c.sid === 'string' ? c.sid : null, iat: Number(c.iat) || 0 };
  }

  /** The session behind a token, if it is still open. A token of Strapi's has no row, only an owner. */
  async function sessionOf(jwt: string | null | undefined): Promise<{ claims: Claims; member: Member; device: string | null } | null> {
    const claims = claimsOf(jwt);
    if (!claims) return null;
    const [row] = await run(
      `select u.id, u.username, u.email, u.confirmed, u.blocked, u.lang, a.valid_after, s.id sid, s.device, s.expires_at, s.revoked_at from ${users} u` +
        ' left join auth.accounts a on a.user_id = u.id left join auth.sessions s on s.user_id = u.id and s.id = $2 where u.id = $1',
      [claims.user, claims.sid ?? '']
    );
    const member = memberOf(row);
    if (!row || !member || member.blocked) return null;
    if (claims.sid) {
      if (!row.sid || row.revoked_at !== null || Number(row.expires_at) < now()) return null;
    } else if (row.valid_after !== null && claims.iat * 1000 < Number(row.valid_after)) return null;
    return { claims, member, device: (row.device as string | null) ?? null };
  }

  async function mustBeOpen(jwt: string | null | undefined, message = 'Missing or invalid credentials') {
    const s = await sessionOf(jwt);
    if (!s) throw new Refused(message, 401, 'UnauthorizedError');
    return s;
  }

  /** Every other way in is closed: the rows, and the tokens that have none. */
  async function closeOthers(on: Run, user: number, but: string | null) {
    await on('update auth.sessions set revoked_at = $1 where user_id = $2 and revoked_at is null and id <> $3', [now(), user, but ?? '']);
    await on('insert into auth.accounts (user_id, valid_after) values ($1, $2) on conflict (user_id) do update set valid_after = excluded.valid_after', [user, now()]);
  }

  /** Bound to the session and to five minutes, and kept nowhere. */
  function challengeFor(sid: string, until = now() + CHALLENGE_MS): string {
    return `${until}.${createHmac('sha256', secret).update(`session-proof|${sid}|${until}`).digest('base64url')}`;
  }
  function challengeHolds(sid: string, challenge: string): boolean {
    const until = Number(challenge.split('.')[0]);
    const [a, b] = [Buffer.from(challenge), Buffer.from(challengeFor(sid, until))];
    return until > now() && a.length === b.length && timingSafeEqual(a, b);
  }

  const setPassword = async (on: Run, user: number, hash: string, more = '') => {
    await on(`update ${users} set password = $1, updated_at = $2${more} where id = $3`, [hash, new Date(now()).toISOString().replace('T', ' ').replace('Z', ''), user]);
    await deps.wrote?.(on, 'update', user, ['password']);
  };

  const api = {
    // ── Ways in ────────────────────────────────────────────────────────────

    async login(body: Data, who: Asker): Promise<Answer> {
      const identifier = text(body.identifier).trim();
      const password = text(body.password, 1000);
      if (!identifier || !password) throw new Refused('Invalid identifier or password', 400, 'ValidationError');
      const name = identifier.toLowerCase();
      const limits: Limit[] = [
        [`in:${name}|${who.ip ?? ''}`, 8, 15 * MINUTE], [`in:${name}`, 100, HOUR],
        ...(who.ip ? [[`in-ip:${who.ip}`, 60, 15 * MINUTE] as Limit] : [])
      ];
      await withinLimits(limits);
      const member = await byIdentifier(identifier);
      if (!(await passwordHolds(password, member?.password)) || !member) {
        await count(limits);
        throw new Refused('Invalid identifier or password', 400, 'ValidationError');
      }
      mayEnter(member);
      return signedIn(member, await tx((on) => open(on, member, 'password', who)));
    },

    async register(body: Data, who: Asker): Promise<Answer> {
      const username = text(body.username).trim();
      const email = text(body.email, 254).trim().toLowerCase();
      if (username.length < 3) throw new Refused('username must be at least 3 characters', 400, 'ValidationError');
      if (!/^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]+$/.test(email)) throw new Refused('email must be a valid email', 400, 'ValidationError');
      const weak = weakness(body.password);
      if (weak) throw new Refused(weak, 400, 'ValidationError');
      const limits: Limit[] = who.ip ? [[`new-ip:${who.ip}`, 20, HOUR]] : [];
      await withinLimits(limits);
      await count(limits);

      const hash = await hashPassword(body.password as string, deps.rounds);
      const { member, token } = await tx(async (on) => {
        // Two clicks on one button are two requests at once, and the address has no unique index.
        if (d.name === 'postgres') await on("select pg_advisory_xact_lock(hashtext('auth.register'))", []);
        const taken = await on(`select 1 one from ${users} where email in ($1, $2) or username in ($1, $2) limit 1`, [email, username]);
        if (taken.length) throw new Refused('Email or Username are already taken');
        const [role] = await on(`select id from ${q(modelOf(ROLE).table)} where type = 'authenticated' limit 1`, []);
        if (!role) throw new Refused('Impossible to find the default role', 500);

        const writer = createWriter(on, d);
        const data: Data = { username, email, provider: 'local', confirmed: false, role: Number(role.id) };
        if (body.cuntries) data.cuntries = body.cuntries;
        // A signature of the agreement belongs to one account: naming somebody else's takes nothing from them.
        const signature = Number(body.chezin);
        if (Number.isSafeInteger(signature) && signature > 0) {
          const { link, from, to } = modelOf(USER).attrs.chezin as { link: string; from: string; to: string };
          const held = await on(`select ${q(from)} from ${q(link)} where ${q(to)} = $1`, [signature]);
          if (!held.length) data.chezin = signature;
        }
        const id = await writer.create(USER, data, { password: hash });
        await deps.wrote?.(on, 'create', id, [...Object.keys(data), 'password']);
        return { member: (await byId(id, on))!, token: await newCode(on, 'confirm', id, CONFIRM_MS) };
      });
      deps.mail({ kind: 'confirm', to: member.email, lang: member.lang ?? who.lang ?? null, token });
      return { status: 200, body: { user: shown(member) } };
    },

    /** Marks the address as its owner's. With `enter`, signs them in too, as a link in a mail would. */
    async confirm(body: Data, who: Asker, enter: boolean): Promise<Answer> {
      const token = text(body.confirmation);
      const spent = () => new Refused('Invalid token', 400, enter ? 'BadRequestError' : 'ValidationError');
      if (!token) throw spent();
      return tx(async (on) => {
        const code = await takeCode(on, 'confirm', token);
        // A mail Strapi sent before the switch carries a token of its own.
        const id = code?.user ?? Number((await on(`select id from ${users} where confirmation_token = $1`, [token]))[0]?.id);
        const member = id ? await byId(id, on) : null;
        if (!member) throw spent();
        if (enter && member.blocked) throw new Refused('Your account has been blocked by an administrator');
        await on(`update ${users} set confirmed = $1, confirmation_token = null where id = $2`, [d.bind(true), member.id]);
        await deps.wrote?.(on, 'update', member.id, ['confirmed']);
        await on("delete from auth.codes where user_id = $1 and kind = 'confirm'", [member.id]);
        member.confirmed = true;
        return enter ? signedIn(member, await open(on, member, 'mail', who)) : { status: 302, body: {} };
      });
    },

    async resendConfirmation(body: Data, who: Asker): Promise<Answer> {
      const email = text(body.email, 254).trim().toLowerCase();
      const member = email ? await byEmail(email) : null;
      const sent: Answer = { status: 200, body: { email, sent: true } };
      if (!member) return sent;
      if (member.confirmed) throw new Refused('Already confirmed');
      if (member.blocked) throw new Refused('User blocked');
      const limits = mailLimits('confirm', email, who);
      if (!(await withinLimits(limits, false))) return sent;
      await count(limits);
      deps.mail({ kind: 'confirm', to: member.email, lang: member.lang ?? who.lang ?? null, token: await newCode(run, 'confirm', member.id, CONFIRM_MS) });
      return sent;
    },

    /** Somebody already registered, by the address Google verified. It never makes an account: joining goes through the agreement. */
    async google(body: Data, who: Asker): Promise<Answer> {
      if (!deps.google) throw new Refused('Not Found', 404, 'NotFoundError');
      const no = (code: string) => new Refused('Google sign-in refused', 400, 'BadRequestError', { code });
      const claims = body.idToken ? await deps.google(text(body.idToken, 8192)) : null;
      if (!claims || claims.email_verified !== true || typeof claims.email !== 'string') throw no('invalid');
      const member = await byEmail(claims.email);
      if (!member) throw no('no_account');
      if (member.blocked) throw no('blocked');
      if (!member.confirmed) throw no('not_confirmed');
      return signedIn(member, await tx((on) => open(on, member, 'google', who)));
    },

    // ── The password ───────────────────────────────────────────────────────

    async forgot(body: Data, who: Asker): Promise<Answer> {
      const done: Answer = { status: 200, body: { ok: true } };
      const email = text(body.email, 254).trim().toLowerCase();
      const limits = mailLimits('reset', email, who);
      // Whatever the reason for sending nothing, the answer is the same.
      if (!email || !(await withinLimits(limits, false))) return done;
      await count(limits);
      const member = await byEmail(email);
      if (!member || member.blocked) return done;
      deps.mail({ kind: 'reset', to: member.email, lang: member.lang ?? who.lang ?? null, token: await newCode(run, 'reset', member.id, RESET_MS) });
      return done;
    },

    async reset(body: Data, who: Asker): Promise<Answer> {
      if (body.password !== body.passwordConfirmation) throw new Refused('Passwords do not match', 400, 'ValidationError');
      const weak = weakness(body.password);
      if (weak) throw new Refused(weak, 400, 'ValidationError');
      const hash = await hashPassword(body.password as string, deps.rounds);
      return tx(async (on) => {
        const code = await takeCode(on, 'reset', text(body.code));
        const member = code?.user ? await byId(code.user, on) : null;
        if (!member) throw new Refused('Incorrect code provided', 400, 'ValidationError');
        if (member.blocked) throw new Refused('Your account has been blocked by an administrator');
        // The code came to the mailbox, so the mailbox is theirs.
        await setPassword(on, member.id, hash, `, confirmed = ${d.name === 'postgres' ? 'true' : '1'}, reset_password_token = null`);
        await on('delete from auth.codes where user_id = $1', [member.id]);
        await closeOthers(on, member.id, null);
        return signedIn({ ...member, confirmed: true }, await open(on, member, 'mail', who));
      });
    },

    async changePassword(jwt: string | null | undefined, body: Data, who: Asker): Promise<Answer> {
      const { claims, member } = await mustBeOpen(jwt, 'You must be authenticated to reset your password');
      if (body.password !== body.passwordConfirmation) throw new Refused('Passwords do not match', 400, 'ValidationError');
      const weak = weakness(body.password);
      if (weak) throw new Refused(weak, 400, 'ValidationError');
      const limits: Limit[] = [[`change:${member.id}`, 10, HOUR]];
      await withinLimits(limits);
      const stored = await byId(member.id);
      if (!(await passwordHolds(text(body.currentPassword, 1000), stored?.password))) {
        await count(limits);
        throw new Refused('The provided current password is invalid', 400, 'ValidationError');
      }
      if (body.currentPassword === body.password) throw new Refused('Your new password must be different than your current password', 400, 'ValidationError');
      const hash = await hashPassword(body.password as string, deps.rounds);
      return tx(async (on) => {
        await setPassword(on, member.id, hash);
        await closeOthers(on, member.id, claims.sid);
        return signedIn(member, claims.sid ? tokenOf(member.id, claims.sid) : await open(on, member, 'password', who));
      });
    },

    // ── The open session ───────────────────────────────────────────────────

    async identity(jwt: string | null | undefined): Promise<{ id: string; username: string } | null> {
      const s = await sessionOf(jwt);
      return s && { id: String(s.member.id), username: s.member.username };
    },

    /**
     * Another 90 days, asked for once a day by the page. A session that a device
     * put its key on is renewed only with that key's signature: a cookie copied
     * elsewhere still ends on its own day.
     */
    async renew(jwt: string | null | undefined, body: Data, who: Asker): Promise<Answer> {
      const { claims, member, device } = await mustBeOpen(jwt);
      if (!claims.sid) return signedIn(member, await tx((on) => open(on, member, 'strapi', who)));
      const sid = claims.sid;
      const challenge = text(body.challenge);
      const by = body.proof && deps.deviceSigned && challengeHolds(sid, challenge)
        ? await deps.deviceSigned(body.proof, member.id, challenge) : null;
      if (device && by !== device) return { status: 200, body: { proof: 'needed', challenge: challengeFor(sid) } };
      await run('update auth.sessions set seen_at = $1, expires_at = $2, device = $3, label = coalesce(nullif($4, \'\'), label) where id = $5',
        [now(), now() + SESSION_MS, by ?? device, deviceLabel(who.agent), sid]);
      // An unbound one is invited to bind; it was renewed all the same.
      return { status: 200, body: { jwt: tokenOf(member.id, sid), user: shown(member), ...(device || by ? {} : { proof: 'welcome', challenge: challengeFor(sid) }) } };
    },

    async sessions(jwt: string | null | undefined): Promise<Answer> {
      const { claims, member } = await mustBeOpen(jwt);
      const rows = await run(
        'select id, how, label, device, created_at, seen_at from auth.sessions where user_id = $1 and revoked_at is null and expires_at > $2 order by seen_at desc',
        [member.id, now()]
      );
      return {
        status: 200,
        body: {
          sessions: rows.map((r) => ({
            id: r.id, how: r.how, label: r.label, bound: Boolean(r.device), current: r.id === claims.sid,
            createdAt: Number(r.created_at), seenAt: Number(r.seen_at)
          }))
        }
      };
    },

    /** One of the member's own, or `others`: all but the one that asks. */
    async disconnect(jwt: string | null | undefined, body: Data): Promise<Answer> {
      const { claims, member } = await mustBeOpen(jwt);
      if (body.others === true) await tx((on) => closeOthers(on, member.id, claims.sid));
      else await run('update auth.sessions set revoked_at = $1 where id = $2 and user_id = $3 and revoked_at is null', [now(), text(body.id), member.id]);
      return { status: 200, body: { ok: true } };
    },

    /** The sessions a signing device was put on end with it. */
    async disconnectDevice(user: number, device: string) {
      await run('update auth.sessions set revoked_at = $1 where user_id = $2 and device = $3 and revoked_at is null', [now(), user, device]);
    },

    async logout(jwt: string | null | undefined) {
      const claims = claimsOf(jwt);
      if (claims?.sid) await run('update auth.sessions set revoked_at = $1 where id = $2 and user_id = $3', [now(), claims.sid, claims.user]);
    },

    /** Would this sign-in have been let through? For the trial run beside Strapi: it writes nothing. */
    async wouldEnter(body: Data): Promise<string> {
      const member = await byIdentifier(text(body.identifier).trim());
      if (!(await passwordHolds(text(body.password, 1000), member?.password)) || !member) return 'Invalid identifier or password';
      try {
        mayEnter(member);
        return 'ok';
      } catch (e) {
        return (e as Error).message;
      }
    }
  };

  return { ...api, parts: { run, tx, d, now, byId, open, signedIn, mustBeOpen, mayEnter, newCode, takeCode } };
}

type Data = Record<string, unknown>;
