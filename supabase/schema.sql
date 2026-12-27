-- À coller une fois dans Supabase : SQL Editor > New query > Run.

create table public.profils (
  user_id uuid primary key references auth.users on delete cascade,
  pseudo text not null unique check (char_length(pseudo) between 2 and 40),
  profession text not null check (char_length(profession) between 2 and 80),
  nom text check (char_length(nom) <= 80),
  prenom text check (char_length(prenom) <= 80),
  created_at timestamptz not null default now(),
  vu_le date not null default current_date
);
create table public.admins (user_id uuid primary key references auth.users on delete cascade);
create table public.suggestions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profils on delete cascade,
  natinf integer check (natinf between 1 and 999999),
  type text not null check (type in ('erreur', 'amelioration', 'evolution', 'autre')),
  message text not null check (char_length(message) between 5 and 2000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reponse text check (char_length(reponse) <= 2000),
  created_at timestamptz not null default now()
);
create table public.consultations (
  jour date not null default current_date,
  natinf integer not null,
  total integer not null default 1,
  primary key (jour, natinf)
);

create function public.est_admin() returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

alter table public.profils enable row level security;
alter table public.admins enable row level security;
alter table public.suggestions enable row level security;
alter table public.consultations enable row level security;

-- Droits minimaux : le statut et la réponse ne peuvent pas être fixés à l'envoi,
-- et la table admins ne se modifie que depuis Supabase.
revoke all on public.profils, public.admins, public.suggestions, public.consultations from anon, authenticated;
grant select, insert, update on public.profils to authenticated;
grant select on public.admins to authenticated;
grant select, insert (natinf, type, message), update (status, reponse) on public.suggestions to authenticated;

create policy "lire son profil" on public.profils for select to authenticated using (user_id = (select auth.uid()) or public.est_admin());
create policy "creer son profil" on public.profils for insert to authenticated with check (user_id = (select auth.uid()));
create policy "modifier son profil" on public.profils for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "savoir si je suis admin" on public.admins for select to authenticated using (user_id = (select auth.uid()));
create policy "lire ses suggestions" on public.suggestions for select to authenticated using (user_id = (select auth.uid()) or public.est_admin());
create policy "envoyer une suggestion" on public.suggestions for insert to authenticated with check (user_id = (select auth.uid()));
create policy "moderer" on public.suggestions for update to authenticated using (public.est_admin()) with check (public.est_admin());

create function public.compter_consultation(n integer) returns void language sql security definer set search_path = ''
as $$
  insert into public.consultations (natinf) select n where n between 1 and 99999
  on conflict (jour, natinf) do update set total = public.consultations.total + 1
$$;

create function public.tableau_admin() returns json language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.est_admin() then raise exception 'Compte administrateur requis'; end if;
  return json_build_object(
    'comptes', (select count(*) from public.profils),
    'suggestions', (select count(*) from public.suggestions),
    'en_attente', (select count(*) from public.suggestions where status = 'pending'),
    'consultations', (select coalesce(sum(total), 0) from public.consultations where jour > current_date - 30),
    'top', (select coalesce(json_agg(t), '[]'::json) from (
      select natinf, sum(total) as total from public.consultations where jour > current_date - 30
      group by natinf order by sum(total) desc limit 10) t)
  );
end $$;

create function public.supprimer_mon_compte() returns void language sql security definer set search_path = ''
as $$ delete from auth.users where id = (select auth.uid()) $$;

revoke execute on function public.est_admin(), public.compter_consultation(integer), public.tableau_admin(), public.supprimer_mon_compte() from public, anon, authenticated;
grant execute on function public.compter_consultation(integer) to anon, authenticated;
grant execute on function public.est_admin(), public.tableau_admin(), public.supprimer_mon_compte() to authenticated;
