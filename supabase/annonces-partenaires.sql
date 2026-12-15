-- ================================================================
-- ANNONCES DES OFFRES PARTENAIRES : notification + fenêtre sur l'accueil
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller › Run.
-- Le script peut être relancé sans risque.
--
-- Comment ça marche
--  1. L'administrateur publie une fiche de l'Espace partenaires
--     (Espace admin › Espace partenaires › « ✓ Publier »).
--  2. Juste avant, il choisit qui prévenir :
--       'clubs' = les abonnés des clubs que ce partenaire accompagne (par défaut),
--       'tous'  = tous les abonnés,
--       'aucun' = personne.
--  3. La fonction « notifications » envoie la notification (téléphone et ordinateur)
--     et l'offre s'affiche une fois, en petite fenêtre, sur l'accueil de ces abonnés.
--  4. Une même fiche n'est annoncée qu'une seule fois, même si elle est republiée.
--
-- Nécessite : supabase/notifications.sql, supabase/espace-partenaires.sql,
--             supabase/vestiaire.sql (déjà lancés).
-- Après ce script : redéployer la fonction « notifications » (Verify JWT désactivé).
-- ================================================================

-- ---------- 1. Les clubs suivis sur chaque appareil (déjà créé si redaction-ia.sql a été lancé) ----------
alter table public.push_abonnements add column if not exists suivis jsonb not null default '{}'::jsonb;

-- ---------- 2. Les offres déjà annoncées ----------
create table if not exists public.partenaires_annonces (
  placement_id uuid primary key references public.partenaires_placements (id) on delete cascade,
  partenaire_id text not null,
  public text not null check (public in ('clubs', 'tous', 'aucun')),
  -- identifiants des clubs accompagnés au moment de l'annonce (contenus/partenaires.js, champ clubs)
  clubs text[] not null default '{}',
  envoyees integer not null default 0,
  par uuid references auth.users (id) on delete set null,
  cree_le timestamptz not null default now()
);
create index if not exists partenaires_annonces_date on public.partenaires_annonces (cree_le desc);

alter table public.partenaires_annonces enable row level security;
drop policy if exists "annonces partenaires : admin lit" on public.partenaires_annonces;
create policy "annonces partenaires : admin lit" on public.partenaires_annonces
  for select to authenticated using (public.est_admin());
revoke all on public.partenaires_annonces from anon;
grant select on public.partenaires_annonces to authenticated;
-- L'écriture se fait seulement par la fonction « notifications » (clé de service).

-- ---------- 3. Pour la fenêtre de l'accueil : les annonces récentes (30 jours), fiches toujours en ligne ----------
create or replace function public.annonces_partenaires()
returns table (placement_id uuid, partenaire_id text, public text, clubs text[], cree_le timestamptz)
language sql stable security definer set search_path = public as $$
  select a.placement_id, a.partenaire_id, a.public, a.clubs, a.cree_le
  from public.partenaires_annonces a
  join public.partenaires_placements p on p.id = a.placement_id
  where a.public <> 'aucun'
    and a.cree_le > now() - interval '30 days'
    and p.statut = 'publie'
    and (p.debut is null or p.debut <= (now() at time zone 'Europe/Paris')::date)
    and (p.fin is null or p.fin >= (now() at time zone 'Europe/Paris')::date)
  order by a.cree_le desc
  limit 20;
$$;
revoke all on function public.annonces_partenaires() from public;
grant execute on function public.annonces_partenaires() to anon, authenticated;

-- ---------- 4. Les membres validés du Vestiaire de ces clubs (joueurs, parents, staff) ----------
-- Utilisé seulement par la fonction « notifications » (clé de service).
create or replace function public.partenaire_destinataires(cl text[]) returns setof uuid
language sql stable security definer set search_path = public as $$
  select distinct m.user_id from public.vestiaire_membres m
  where m.club = any (cl) and m.statut = 'valide';
$$;
revoke all on function public.partenaire_destinataires(text[]) from public, anon, authenticated;
grant execute on function public.partenaire_destinataires(text[]) to service_role;
