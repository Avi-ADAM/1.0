-- The role our own write door and accounts module use (docs/inprogress/PLAN_OWN_DATA_LAYER.md §6, §9).
-- Run by data-writer.sh on the server, after own-tables.sql; safe to run again.
--
--   psql -v ON_ERROR_STOP=1 -v pass="'…'" -d tov -f data-writer.sql
--
-- The rows of the site's tables and of our own two schemas. No structure, and
-- nothing of Strapi's administration: its accounts, tokens and settings.
\set QUIET on
select 'create role data_writer login' where not exists (select 1 from pg_roles where rolname = 'data_writer') \gexec
alter role data_writer with login nosuperuser nocreatedb nocreaterole password :pass;
alter role data_writer connection limit 20;

select format('grant connect on database %I to data_writer', current_database()) \gexec
grant usage on schema public, auth, own to data_writer;
grant select, insert, update, delete on all tables in schema public, auth, own to data_writer;
grant usage, select on all sequences in schema public, auth, own to data_writer;

-- Tables a later release adds are created by Strapi's own role.
select format('alter default privileges for role %I in schema public grant select, insert, update, delete on tables to data_writer', tableowner),
       format('alter default privileges for role %I in schema public grant usage, select on sequences to data_writer', tableowner)
  from pg_tables where schemaname = 'public' and tablename = 'projects' \gexec

select format('revoke all on table public.%I from data_writer', tablename)
  from pg_tables
 where schemaname = 'public'
   and (tablename like 'admin\_%' or tablename like 'strapi\_%') \gexec
-- Which roles there are and what each may do is read by our door, and changed by nobody here.
select format('revoke insert, update, delete on table public.%I from data_writer', tablename)
  from pg_tables where schemaname = 'public'
   and (tablename in ('up_roles', 'users-permissions_role') or tablename like 'up\_permissions%') \gexec
-- The log of writes only grows.
revoke update, delete, truncate on own.audit from data_writer;
