-- ================================================================
-- BILAN MENSUEL DES PARTENAIRES : compteurs anonymes + bilans validés par l'administrateur
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller › Run.
-- Le script peut être relancé sans risque.
-- Nécessite supabase/administration.sql (est_admin) et supabase/espace-partenaires.sql (mon_partenaire).
--
-- Comment ça marche
--  1. Le site compte, sans aucune donnée personnelle, ce qui concerne chaque partenaire :
--     son logo affiché (page Partenaires, page d'un club), sa fiche ouverte, les clics vers son site,
--     son application, son téléphone, son itinéraire, ses offres. Un même visiteur n'est compté
--     qu'une fois par jour et par emplacement. On ne garde QUE des totaux par jour.
--  2. Chaque début de mois, l'administrateur prépare le bilan du mois écoulé
--     (Espace admin › Espace partenaires › Bilans du mois), le valide, puis décide lui-même
--     d'envoyer l'e-mail. RIEN n'est envoyé automatiquement.
--
-- Qui voit quoi (vérifié par Supabase, pas seulement par le site) :
--  - l'administrateur voit tout ;
--  - un partenaire ne voit QUE ses propres chiffres et ses bilans validés ;
--  - les visiteurs et les autres abonnés ne voient rien (ils peuvent seulement ajouter +1 à un compteur).
-- ================================================================

-- ---------- 1. Les compteurs (totaux par jour) ----------
create table if not exists public.partenaires_stats (
  partenaire_id text not null check (partenaire_id ~ '^[a-z0-9][a-z0-9-]{0,60}$'),
  jour date not null,
  -- vue = logo affiché · fiche = fiche ouverte · site, appli, tel, itineraire, email = clics · offre = offre de l'espace partenaire vue
  quoi text not null check (quoi in ('vue', 'fiche', 'site', 'appli', 'tel', 'itineraire', 'email', 'offre', 'offre-clic', 'presente', 'encart')),
  -- où : partenaires, tableau, club:<id du club>, sport:<discipline>, article…
  source text not null default '' check (char_length(source) <= 80),
  n integer not null default 0 check (n >= 0),
  primary key (partenaire_id, jour, quoi, source)
);
alter table public.partenaires_stats enable row level security;
drop policy if exists "stats partenaires : admin" on public.partenaires_stats;
create policy "stats partenaires : admin" on public.partenaires_stats
  for all to authenticated using (public.est_admin()) with check (public.est_admin());
-- Aucun accès direct pour les autres : ils passent par les fonctions ci-dessous
revoke all on public.partenaires_stats from anon;
grant select, insert, update, delete on public.partenaires_stats to authenticated;

-- +1 sur un compteur (tout visiteur). Totaux seulement, aucune trace de la personne.
create or replace function public.partenaire_compter(p_pid text, p_quoi text, p_source text default '') returns void
language plpgsql security definer set search_path = public as $$
declare src text := coalesce(nullif(trim(p_source), ''), '');
begin
  if p_pid is null or p_pid !~ '^[a-z0-9][a-z0-9-]{0,60}$' then return; end if;
  if p_quoi not in ('vue', 'fiche', 'site', 'appli', 'tel', 'itineraire', 'email', 'offre', 'offre-clic', 'presente', 'encart') then return; end if;
  if src !~ '^[a-z0-9:_-]{0,80}$' then src := ''; end if;
  insert into public.partenaires_stats (partenaire_id, jour, quoi, source, n)
  values (p_pid, (now() at time zone 'Europe/Paris')::date, p_quoi, src, 1)
  on conflict (partenaire_id, jour, quoi, source)
  -- garde-fou : 20 000 par jour et par compteur au plus
  do update set n = least(public.partenaires_stats.n + 1, 20000);
end $$;
revoke all on function public.partenaire_compter(text, text, text) from public;
grant execute on function public.partenaire_compter(text, text, text) to anon, authenticated;

-- Les chiffres d'un partenaire sur une période : l'administrateur, ou le partenaire lui-même
create or replace function public.partenaire_chiffres(p_pid text, p_debut date, p_fin date)
returns table (jour date, quoi text, source text, n integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.est_admin() or p_pid = public.mon_partenaire()) then
    raise exception 'Réservé à l’administrateur et au partenaire concerné' using errcode = '42501';
  end if;
  return query
    select s.jour, s.quoi, s.source, s.n from public.partenaires_stats s
    where s.partenaire_id = p_pid and s.jour between p_debut and p_fin
    order by s.jour;
end $$;
revoke all on function public.partenaire_chiffres(text, date, date) from public;
grant execute on function public.partenaire_chiffres(text, date, date) to authenticated;

-- ---------- 2. Les bilans du mois (préparés et validés par l'administrateur) ----------
create table if not exists public.partenaires_bilans (
  partenaire_id text not null check (partenaire_id ~ '^[a-z0-9][a-z0-9-]{0,60}$'),
  mois date not null check (extract(day from mois) = 1),
  -- brouillon : l'administrateur seul · valide : visible par le partenaire · envoye : e-mail parti
  statut text not null default 'brouillon' check (statut in ('brouillon', 'valide', 'envoye')),
  publie text check (publie is null or char_length(publie) <= 3000),      -- ce que nous avons publié (une ligne par élément)
  instagram text check (instagram is null or char_length(instagram) <= 600),
  prochain text check (prochain is null or char_length(prochain) <= 2000), -- le mois prochain (une ligne par élément)
  mot text check (mot is null or char_length(mot) <= 2000),               -- un mot de l'équipe
  chiffres jsonb,                                                          -- photo des chiffres au moment de la validation
  destinataire text check (destinataire is null or char_length(destinataire) <= 200),
  valide_le timestamptz,
  envoye_le timestamptz,
  modifie_le timestamptz not null default now(),
  primary key (partenaire_id, mois)
);
alter table public.partenaires_bilans enable row level security;
drop policy if exists "bilans partenaires : admin" on public.partenaires_bilans;
create policy "bilans partenaires : admin" on public.partenaires_bilans
  for all to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "bilans partenaires : le partenaire lit les siens" on public.partenaires_bilans;
create policy "bilans partenaires : le partenaire lit les siens" on public.partenaires_bilans
  for select to authenticated using (partenaire_id = public.mon_partenaire() and statut in ('valide', 'envoye'));
revoke all on public.partenaires_bilans from anon;
grant select, insert, update, delete on public.partenaires_bilans to authenticated;

-- ---------- 3. Pièce jointe « graphiques interactifs » (fichier .html) de l'e-mail du bilan ----------
-- Autorise les fichiers HTML dans l'espace privé des pièces jointes (créé par supabase/discussions-plus.sql).
-- Sans effet si cet espace n'existe pas encore : l'e-mail part alors sans le fichier, après votre accord.
update storage.buckets
   set allowed_mime_types = array_append(allowed_mime_types, 'text/html')
 where id = 'pieces-jointes' and allowed_mime_types is not null and not ('text/html' = any (allowed_mime_types));
