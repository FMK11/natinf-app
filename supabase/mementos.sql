-- Mémentos modifiables et tableau de bord par période. À coller après schema.sql et contact.sql
-- dans Supabase : SQL Editor > + > Run. Peut être relancé sans risque : vos mémentos ne sont pas remplacés.

create table if not exists public.mementos (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 60),
  titre text not null check (char_length(titre) between 2 and 60),
  sous_titre text not null default '' check (char_length(sous_titre) <= 120),
  natinfs integer[] not null check (cardinality(natinfs) between 1 and 80 and array_position(natinfs, null) is null and 1 <= all (natinfs) and 999999 >= all (natinfs)),
  ordre integer not null default 0,
  maj_le timestamptz not null default now()
);

create or replace function public.dater_memento() returns trigger language plpgsql set search_path = ''
as $$ begin new.maj_le := now(); return new; end $$;
drop trigger if exists dater_memento on public.mementos;
create trigger dater_memento before insert or update of titre, sous_titre, natinfs on public.mementos
  for each row execute function public.dater_memento();

-- Tout le monde lit, seul un administrateur écrit.
alter table public.mementos enable row level security;
revoke all on public.mementos from anon, authenticated;
grant select on public.mementos to anon, authenticated;
grant insert (id, titre, sous_titre, natinfs, ordre), update (titre, sous_titre, natinfs, ordre), delete on public.mementos to authenticated;
drop policy if exists "lire les mementos" on public.mementos;
create policy "lire les mementos" on public.mementos for select to anon, authenticated using (true);
drop policy if exists "admin ajoute un memento" on public.mementos;
create policy "admin ajoute un memento" on public.mementos for insert to authenticated with check (public.est_admin());
drop policy if exists "admin modifie un memento" on public.mementos;
create policy "admin modifie un memento" on public.mementos for update to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "admin supprime un memento" on public.mementos;
create policy "admin supprime un memento" on public.mementos for delete to authenticated using (public.est_admin());

-- Départ : les mémentos livrés avec l'app, seulement si la table est vide.
insert into public.mementos (id, titre, sous_titre, natinfs, ordre)
select * from (values
  ('police-municipale', 'Police municipale et ASVP', 'Stationnement, bruit, propreté, chiens', array[7587,21202,26962,31089,21200,7560,201,1086,98,6068,13313,225,22160,22158,22159,6252], 0),
  ('securite-routiere', 'Sécurité routière', 'Vitesse, priorités, équipements, permis, assurance', array[35273,35274,25386,25387,11302,11301,21527,21526,210,203,256,11325,6096,23800,12929,12931,12932,7536,6163,50,42], 1),
  ('alcool-stupefiants', 'Alcool et stupéfiants au volant', 'Seuils, délits et refus de dépistage', array[13322,31060,25434,33329,1247,41,51,23761,23762,40246,180,7991], 2),
  ('environnement', 'Déchets et espaces naturels', 'Dépôts sauvages, brûlage, forêt, chasse', array[1086,98,7916,29646,22661,33756,7930,7929,7923,11886,3415,321,5982,5983], 3),
  ('ordre-public', 'Ordre public', 'Attroupement, manifestation, outrage, rébellion, armes', array[1160,12260,12262,27328,28118,34340,7887,7889,7888,90,570,12031], 4),
  ('atteintes-courantes', 'Atteintes courantes', 'Vols, menaces, violences', array[7151,7872,7871,12001,7900,20731], 5)
) as v (id, titre, sous_titre, natinfs, ordre)
where not exists (select 1 from public.mementos);

