-- Alertes de garde à vue quand l'app est fermée. À coller dans Supabase : SQL Editor > + > Run.
-- Déployer ensuite la fonction « rappeler » (Verify JWT désactivé). Peut être relancé sans risque.
-- Seules arrivent ici l'adresse technique de notification de l'appareil et des heures d'alerte : ni compte, ni procédure, ni personne.

create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.rappels (
  id bigint generated always as identity primary key,
  adresse text not null check (char_length(adresse) <= 1000 and adresse ~ '^https://([a-z0-9-]+\.)*(googleapis\.com|google\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/'),
  quand timestamptz not null,
  pris timestamptz,
  unique (adresse, quand)
);
create index if not exists rappels_quand on public.rappels (quand);

-- Clé de signature créée par la fonction à son premier appel. La partie privée ne sort jamais du serveur.
create table if not exists public.rappels_cle (
  id boolean primary key default true check (id),
  publique text not null,
  privee jsonb not null,
  url text not null
);
alter table public.rappels enable row level security;
alter table public.rappels_cle enable row level security;
revoke all on public.rappels, public.rappels_cle from anon, authenticated;
grant select, insert on public.rappels_cle to service_role;

-- Remplace toutes les alertes d'un appareil. Une liste vide les efface.
create or replace function public.programmer_rappels(p_adresse text, p_quand timestamptz[]) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce(cardinality(p_quand), 0) > 40 then raise exception 'Trop de rappels'; end if;
  if exists (select 1 from unnest(p_quand) q where q is null or q > now() + interval '8 days') then raise exception 'Date de rappel incorrecte'; end if;
  delete from public.rappels where adresse = p_adresse;
  if (select count(*) from public.rappels) >= 20000 then raise exception 'Trop de rappels'; end if;
  insert into public.rappels (adresse, quand) select distinct p_adresse, q from unnest(p_quand) q where q > now() - interval '1 minute';
end $$;
revoke execute on function public.programmer_rappels(text, timestamptz[]) from public;
grant execute on function public.programmer_rappels(text, timestamptz[]) to anon, authenticated;

-- Réservé à la fonction d'envoi. Un envoi interrompu est repris au bout de deux minutes, pendant une heure.
create or replace function public.prendre_rappels() returns table (id bigint, adresse text)
language sql security definer set search_path = ''
as $$
  update public.rappels r set pris = now() where r.id in (
    select x.id from public.rappels x where x.quand <= now() and (x.pris is null or x.pris < now() - interval '2 minutes')
    order by x.quand limit 200 for update skip locked)
  returning r.id, r.adresse
$$;
create or replace function public.finir_rappels(p_envoyes bigint[], p_mortes text[]) returns void
language sql security definer set search_path = ''
as $$ delete from public.rappels where id = any (p_envoyes) or adresse = any (p_mortes) $$;
revoke execute on function public.prendre_rappels(), public.finir_rappels(bigint[], text[]) from public, anon, authenticated;
grant execute on function public.prendre_rappels(), public.finir_rappels(bigint[], text[]) to service_role;

-- Chaque minute : la fonction n'est appelée que s'il y a une alerte à envoyer.
select cron.schedule('envoyer-rappels', '* * * * *', $$
  delete from public.rappels where quand < now() - interval '1 hour';
  select net.http_post(url := c.url || '/functions/v1/rappeler', body := '{}'::jsonb, timeout_milliseconds := 20000)
  from public.rappels_cle c where exists (select 1 from public.rappels where quand <= now() and (pris is null or pris < now() - interval '2 minutes'))
$$);
