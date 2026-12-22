-- Casa Besports — envois d'e-mails à tous les abonnés + modèles d'e-mails par thème (Messagerie de l'admin)
-- À lancer UNE fois dans Supabase › SQL Editor (bouton Run). Sans danger si on le relance.
-- Guide : docs/ENVOI-GROUPE.md
-- Toutes ces tables sont réservées à l'administrateur (fonction est_admin(), supabase/administration.sql).

-- 1. Historique des envois groupés (qui, quand, combien)
create table if not exists public.envois_groupes (
  id bigint generated always as identity primary key,
  envoye_le timestamptz not null default now(),
  audience text not null,
  sujet text not null,
  texte text not null,
  nb_envoyes integer not null default 0,
  nb_echecs integer not null default 0,
  essai boolean not null default false
);
alter table public.envois_groupes enable row level security;
drop policy if exists "envois_groupes admin" on public.envois_groupes;
create policy "envois_groupes admin" on public.envois_groupes for all to authenticated
  using (public.est_admin()) with check (public.est_admin());

-- 2. Adresses à qui ne plus écrire (personne qui a répondu « STOP », demande de désinscription…)
create table if not exists public.emails_exclus (
  email text primary key check (email = lower(email)),
  motif text,
  ajoute_le timestamptz not null default now()
);
alter table public.emails_exclus enable row level security;
drop policy if exists "emails_exclus admin" on public.emails_exclus;
create policy "emails_exclus admin" on public.emails_exclus for all to authenticated
  using (public.est_admin()) with check (public.est_admin());

-- 3. Vos propres modèles d'e-mails (les modèles fournis avec le site sont dans js/envoi-groupe.js)
create table if not exists public.modeles_emails (
  id bigint generated always as identity primary key,
  theme text not null,
  titre text not null,
  sujet text not null default '',
  texte text not null default '',
  cree_le timestamptz not null default now()
);
alter table public.modeles_emails enable row level security;
drop policy if exists "modeles_emails admin" on public.modeles_emails;
create policy "modeles_emails admin" on public.modeles_emails for all to authenticated
  using (public.est_admin()) with check (public.est_admin());
