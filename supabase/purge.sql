-- À coller après schema.sql dans Supabase : SQL Editor > New query > Run.
-- Efface chaque nuit les comptes sans passage depuis 2 ans, comme annoncé dans la page Confidentialité.

create extension if not exists pg_cron;

-- Sans effet si schema.sql vient d'être lancé ; utile s'il l'a été avant le 27 décembre 2026.
alter table public.profils add column if not exists vu_le date not null default current_date;

create or replace function public.purger_comptes() returns integer language sql security definer set search_path = ''
as $$
  with efface as (
    delete from auth.users u
    where u.created_at < now() - interval '2 years'
      and not exists (select 1 from public.profils p where p.user_id = u.id and p.vu_le >= current_date - interval '2 years')
      and not exists (select 1 from public.admins a where a.user_id = u.id)
    returning 1
  ) select count(*)::integer from efface
$$;
revoke execute on function public.purger_comptes() from public, anon, authenticated;

select cron.schedule('purger-comptes', '30 3 * * *', 'select public.purger_comptes()');