-- Version 4.7 : mémentos des retraits de points, ajoutés à la suite des vôtres sans y toucher.
insert into public.mementos (id, titre, sous_titre, natinfs, ordre)
select v.id, v.titre, v.sous_titre, v.natinfs, (select coalesce(max(ordre), -1) from public.mementos) + v.rang from (values
  ('six-points', 'Retrait de 6 points', 'Et le seul cas à 9 points', array[23762,29259,13322,25434,31060,33329,31062,1247,8544,41,9009,23761,29256,40246,40247,40248,40249,50,34490,25124,34489,42,51,9164,22988,29260,179,21526,22037,202,28031,26959,26960,34691,7557,22909,26263,28650,28651,5707,6246,20504,6247,2273,11051,48,45,49,25123,6245,25818,2271,11050,29131,29132,29633,29133,32935,32936,32937,32938,32939,34800,34802,34803,34805,34806,34808,34809], 1),
  ('six-points-accidents', 'Accidents corporels : 6 points', 'Homicide et blessures par un conducteur', array[224,64,259,6222,23760,23991,24003,12314,24006,24009,24012,24015,24018,35,35939,35940,35943,35945,24021,258,26,1241,23759,23990,24002,12315,24005,24008,24011,24014,24017,34,35938,35941,35944,35946,24020,257,25,6221,23758,23989,24001,12323,24004,24007,24010,24013,24016,24000,35937,35942,35947,24019], 2)
) as v (id, titre, sous_titre, natinfs, rang)
on conflict (id) do nothing;

-- Version 4.8 : deux-roues, inter-files, conduite acrobatique et gaz hilarant, ajoutés à la suite sans toucher aux vôtres.
insert into public.mementos (id, titre, sous_titre, natinfs, ordre)
select v.id, v.titre, v.sous_titre, v.natinfs, (select coalesce(max(ordre), -1) from public.mementos) + v.rang from (values
  ('deux-roues', 'Contrôle des deux-roues', 'Contrôle technique, casque, permis, bruit, passagers', array[35613,35614,35615,12931,12932,22921,12933,22922,32129,32034,32033,32035,32032,7536,22872,11385,25341,21213,11384,21214,28094,28095,28096,28097,28028,28029,6126,22656,22657,22658,35150,6210,9921,22926,22927,238,26165,22887,7542,24028,24029,24030,27453,27463,27450,27451,10205,21215,31085,31086,31087], 1),
  ('inter-files', 'Circulation inter-files', 'Où, à quelle vitesse et pour qui', array[35714,35715,35716,6094,217,11054,6102,6292], 2),
  ('conduite-acrobatique', 'Conduite acrobatique et rodéos', 'De la contravention au délit', array[35564,32805,32806,32807,32808,32809,32810,32811,32812,32813,32814,32815,32816,32817,32818,32819,35945,35946,35947], 3),
  ('gaz-hilarant', 'Gaz hilarant et produits détournés', 'Protoxyde d''azote : usage, détention, vente, provocation', array[40239,40240,40241,40237,40238,34027,34028,34029,34030,34031,40242,40243,40244,34026,40245], 4)
) as v (id, titre, sous_titre, natinfs, rang)
on conflict (id) do nothing;

-- Tableau de bord sur 7, 30 ou 90 jours, comparé à la période d'avant. Compteurs anonymes, réservés aux administrateurs.
create or replace function public.tableau_periode(p_jours integer) returns json language plpgsql stable security definer set search_path = ''
as $$
declare n integer := least(greatest(coalesce(p_jours, 30), 7), 90);
begin
  if not public.est_admin() then raise exception 'Compte administrateur requis'; end if;
  return json_build_object(
    'comptes', (select count(*) from public.profils),
    'comptes_recents', (select count(*) from public.profils where created_at > now() - make_interval(days => n)),
    'suggestions', (select count(*) from public.suggestions),
    'en_attente', (select count(*) from public.suggestions where status = 'pending'),
    'consultations', (select coalesce(sum(total), 0) from public.consultations where jour > current_date - n),
    'consultations_avant', (select coalesce(sum(total), 0) from public.consultations where jour > current_date - 2 * n and jour <= current_date - n),
    'jours', (select json_agg(json_build_object('jour', d.jour, 'total', (select coalesce(sum(c.total), 0) from public.consultations c where c.jour = d.jour)) order by d.jour)
      from (select current_date - k as jour from generate_series(0, n - 1) k) d),
    'top', (select coalesce(json_agg(t), '[]'::json) from (
      select natinf, sum(total) as total from public.consultations where jour > current_date - n
      group by natinf order by sum(total) desc, natinf limit 1000) t)
  );
end $$;
revoke execute on function public.tableau_periode(integer) from public, anon;
grant execute on function public.tableau_periode(integer) to authenticated;
