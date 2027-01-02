-- Déblocage d'une journée d'astreinte close depuis plus de 72 heures. À coller après schema.sql et contact.sql
-- dans Supabase : SQL Editor > + > Run. Peut être relancé sans risque : rien n'est effacé ni créé en double.
-- Les notes et les dossiers n'arrivent jamais ici : seulement le jour, le motif et la décision.

create extension if not exists pg_cron;

create table if not exists public.deblocages (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profils on delete cascade,
  cle text not null check (cle ~ '^[a-z0-9-]{4,40}$'),
  genre text not null check (genre in ('dossier', 'astreinte')),
  jour date not null,
  motif text not null check (char_length(motif) between 5 and 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  jusqua timestamptz,
  created_at timestamptz not null default now()
);
-- Table créée avant la v.4.17.1 : la limite passe de 300 à 1 000 caractères.
alter table public.deblocages drop constraint if exists deblocages_motif_check;
alter table public.deblocages add constraint deblocages_motif_check check (char_length(motif) between 5 and 1000);
create unique index if not exists deblocages_en_attente on public.deblocages (user_id, cle) where status = 'pending';

-- La réouverture dure 24 heures à partir de l'accord, fixées ici et non par l'app.
create or replace function public.dater_deblocage() returns trigger language plpgsql set search_path = ''
as $$ begin new.jusqua := case when new.status = 'approved' then now() + interval '24 hours' end; return new; end $$;
drop trigger if exists dater_deblocage on public.deblocages;
create trigger dater_deblocage before update of status on public.deblocages for each row execute function public.dater_deblocage();

-- Chacun lit ses demandes, l'administrateur lit et tranche toutes les demandes. Personne n'écrit directement.
alter table public.deblocages enable row level security;
revoke all on public.deblocages from anon, authenticated;
grant select, update (status) on public.deblocages to authenticated;
drop policy if exists "lire ses deblocages" on public.deblocages;
create policy "lire ses deblocages" on public.deblocages for select to authenticated using (user_id = (select auth.uid()) or public.est_admin());
drop policy if exists "admin tranche" on public.deblocages;
create policy "admin tranche" on public.deblocages for update to authenticated using (public.est_admin()) with check (public.est_admin());

create or replace function public.demander_deblocage(p_cle text, p_genre text, p_jour date, p_motif text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if (select count(*) from public.deblocages where user_id = auth.uid() and status = 'pending') >= 5 then raise exception 'Trop de demandes'; end if;
  insert into public.deblocages (user_id, cle, genre, jour, motif) values (auth.uid(), p_cle, p_genre, p_jour, trim(p_motif))
  on conflict (user_id, cle) where status = 'pending' do update set motif = excluded.motif;
end $$;
revoke execute on function public.demander_deblocage(text, text, date, text) from public, anon;
grant execute on function public.demander_deblocage(text, text, date, text) to authenticated;

-- Demandes effacées au bout de 90 jours, comme annoncé dans la page Confidentialité.
select cron.schedule('purger-deblocages', '50 3 * * *', $$delete from public.deblocages where created_at < now() - interval '90 days'$$);
