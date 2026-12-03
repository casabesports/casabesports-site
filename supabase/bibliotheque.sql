-- ================================================================
-- BIBLIOTHÈQUE BE+ : livres numériques gratuits ou payants
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller › Run.
-- À lancer APRÈS supabase/administration.sql (fonction est_admin()). On peut le relancer sans risque.
--
-- 1. Autorise les PDF et EPUB dans le dossier public « site » (livres gratuits, dossier livres/).
-- 2. Crée le dossier PRIVÉ « bibliotheque » pour les livres payants : aucun lien public.
--    Seuls l'administrateur et les acheteurs du livre peuvent ouvrir son fichier (lien valable 1 heure).
-- 3. Crée la table « livres_achetes », remplie par la fonction stripe-webhook après chaque paiement.
-- Guide : docs/BIBLIOTHEQUE.md
-- ================================================================

-- ========== 1. Livres gratuits : PDF et EPUB acceptés dans « site » (images, vidéos et audio gardés) ==========
update storage.buckets
set allowed_mime_types = (
  select array_agg(distinct t) from unnest(allowed_mime_types || array['application/pdf', 'application/epub+zip']) as t
)
where id = 'site' and allowed_mime_types is not null;

-- ========== 2. Livres payants : dossier privé « bibliotheque » ==========
-- Chaque fichier est rangé dans un sous-dossier qui porte l'identifiant du livre : <identifiant>/<fichier>.pdf
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bibliotheque', 'bibliotheque', false, 52428800, array['application/pdf', 'application/epub+zip'])
on conflict (id) do update set public = false, file_size_limit = 52428800, allowed_mime_types = excluded.allowed_mime_types;

-- ========== 3. Achats ==========
create table if not exists public.livres_achetes (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  email text,
  livre_id text not null,
  montant numeric(10, 2),
  stripe_session text unique,
  stripe_paiement text,
  cree_le timestamptz not null default now()
);
create index if not exists livres_achetes_user on public.livres_achetes (user_id, livre_id);
alter table public.livres_achetes enable row level security;
-- Chacun voit ses propres achats ; l'administrateur les voit tous. Personne n'écrit depuis le site :
-- seule la fonction stripe-webhook (clé de service) enregistre un achat, après le paiement confirmé par Stripe.
drop policy if exists "acheteur voit ses livres" on public.livres_achetes;
create policy "acheteur voit ses livres" on public.livres_achetes for select to authenticated using (user_id = auth.uid() or public.est_admin());
drop policy if exists "admin gere les achats de livres" on public.livres_achetes;
create policy "admin gere les achats de livres" on public.livres_achetes for all to authenticated using (public.est_admin()) with check (public.est_admin());

-- ========== 4. Qui peut faire quoi dans le dossier « bibliotheque » ==========
drop policy if exists "admin depose des livres" on storage.objects;
create policy "admin depose des livres" on storage.objects for insert to authenticated with check (bucket_id = 'bibliotheque' and public.est_admin());
drop policy if exists "admin remplace des livres" on storage.objects;
create policy "admin remplace des livres" on storage.objects for update to authenticated using (bucket_id = 'bibliotheque' and public.est_admin());
drop policy if exists "admin supprime des livres" on storage.objects;
create policy "admin supprime des livres" on storage.objects for delete to authenticated using (bucket_id = 'bibliotheque' and public.est_admin());
-- Ouvrir un livre : l'administrateur, ou la personne qui a acheté ce livre (sous-dossier = identifiant du livre)
drop policy if exists "acheteur ouvre son livre" on storage.objects;
create policy "acheteur ouvre son livre" on storage.objects for select to authenticated using (
  bucket_id = 'bibliotheque' and (
    public.est_admin()
    or exists (select 1 from public.livres_achetes a where a.user_id = auth.uid() and a.livre_id = (storage.foldername(name))[1])
  )
);
