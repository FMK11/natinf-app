-- Formulaire de contact et tableau de bord. À coller après schema.sql dans Supabase : SQL Editor > + > Run.
-- Peut être relancé sans risque : rien n'est effacé ni créé en double.

create extension if not exists pg_cron;

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  email text not null check (char_length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  message text not null check (char_length(message) between 10 and 3000),
  created_at timestamptz not null default now()
);
-- Réponse envoyée depuis l'administration (fonction « repondre »).
alter table public.messages add column if not exists reponse text check (char_length(reponse) <= 5000);
alter table public.messages add column if not exists repondu_le timestamptz;
create index if not exists messages_date on public.messages (created_at);

-- Personne n'écrit directement dans la table : tout passe par envoyer_message, qui limite les envois.
alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant select, delete, update (reponse, repondu_le) on public.messages to authenticated;
drop policy if exists "admin lit les messages" on public.messages;
create policy "admin lit les messages" on public.messages for select to authenticated using (public.est_admin());
drop policy if exists "admin efface les messages" on public.messages;
create policy "admin efface les messages" on public.messages for delete to authenticated using (public.est_admin());

drop policy if exists "admin note sa reponse" on public.messages;
create policy "admin note sa reponse" on public.messages for update to authenticated using (public.est_admin()) with check (public.est_admin());

create or replace function public.envoyer_message(p_email text, p_message text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(7201);
  if (select count(*) from public.messages where email = lower(trim(p_email)) and created_at > now() - interval '1 hour') >= 3
    or (select count(*) from public.messages where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Trop de messages';
  end if;
  insert into public.messages (email, message) values (lower(trim(p_email)), trim(p_message));
end $$;
revoke execute on function public.envoyer_message(text, text) from public;
grant execute on function public.envoyer_message(text, text) to anon, authenticated;

-- Pour l'alerte par e-mail du robot : le dernier numéro et le nombre de messages sans réponse, jamais d'adresse ni de texte.
create or replace function public.etat_contact() returns json language sql stable security definer set search_path = ''
as $$ select json_build_object('dernier', coalesce(max(id), 0), 'total', count(*) filter (where repondu_le is null)) from public.messages $$;
revoke execute on function public.etat_contact() from public;
grant execute on function public.etat_contact() to anon, authenticated;

-- Chiffres du tableau de bord : compteurs anonymes, réservés aux administrateurs.
create or replace function public.tableau_admin() returns json language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.est_admin() then raise exception 'Compte administrateur requis'; end if;
  return json_build_object(
    'comptes', (select count(*) from public.profils),
    'comptes_recents', (select count(*) from public.profils where created_at > now() - interval '30 days'),
    'suggestions', (select count(*) from public.suggestions),
    'en_attente', (select count(*) from public.suggestions where status = 'pending'),
    'consultations', (select coalesce(sum(total), 0) from public.consultations where jour > current_date - 30),
    'consultations_avant', (select coalesce(sum(total), 0) from public.consultations where jour > current_date - 60 and jour <= current_date - 30),
    'jours', (select json_agg(json_build_object('jour', d.jour, 'total', (select coalesce(sum(c.total), 0) from public.consultations c where c.jour = d.jour)) order by d.jour)
      from (select current_date - n as jour from generate_series(0, 29) n) d),
    'top', (select coalesce(json_agg(t), '[]'::json) from (
      select natinf, sum(total) as total from public.consultations where jour > current_date - 30
      group by natinf order by sum(total) desc limit 10) t)
  );
end $$;
revoke execute on function public.tableau_admin() from public, anon;
grant execute on function public.tableau_admin() to authenticated;

-- Messages effacés au bout d'un an, comme annoncé dans la page Confidentialité.
select cron.schedule('purger-messages', '40 3 * * *', $$delete from public.messages where created_at < now() - interval '1 year'$$);
