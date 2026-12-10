-- Casa Besports : espace partenaires (placement de produits, offres, cadeaux de fidélité)
-- et photos envoyées par la rédaction depuis l'appareil.
--
-- À coller une seule fois dans Supabase › SQL Editor › New query, puis « Run ».
-- À lancer APRÈS supabase/administration.sql (il utilise est_admin() et mon_role()).
-- Le script peut être relancé sans risque.
-- Guide : docs/ESPACE-PARTENAIRES.md et docs/ARTICLES-PHOTOS.md

-- ========== 1. Photos des articles envoyées depuis l'espace Rédaction ==========
-- Rédacteurs, chefs d'édition et correspondants déposent leurs photos dans site/redaction/<leur identifiant>/
-- (l'administrateur peut déjà tout déposer). Les photos sont publiques, comme toutes celles du site.
drop policy if exists "redaction depose ses photos" on storage.objects;
create policy "redaction depose ses photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'site' and name like 'redaction/' || auth.uid()::text || '/%'
    and coalesce(public.mon_role(), '') in ('admin', 'collaborateur', 'redacteur', 'correspondant'));
drop policy if exists "redaction remplace ses photos" on storage.objects;
create policy "redaction remplace ses photos" on storage.objects for update to authenticated
  using (bucket_id = 'site' and name like 'redaction/' || auth.uid()::text || '/%'
    and coalesce(public.mon_role(), '') in ('admin', 'collaborateur', 'redacteur', 'correspondant'));
drop policy if exists "redaction voit ses photos" on storage.objects;
create policy "redaction voit ses photos" on storage.objects for select to authenticated
  using (bucket_id = 'site' and name like 'redaction/' || auth.uid()::text || '/%');

-- ========== 2. Les accès partenaires (donnés par l'administrateur) ==========
-- Une adresse e-mail = un partenaire (identifiant de la page Partenaires, ex. « le-narval »).
create table if not exists public.partenaires_acces (
  email text primary key,
  partenaire text not null check (char_length(partenaire) between 1 and 60),
  nom text,
  cree_le timestamptz not null default now()
);
alter table public.partenaires_acces enable row level security;
drop policy if exists "admin gere les acces partenaires" on public.partenaires_acces;
create policy "admin gere les acces partenaires" on public.partenaires_acces for all to authenticated
  using (public.est_admin()) with check (public.est_admin());

-- Le partenaire de la personne connectée (e-mail confirmé), ou null
create or replace function public.mon_partenaire() returns text
language sql stable security definer set search_path = public, auth as $$
  select a.partenaire from public.partenaires_acces a
  join auth.users u on lower(u.email) = lower(a.email)
  where u.id = auth.uid() and u.email_confirmed_at is not null
  limit 1;
$$;
revoke all on function public.mon_partenaire() from public;
grant execute on function public.mon_partenaire() to authenticated;

-- ========== 3. Produits, offres et cadeaux proposés par les partenaires ==========
-- type : produit (placement de produit), offre (avantage pour les abonnés), cadeau (cadeau fidélité des Jeux, 10 000 points)
-- statut : propose (en attente), publie (visible sur le site), refuse, retire
create table if not exists public.partenaires_produits (
  id uuid primary key default gen_random_uuid(),
  partenaire text not null,
  type text not null default 'produit' check (type in ('produit', 'offre', 'cadeau')),
  titre text not null check (char_length(titre) between 2 and 120),
  description text check (char_length(coalesce(description, '')) <= 1500),
  prix text check (char_length(coalesce(prix, '')) <= 60),
  lien text check (lien is null or lien = '' or lien ~* '^https://'),
  image text check (char_length(coalesce(image, '')) <= 600),
  debut date,
  fin date,
  statut text not null default 'propose' check (statut in ('propose', 'publie', 'refuse', 'retire')),
  note_admin text,
  auteur uuid default auth.uid(),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists partenaires_produits_partenaire on public.partenaires_produits (partenaire, statut);
alter table public.partenaires_produits enable row level security;

-- Garde-fou : un partenaire ne touche qu'à ses fiches, et toute modification repasse en validation
create or replace function public.pp_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.est_admin() then new.modifie_le := now(); return new; end if;
  if public.mon_partenaire() is null then raise exception 'Réservé aux partenaires de Casa Besports'; end if;
  new.partenaire := public.mon_partenaire();
  if tg_op = 'INSERT' then
    new.auteur := auth.uid(); new.cree_le := now();
    new.statut := 'propose'; new.note_admin := null;
  else
    if old.partenaire <> public.mon_partenaire() then raise exception 'Cette fiche ne vous appartient pas'; end if;
    -- retirer sa fiche reste possible ; toute autre modification repasse en validation
    if new.statut <> 'retire' then new.statut := 'propose'; end if;
    new.note_admin := old.note_admin; new.auteur := old.auteur; new.cree_le := old.cree_le;
  end if;
  new.modifie_le := now();
  return new;
end $$;
drop trigger if exists pp_garde on public.partenaires_produits;
create trigger pp_garde before insert or update on public.partenaires_produits for each row execute function public.pp_garde();

drop policy if exists "pp lecture" on public.partenaires_produits;
create policy "pp lecture" on public.partenaires_produits for select to anon, authenticated
  using (statut = 'publie' and (fin is null or fin >= current_date) and (debut is null or debut <= current_date)
    or (auth.uid() is not null and (public.est_admin() or partenaire = public.mon_partenaire())));
drop policy if exists "pp ajout" on public.partenaires_produits;
create policy "pp ajout" on public.partenaires_produits for insert to authenticated
  with check (public.est_admin() or partenaire = public.mon_partenaire());
drop policy if exists "pp modification" on public.partenaires_produits;
create policy "pp modification" on public.partenaires_produits for update to authenticated
  using (public.est_admin() or partenaire = public.mon_partenaire());
drop policy if exists "pp suppression" on public.partenaires_produits;
create policy "pp suppression" on public.partenaires_produits for delete to authenticated
  using (public.est_admin() or (partenaire = public.mon_partenaire() and statut <> 'publie'));

-- ========== 4. Photos des partenaires : site/partenaires/<identifiant du partenaire>/ ==========
drop policy if exists "partenaire depose ses photos" on storage.objects;
create policy "partenaire depose ses photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'site' and public.mon_partenaire() is not null and name like 'partenaires/' || public.mon_partenaire() || '/%');
drop policy if exists "partenaire remplace ses photos" on storage.objects;
create policy "partenaire remplace ses photos" on storage.objects for update to authenticated
  using (bucket_id = 'site' and public.mon_partenaire() is not null and name like 'partenaires/' || public.mon_partenaire() || '/%');
drop policy if exists "partenaire voit ses photos" on storage.objects;
create policy "partenaire voit ses photos" on storage.objects for select to authenticated
  using (bucket_id = 'site' and public.mon_partenaire() is not null and name like 'partenaires/' || public.mon_partenaire() || '/%');
