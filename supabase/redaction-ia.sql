-- Casa Besports : assistant IA de rédaction (articles et pages de la Gazette)
-- et choix des abonnés pour les notifications des nouveaux articles.
--
-- À coller une seule fois dans Supabase › SQL Editor › New query, puis « Run ».
-- À lancer APRÈS supabase/administration.sql et supabase/notifications.sql.
-- Le script peut être relancé sans risque.
-- Guide pas à pas : docs/REDACTION-IA.md

-- ========== 1. Le journal de l'assistant (coût et limite par heure) ==========
-- Une ligne par appel au modèle : qui, quoi, combien de mots-machine (« jetons ») et le coût estimé.
-- Seule la fonction serveur « redaction-ia » écrit ici ; l'administrateur lit (Admin › Contenus › Articles › Rédiger avec l'IA).
create table if not exists public.redaction_ia_journal (
  id            bigint generated always as identity primary key,
  par           uuid references auth.users(id) on delete set null,
  action        text not null,                 -- 'recherche' (web) ou 'rediger'
  cible         text,                          -- 'article' ou 'gazette'
  jetons_entree int not null default 0,
  jetons_sortie int not null default 0,
  recherches    int not null default 0,        -- nombre de recherches web faites
  cout_eur      numeric(8, 4) not null default 0,
  cree_le       timestamptz not null default now()
);
alter table public.redaction_ia_journal enable row level security;
drop policy if exists "admin lit le journal ia" on public.redaction_ia_journal;
create policy "admin lit le journal ia" on public.redaction_ia_journal for select to authenticated using (public.est_admin());
create index if not exists redaction_ia_journal_date on public.redaction_ia_journal (cree_le desc);

-- ========== 2. Ce que chaque abonné veut recevoir quand un article sort ==========
-- Réglé par l'abonné dans Mon espace › Notifications (une valeur par téléphone / ordinateur) :
--   'tous'   tous les articles annoncés par la rédaction (par défaut)
--   'suivis' seulement les articles de ses clubs suivis et de leurs disciplines
--   'aucun'  aucun article (il garde les autres notifications)
alter table public.push_abonnements add column if not exists articles text not null default 'tous';
alter table public.push_abonnements drop constraint if exists push_articles_choix;
alter table public.push_abonnements add constraint push_articles_choix check (articles in ('tous', 'suivis', 'aucun'));
-- Les clubs (identifiants) et disciplines suivis sur cet appareil : { "clubs": [...], "sports": [...] }
alter table public.push_abonnements add column if not exists suivis jsonb not null default '{}'::jsonb;

-- ========== 3. Les articles déjà annoncés (pour ne jamais prévenir deux fois du même article) ==========
create table if not exists public.articles_annonces (
  article_id text primary key,
  titre      text,
  public     text,                             -- 'tous' ou 'suivis'
  envoyees   int not null default 0,
  par        uuid references auth.users(id) on delete set null,
  cree_le    timestamptz not null default now()
);
alter table public.articles_annonces enable row level security;
drop policy if exists "admin lit les annonces" on public.articles_annonces;
create policy "admin lit les annonces" on public.articles_annonces for select to authenticated using (public.est_admin());
