-- The role our own data engine reads with (docs/inprogress/PLAN_OWN_DATA_LAYER.md §8).
-- Run by data-reader.sh on the server; safe to run again.
--
--   psql -v ON_ERROR_STOP=1 -v pass="'…'" -d tov -f data-reader.sql
--
-- SELECT on the site's tables and nothing else. Strapi's admin accounts, tokens
-- and permissions are not granted at all, and of the users table every column
-- but the password hash and the two one-time tokens. What each of the site's own
-- roles may do (up_permissions) is readable: DATA_ENGINE=own holds members to it.
\set QUIET on
select 'create role data_reader login' where not exists (select 1 from pg_roles where rolname = 'data_reader') \gexec
alter role data_reader with login nosuperuser nocreatedb nocreaterole password :pass;
alter role data_reader set default_transaction_read_only = on;
alter role data_reader connection limit 25;

select format('grant connect on database %I to data_reader', current_database()) \gexec
grant usage on schema public to data_reader;
grant select on all tables in schema public to data_reader;

-- Tables a later release adds are created by Strapi's own role.
select format('alter default privileges for role %I in schema public grant select on tables to data_reader', tableowner)
  from pg_tables where schemaname = 'public' and tablename = 'projects' \gexec

-- Strapi's own machinery, and the keys members entrusted to the site.
select format('revoke all on table public.%I from data_reader', tablename)
  from pg_tables
 where schemaname = 'public'
   and (tablename like 'admin\_%' or tablename like 'strapi\_%'
        or tablename in ('ai_keys', 'api_keys')) \gexec

select format('revoke all on table public.%I from data_reader', table_name),
       format('grant select (%s) on table public.%I to data_reader',
              string_agg(quote_ident(column_name), ', ' order by ordinal_position), table_name)
  from information_schema.columns
 where table_schema = 'public'
   and table_name in (select table_name from information_schema.columns
                       where table_schema = 'public' and column_name = 'reset_password_token'
                         and table_name not like 'admin\_%')
   and column_name not in ('password', 'reset_password_token', 'confirmation_token')
 group by table_name \gexec
