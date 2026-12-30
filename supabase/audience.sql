-- ================================================================
-- STATISTIQUES D'AUDIENCE (Espace admin › onglet « Statistiques »)
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller › Run.
-- Le script peut être relancé sans risque.
-- Nécessite supabase/administration.sql (fonction est_admin), déjà lancé.
--
-- Ce qui est compté, SANS AUCUNE DONNÉE PERSONNELLE (ni nom, ni e-mail, ni adresse IP, ni identifiant) :
--  - les visites du site (nouveau visiteur ou visiteur qui revient) ;
--  - les pages, articles, produits de la boutique, vidéos, clubs, joueurs et disciplines consultés ;
--  - les interactions : lecture complète d'un article, réaction, partage, vidéo lancée,
--    produit ajouté au panier, commande lancée, commande payée ;
--  - les partenaires : logo vu, fiche ouverte, clics vers leur site, appel, itinéraire, e-mail ou demande, offre vue.
-- Pour chaque compteur on garde seulement : le jour, l'heure, le type d'appareil (téléphone, tablette,
-- ordinateur, appli installée), le profil (visiteur, membre connecté, abonné BE+) et la provenance
-- (accès direct, Google, réseaux sociaux, lien partagé, autre site). On ne garde que des TOTAUX.
-- Un même appareil n'est compté qu'une fois par jour et par élément : les chiffres sont des « personnes », pas des clics répétés.
-- Les consultations de l'administrateur ne sont pas comptées.
--
-- Qui voit quoi (vérifié par Supabase, pas seulement par le site) :
--  - l'administrateur seul lit les chiffres ;
--  - les visiteurs peuvent seulement ajouter +1 à un compteur.
-- ================================================================

create table if not exists public.audience_stats (
  jour date not null,
  heure smallint not null check (heure between 0 and 23),
  -- site · page · article · produit · video · club · joueur · discipline · gazette · partenaire
  type text not null check (type in ('site', 'page', 'article', 'produit', 'video', 'club', 'joueur', 'discipline', 'gazette', 'partenaire')),
  -- identifiant de l'élément (adresse de la page, id de l'article ou du produit…)
  cible text not null check (cible ~ '^[A-Za-z0-9:_.-]{1,80}$'),
  -- vue · lecture · reaction · partage · panier · commande · achat · nouveau · retour
  -- (partenaires : vue = logo ou encart vu, fiche, clic = site/appli/offre/bouton, appel, itineraire, contact = e-mail ou demande, offre = offre vue)
  quoi text not null check (quoi in ('vue', 'lecture', 'reaction', 'partage', 'panier', 'commande', 'achat', 'nouveau', 'retour', 'fiche', 'clic', 'appel', 'itineraire', 'contact', 'offre')),
  appareil text not null default 'ordinateur' check (appareil in ('mobile', 'tablette', 'ordinateur', 'appli')),
  profil text not null default 'visiteur' check (profil in ('visiteur', 'membre', 'abonne')),
  source text not null default 'direct' check (source in ('direct', 'interne', 'google', 'reseaux', 'partage', 'ambassadeur', 'autre')),
  n integer not null default 0 check (n >= 0),
  primary key (jour, heure, type, cible, quoi, appareil, profil, source)
);
create index if not exists audience_stats_jour on public.audience_stats (jour);
-- Mise à jour d'une table déjà créée : les partenaires et leurs actions rejoignent les compteurs (2026-12-30)
alter table public.audience_stats drop constraint if exists audience_stats_type_check;
alter table public.audience_stats add constraint audience_stats_type_check check (type in ('site', 'page', 'article', 'produit', 'video', 'club', 'joueur', 'discipline', 'gazette', 'partenaire'));
alter table public.audience_stats drop constraint if exists audience_stats_quoi_check;
alter table public.audience_stats add constraint audience_stats_quoi_check check (quoi in ('vue', 'lecture', 'reaction', 'partage', 'panier', 'commande', 'achat', 'nouveau', 'retour', 'fiche', 'clic', 'appel', 'itineraire', 'contact', 'offre'));
alter table public.audience_stats enable row level security;
drop policy if exists "audience : admin" on public.audience_stats;
create policy "audience : admin" on public.audience_stats
  for all to authenticated using (public.est_admin()) with check (public.est_admin());
revoke all on public.audience_stats from anon;
grant select, delete on public.audience_stats to authenticated;

-- +1 sur un compteur (tout visiteur). Totaux seulement, aucune trace de la personne.
create or replace function public.audience_compter(p_type text, p_cible text, p_quoi text,
  p_appareil text default 'ordinateur', p_profil text default 'visiteur', p_source text default 'direct') returns void
language plpgsql security definer set search_path = public as $$
declare
  maintenant timestamp := now() at time zone 'Europe/Paris';
  app text := case when p_appareil in ('mobile', 'tablette', 'ordinateur', 'appli') then p_appareil else 'ordinateur' end;
  pro text := case when p_profil in ('visiteur', 'membre', 'abonne') then p_profil else 'visiteur' end;
  src text := case when p_source in ('direct', 'interne', 'google', 'reseaux', 'partage', 'ambassadeur', 'autre') then p_source else 'autre' end;
