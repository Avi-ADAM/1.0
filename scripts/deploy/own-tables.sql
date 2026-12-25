-- The site's own tables (docs/inprogress/PLAN_OWN_DATA_LAYER.md §3, §6).
-- Not in `public`: Strapi drops the tables there that it does not know.
-- Instants are milliseconds, so that the tests can run these same statements on SQLite.
create schema if not exists auth;
create schema if not exists own;

-- One row for each sign-in that is still open, or was closed lately. `id` is the `sid` of its token.
create table if not exists auth.sessions (
  id text primary key,
  user_id integer not null,
  how text not null,
  label text,
  device text,
  created_at bigint not null,
  seen_at bigint not null,
  expires_at bigint not null,
  revoked_at bigint
);
create index if not exists auth_sessions_user on auth.sessions (user_id);

-- Tokens that carry no `sid` (Strapi's) are refused when older than this.
create table if not exists auth.accounts (
  user_id integer primary key,
  valid_after bigint not null
);

-- Single-use secrets sent by mail or handed to a browser: only their hash is kept.
create table if not exists auth.codes (
  hash text primary key,
  kind text not null,
  user_id integer,
  data text,
  expires_at bigint not null
);
create index if not exists auth_codes_user on auth.codes (user_id, kind);

-- What is counted against a limit: failed sign-ins, mails asked for.
create table if not exists auth.attempts (
  key text not null,
  at bigint not null
);
create index if not exists auth_attempts_key on auth.attempts (key, at);

create table if not exists auth.passkeys (
  id text primary key,
  user_id integer not null,
  public_key text not null,
  counter bigint not null,
  transports text,
  label text,
  person_key text,
  created_at bigint not null,
  used_at bigint
);
create index if not exists auth_passkeys_user on auth.passkeys (user_id);

-- One line for every row our write door wrote (src/lib/dataLayer/audit.ts). `id` sorts by time.
-- `actor` is a user's id, `caller` the kind of token, `space` whose row it is. Names of fields, never values.
create table if not exists own.audit (
  id text primary key,
  at bigint not null,
  actor text,
  caller text not null,
  via text,
  action text,
  request text,
  op text not null,
  type text not null,
  row_id integer not null,
  space text,
  fields text
);
create index if not exists own_audit_row on own.audit (type, row_id);
create index if not exists own_audit_space on own.audit (space, id);
