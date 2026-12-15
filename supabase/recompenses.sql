-- ================================================================
-- CADEAUX BE+ : les points des jeux comptés en ligne, et des cadeaux au choix à 10 000 points
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller › Run.
-- À lancer APRÈS supabase/administration.sql (fonction est_admin()). On peut le relancer sans risque.
--
-- 1. « jeux_points » : les points gagnés aux jeux par chaque compte, gardés en ligne (plus seulement sur le téléphone).
--    Personne ne peut écrire ce chiffre à la main : seule la fonction jeux_crediter() ajoute des points,
--    une seule fois par partie et 500 points au plus par jour et par compte (comme dans l'appli).
-- 2. « recompenses_demandes » : les cadeaux demandés par les abonnés. Le prix en points est relu dans le catalogue
--    publié par l'administrateur (Contenus du site › « Jeux : cadeaux BE+ »), jamais pris chez l'abonné.
--    Chaque demande arrive aussi dans la Messagerie de l'espace administrateur.
-- 3. L'administrateur valide (code de la carte cadeau ou message), marque comme remis, ou refuse : les points sont rendus.
-- Guide : docs/CADEAUX-BE.md
-- ================================================================

-- ========== 1. Les points de chaque compte ==========
create table if not exists public.jeux_points (
  user_id uuid primary key references auth.users (id) on delete cascade,
  total integer not null default 0 check (total >= 0),        -- points gagnés en tout (depuis la mise en place)
  depenses integer not null default 0 check (depenses >= 0),  -- points échangés contre des cadeaux
  jour date,                                                  -- jour du compteur « du_jour » (heure de Paris)
  du_jour integer not null default 0,
  modifie_le timestamptz not null default now()
);
create table if not exists public.jeux_parties (
  user_id uuid not null references auth.users (id) on delete cascade,
  partie text not null check (char_length(partie) between 1 and 120),
  points integer not null default 0,
  cree_le timestamptz not null default now(),
  primary key (user_id, partie)
);
alter table public.jeux_points enable row level security;
alter table public.jeux_parties enable row level security;
-- Chacun lit ses points ; l'administrateur lit tout. Aucune écriture directe depuis le site.
drop policy if exists "chacun lit ses points" on public.jeux_points;
create policy "chacun lit ses points" on public.jeux_points for select to authenticated using (user_id = auth.uid() or public.est_admin());
drop policy if exists "chacun lit ses parties" on public.jeux_parties;
create policy "chacun lit ses parties" on public.jeux_parties for select to authenticated using (user_id = auth.uid() or public.est_admin());
revoke all on public.jeux_points from anon;
revoke all on public.jeux_parties from anon;
revoke insert, update, delete on public.jeux_points from authenticated;
revoke insert, update, delete on public.jeux_parties from authenticated;
grant select on public.jeux_points to authenticated;
grant select on public.jeux_parties to authenticated;

-- Ajoute les points d'une partie (une seule fois par partie, 500 points au plus par jour)
create or replace function public.jeux_crediter(partie text, points integer)
returns json language plpgsql security definer set search_path = public as $$
declare
  moi uuid := auth.uid();
  aujourdhui date := (now() at time zone 'Europe/Paris')::date;
  demande integer := greatest(0, least(coalesce(points, 0), 500));
  gain integer := 0;
  p public.jeux_points;
begin
  if moi is null then raise exception 'Connectez-vous pour gagner des points cadeaux.'; end if;
  if partie is null or char_length(partie) < 1 or char_length(partie) > 120 then raise exception 'Partie inconnue.'; end if;
  insert into public.jeux_points (user_id, jour, du_jour) values (moi, aujourdhui, 0) on conflict (user_id) do nothing;
  select * into p from public.jeux_points where user_id = moi for update;
  if p.jour is distinct from aujourdhui then p.jour := aujourdhui; p.du_jour := 0; end if;
  begin
    insert into public.jeux_parties (user_id, partie, points) values (moi, partie, 0);
  exception when unique_violation then
    return json_build_object('gain', 0, 'deja', true, 'total', p.total, 'depenses', p.depenses, 'du_jour', p.du_jour);
  end;
  gain := greatest(0, least(demande, 500 - p.du_jour));
  update public.jeux_parties set points = gain where user_id = moi and jeux_parties.partie = jeux_crediter.partie;
  update public.jeux_points set total = p.total + gain, du_jour = p.du_jour + gain, jour = aujourdhui, modifie_le = now()
    where user_id = moi returning * into p;
  return json_build_object('gain', gain, 'deja', false, 'total', p.total, 'depenses', p.depenses, 'du_jour', p.du_jour);
end $$;
revoke all on function public.jeux_crediter(text, integer) from public, anon;
grant execute on function public.jeux_crediter(text, integer) to authenticated;

-- ========== 2. Les cadeaux demandés ==========
create table if not exists public.recompenses_demandes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  email text,
  nom text,
  recompense_id text not null,
  titre text,
  partenaire text,
  type text,
  valeur text,
  cout integer not null check (cout > 0),
  details text check (details is null or char_length(details) <= 500),     -- précision de l'abonné (taille, magasin…)
  statut text not null default 'en_attente' check (statut in ('en_attente', 'validee', 'remise', 'refusee')),
  code text check (code is null or char_length(code) <= 1000),       -- code de la carte cadeau ou message pour l'abonné
  note text check (note is null or char_length(note) <= 1000),       -- motif d'un refus
  cree_le timestamptz not null default now(),
  decide_le timestamptz
);
create index if not exists recompenses_demandes_user on public.recompenses_demandes (user_id, cree_le desc);
create index if not exists recompenses_demandes_statut on public.recompenses_demandes (statut, cree_le desc);
alter table public.recompenses_demandes enable row level security;
drop policy if exists "chacun voit ses cadeaux" on public.recompenses_demandes;
create policy "chacun voit ses cadeaux" on public.recompenses_demandes for select to authenticated using (user_id = auth.uid() or public.est_admin());
revoke all on public.recompenses_demandes from anon;
revoke insert, update, delete on public.recompenses_demandes from authenticated;
grant select on public.recompenses_demandes to authenticated;

