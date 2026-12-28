-- Listes communes, tenues par l'administrateur et visibles de tous. À coller après schema.sql
-- dans Supabase : SQL Editor > + > Run. Peut être relancé sans risque : vos listes ne sont pas remplacées.
-- Les listes personnelles ne sont pas ici : elles restent sur l'appareil de chacun.

create table if not exists public.listes (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 60),
  titre text not null check (char_length(titre) between 2 and 60),
  sous_titre text not null default '' check (char_length(sous_titre) <= 120),
  natinfs integer[] not null check (cardinality(natinfs) between 1 and 80 and array_position(natinfs, null) is null and 1 <= all (natinfs) and 999999 >= all (natinfs)),
  ordre integer not null default 0,
  maj_le timestamptz not null default now()
);

create or replace function public.dater_liste() returns trigger language plpgsql set search_path = ''
as $$ begin new.maj_le := now(); return new; end $$;
drop trigger if exists dater_liste on public.listes;
create trigger dater_liste before insert or update of titre, sous_titre, natinfs on public.listes
  for each row execute function public.dater_liste();

-- Tout le monde lit, seul un administrateur écrit.
alter table public.listes enable row level security;
revoke all on public.listes from anon, authenticated;
grant select on public.listes to anon, authenticated;
grant insert (id, titre, sous_titre, natinfs, ordre), update (titre, sous_titre, natinfs, ordre), delete on public.listes to authenticated;
drop policy if exists "lire les listes" on public.listes;
create policy "lire les listes" on public.listes for select to anon, authenticated using (true);
drop policy if exists "admin ajoute une liste" on public.listes;
create policy "admin ajoute une liste" on public.listes for insert to authenticated with check (public.est_admin());
drop policy if exists "admin modifie une liste" on public.listes;
create policy "admin modifie une liste" on public.listes for update to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "admin supprime une liste" on public.listes;
create policy "admin supprime une liste" on public.listes for delete to authenticated using (public.est_admin());
