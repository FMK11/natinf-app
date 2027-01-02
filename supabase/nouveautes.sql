-- Encart « Nouveautés » de l'accueil, géré par l'administrateur. À coller après schema.sql
-- dans Supabase : SQL Editor > + > Run. Peut être relancé sans risque : vos annonces ne sont pas effacées.
-- « perso-… » : annonce. « modif:… » : nouveauté automatique modifiée. « suppr:… » : supprimée. Tout autre identifiant : masquée.

create table if not exists public.nouveautes (
  id text primary key check (id ~ '^[A-Za-z0-9:-]+$' and char_length(id) <= 80),
  rubrique text not null check (rubrique in ('outils', 'legislation', 'natinf', 'informations')),
  titre text not null check (char_length(titre) between 2 and 120),
  detail text not null default '' check (char_length(detail) <= 1000),
  lien text not null default '' check (char_length(lien) <= 300 and (lien = '' or lien ~ '^/([^/[:space:]][^[:space:]]*)?$' or lien ~ '^https://[^[:space:]/]+\.[^[:space:]]+$')),
  natinfs integer[] not null default '{}' check (cardinality(natinfs) <= 20 and array_position(natinfs, null) is null and 1 <= all (natinfs) and 999999 >= all (natinfs)),
  le date not null default current_date,
  fin date check (fin is null or fin >= le),
  masque boolean not null default false
);
-- Table créée avant la v.4.17.1 : la limite passe de 300 à 1 000 caractères.
alter table public.nouveautes drop constraint if exists nouveautes_detail_check;
alter table public.nouveautes add constraint nouveautes_detail_check check (char_length(detail) <= 1000);

-- Tout le monde lit, seul un administrateur écrit.
alter table public.nouveautes enable row level security;
revoke all on public.nouveautes from anon, authenticated;
grant select on public.nouveautes to anon, authenticated;
grant insert, update, delete on public.nouveautes to authenticated;
drop policy if exists "lire les nouveautes" on public.nouveautes;
create policy "lire les nouveautes" on public.nouveautes for select to anon, authenticated using (true);
drop policy if exists "admin ajoute une nouveaute" on public.nouveautes;
create policy "admin ajoute une nouveaute" on public.nouveautes for insert to authenticated with check (public.est_admin());
drop policy if exists "admin modifie une nouveaute" on public.nouveautes;
create policy "admin modifie une nouveaute" on public.nouveautes for update to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "admin supprime une nouveaute" on public.nouveautes;
create policy "admin supprime une nouveaute" on public.nouveautes for delete to authenticated using (public.est_admin());