-- Demander un cadeau : le prix et la disponibilité sont lus dans le catalogue publié (site_contenu, clé CASA_RECOMPENSES)
create or replace function public.recompense_demander(recompense text, details text default null)
returns public.recompenses_demandes language plpgsql security definer set search_path = public, auth as $$
declare
  moi uuid := auth.uid();
  cat jsonb;
  r jsonb;
  prix integer;
  stock integer;
  pris integer;
  p public.jeux_points;
  mail text;
  qui text;
  d public.recompenses_demandes;
begin
  if moi is null then raise exception 'Connectez-vous pour choisir un cadeau.'; end if;
  select valeur into cat from public.site_contenu where cle = 'CASA_RECOMPENSES';
  if cat is null or jsonb_typeof(cat) <> 'array' then raise exception 'Le catalogue des cadeaux n''est pas encore publié.'; end if;
  select e.value into r from jsonb_array_elements(cat) as e(value) where e.value->>'id' = recompense limit 1;
  if r is null or coalesce((r->>'actif')::boolean, false) is not true then raise exception 'Ce cadeau n''est plus proposé.'; end if;
  prix := case when coalesce(r->>'cout', '') ~ '^[0-9]+$' and (r->>'cout')::integer > 0 then (r->>'cout')::integer else 10000 end;
  stock := case when coalesce(r->>'stock', '') ~ '^[0-9]+$' then (r->>'stock')::integer else 0 end;
  if stock > 0 then
    select count(*) into pris from public.recompenses_demandes where recompense_id = recompense and statut <> 'refusee';
    if pris >= stock then raise exception 'Ce cadeau est épuisé pour le moment.'; end if;
  end if;
  select * into p from public.jeux_points where user_id = moi for update;
  if p.user_id is null or p.total - p.depenses < prix then
    raise exception 'Il vous faut % points pour ce cadeau.', prix;
  end if;
  update public.jeux_points set depenses = depenses + prix, modifie_le = now() where user_id = moi;
  select email, coalesce(raw_user_meta_data->>'nom', raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', '') into mail, qui from auth.users where id = moi;
  insert into public.recompenses_demandes (user_id, email, nom, recompense_id, titre, partenaire, type, valeur, cout, details)
  values (moi, mail, nullif(qui, ''), recompense, r->>'titre', r->>'partenaire', r->>'type', r->>'valeur', prix, nullif(left(coalesce(recompense_demander.details, ''), 500), ''))
  returning * into d;
  -- Prévenir l'administrateur dans la Messagerie
  insert into public.messages (source, nom, email, sujet, message, page)
  values ('Cadeau BE+', nullif(qui, ''), mail, 'Cadeau demandé : ' || coalesce(r->>'titre', recompense),
    'Cadeau : ' || coalesce(r->>'titre', recompense) || coalesce(' (' || nullif(r->>'partenaire', '') || ')', '') || E'\n'
    || 'Points échangés : ' || prix || E'\n'
    || coalesce('Précision : ' || nullif(d.details, '') || E'\n', '')
    || 'À traiter dans Espace admin › Demandes à valider.', 'jeux');
  return d;
end $$;
revoke all on function public.recompense_demander(text, text) from public, anon;
grant execute on function public.recompense_demander(text, text) to authenticated;

-- L'administrateur décide : validee (cadeau prêt, avec le code), remise (cadeau remis), refusee (points rendus)
create or replace function public.recompense_decider(demande uuid, statut text, code text default null, note text default null)
returns public.recompenses_demandes language plpgsql security definer set search_path = public as $$
declare d public.recompenses_demandes;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur.'; end if;
  if statut not in ('validee', 'remise', 'refusee') then raise exception 'Décision inconnue.'; end if;
  select * into d from public.recompenses_demandes where id = demande for update;
  if d.id is null then raise exception 'Demande introuvable.'; end if;
  if d.statut = 'refusee' then raise exception 'Cette demande a déjà été refusée (points rendus).'; end if;
  if statut = 'refusee' and d.user_id is not null then
    update public.jeux_points set depenses = greatest(0, depenses - d.cout), modifie_le = now() where user_id = d.user_id;
  end if;
  update public.recompenses_demandes set
    statut = recompense_decider.statut,
    code = coalesce(nullif(left(coalesce(recompense_decider.code, ''), 1000), ''), recompenses_demandes.code),
    note = coalesce(nullif(left(coalesce(recompense_decider.note, ''), 1000), ''), recompenses_demandes.note),
    decide_le = now()
  where id = demande returning * into d;
  return d;
end $$;
revoke all on function public.recompense_decider(uuid, text, text, text) from public, anon;
grant execute on function public.recompense_decider(uuid, text, text, text) to authenticated;