begin
  if p_type is null or p_type not in ('site', 'page', 'article', 'produit', 'video', 'club', 'joueur', 'discipline', 'gazette', 'partenaire') then return; end if;
  if p_quoi is null or p_quoi not in ('vue', 'lecture', 'reaction', 'partage', 'panier', 'commande', 'achat', 'nouveau', 'retour', 'fiche', 'clic', 'appel', 'itineraire', 'contact', 'offre') then return; end if;
  if p_cible is null or p_cible !~ '^[A-Za-z0-9:_.-]{1,80}$' then return; end if;
  insert into public.audience_stats (jour, heure, type, cible, quoi, appareil, profil, source, n)
  values (maintenant::date, extract(hour from maintenant)::smallint, p_type, p_cible, p_quoi, app, pro, src, 1)
  on conflict (jour, heure, type, cible, quoi, appareil, profil, source)
  -- garde-fou : 20 000 par heure et par compteur au plus
  do update set n = least(public.audience_stats.n + 1, 20000);
end $$;
revoke all on function public.audience_compter(text, text, text, text, text, text) from public;
grant execute on function public.audience_compter(text, text, text, text, text, text) to anon, authenticated;

-- Le tableau de bord d'une période, déjà regroupé (un seul envoi, quelle que soit l'audience) : administrateur seul
create or replace function public.audience_tableau(p_debut date, p_fin date) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r jsonb;
  parts jsonb := '[]'::jsonb;
  bout jsonb := '[]'::jsonb;
  partou jsonb := '[]'::jsonb;
  partjours jsonb := '[]'::jsonb;
begin
  if not public.est_admin() then
    raise exception 'Réservé à l’administrateur' using errcode = '42501';
  end if;
  -- On ne garde pas plus de 25 mois de compteurs
  delete from public.audience_stats where jour < (current_date - interval '25 months');

  with s as (select * from public.audience_stats where jour between p_debut and p_fin)
  select jsonb_build_object(
    'jours', coalesce((select jsonb_agg(x) from (select jour as j, type as t, quoi as q, sum(n)::int as n from s group by 1, 2, 3 order by 1) x), '[]'::jsonb),
    'cibles', coalesce((select jsonb_agg(x) from (select type as t, cible as c, quoi as q, sum(n)::int as n from s where type <> 'site' group by 1, 2, 3 order by 4 desc limit 3000) x), '[]'::jsonb),
    'appareils', coalesce((select jsonb_agg(x) from (select appareil as a, type as t, quoi as q, sum(n)::int as n from s group by 1, 2, 3) x), '[]'::jsonb),
    'profils', coalesce((select jsonb_agg(x) from (select profil as p, type as t, quoi as q, sum(n)::int as n from s group by 1, 2, 3) x), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(x) from (select source as s, quoi as q, sum(n)::int as n from s where type = 'site' group by 1, 2) x), '[]'::jsonb),
    'heures', coalesce((select jsonb_agg(x) from (select extract(isodow from jour)::int as d, heure as h, sum(n)::int as n from s where type = 'site' group by 1, 2) x), '[]'::jsonb),
    -- Partenaires : qui les voit (profil, appareil, provenance), quoi et quand
    'partProfils', coalesce((select jsonb_agg(x) from (select cible as c, quoi as q, profil as p, sum(n)::int as n from s where type = 'partenaire' group by 1, 2, 3) x), '[]'::jsonb),
    'partAppareils', coalesce((select jsonb_agg(x) from (select cible as c, appareil as a, sum(n)::int as n from s where type = 'partenaire' group by 1, 2) x), '[]'::jsonb),
    'partSources', coalesce((select jsonb_agg(x) from (select cible as c, source as s, sum(n)::int as n from s where type = 'partenaire' group by 1, 2) x), '[]'::jsonb),
    'partHeures', coalesce((select jsonb_agg(x) from (select cible as c, heure as h, sum(n)::int as n from s where type = 'partenaire' group by 1, 2) x), '[]'::jsonb),
    'heuresLecture', coalesce((select jsonb_agg(x) from (select heure as h, sum(n)::int as n from s where type = 'article' and quoi in ('vue', 'lecture') group by 1) x), '[]'::jsonb)
  ) into r;

  -- Compteurs des partenaires (supabase/bilans-partenaires.sql) et clics vers les boutiques des clubs (supabase/clics.sql), s'ils existent
  begin
    select coalesce(jsonb_agg(x), '[]'::jsonb) into parts from (
      select partenaire_id as c, quoi as q, sum(n)::int as n from public.partenaires_stats where jour between p_debut and p_fin group by 1, 2) x;
  exception when others then parts := '[]'::jsonb; end;
  -- Où chaque partenaire a été vu (page Partenaires, tableau, page d'un club, article…) et chaque jour
  begin
    select coalesce(jsonb_agg(x), '[]'::jsonb) into partou from (
      select partenaire_id as c, quoi as q, source as s, sum(n)::int as n from public.partenaires_stats where jour between p_debut and p_fin group by 1, 2, 3) x;
    select coalesce(jsonb_agg(x), '[]'::jsonb) into partjours from (
      select partenaire_id as c, jour as j, quoi as q, sum(n)::int as n from public.partenaires_stats where jour between p_debut and p_fin group by 1, 2, 3) x;
  exception when others then partou := '[]'::jsonb; partjours := '[]'::jsonb; end;
  begin
    select coalesce(jsonb_agg(x), '[]'::jsonb) into bout from (
      select club as c, count(*)::int as n from public.clics_boutiques where (cree_le at time zone 'Europe/Paris')::date between p_debut and p_fin group by 1) x;
  exception when others then bout := '[]'::jsonb; end;
  return r || jsonb_build_object('partenaires', parts, 'partOu', partou, 'partJours', partjours, 'boutiques', bout);
end $$;
revoke all on function public.audience_tableau(date, date) from public;
grant execute on function public.audience_tableau(date, date) to authenticated;
