-- ================================================================
-- ESPACE PARTENAIRES : chaque partenaire propose ses produits et offres
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller › Run.
-- Le script peut être relancé sans risque.
--
-- Comment ça marche
--  1. L'administrateur relie un compte abonné à un partenaire
--     (Espace admin › Espace partenaires › « Donner l'accès »).
--  2. Le partenaire se connecte et ouvre « Mon espace partenaire » :
--     il crée ses fiches (produit, offre, carte cadeau, événement), avec photo.
--  3. Il les envoie « à valider » : rien n'est public tant que
--     l'administrateur n'a pas cliqué « Publier ».
--  4. Une fiche publiée qui est modifiée repasse « à valider ».
--
-- Sécurité (vérifiée par Supabase, pas seulement par le site) :
--  - un partenaire ne voit et ne modifie QUE les fiches de son entreprise ;
--  - il ne peut jamais publier lui-même ;
--  - les visiteurs ne voient que les fiches publiées et en cours de validité.
-- Nécessite supabase/administration.sql (fonction est_admin), déjà lancé.
-- ================================================================

-- ---------- 1. Qui gère quel partenaire ----------
create table if not exists public.partenaires_comptes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- identifiant du partenaire dans contenus/partenaires.js (ex. le-narval, driver50, olisto)
  partenaire_id text not null check (partenaire_id ~ '^[a-z0-9][a-z0-9-]{0,60}$'),
  nom text check (nom is null or char_length(nom) <= 120),
  ajoute_le timestamptz not null default now()
);
create index if not exists partenaires_comptes_partenaire on public.partenaires_comptes (partenaire_id);

alter table public.partenaires_comptes enable row level security;
drop policy if exists "comptes partenaires : admin" on public.partenaires_comptes;
create policy "comptes partenaires : admin" on public.partenaires_comptes
  for all to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "comptes partenaires : le sien" on public.partenaires_comptes;
create policy "comptes partenaires : le sien" on public.partenaires_comptes
  for select to authenticated using (user_id = auth.uid());
revoke all on public.partenaires_comptes from anon;
grant select, insert, update, delete on public.partenaires_comptes to authenticated;

-- Le partenaire du compte connecté (vide si ce n'est pas un compte partenaire)
create or replace function public.mon_partenaire() returns text
language sql stable security definer set search_path = public as $$
  select partenaire_id from public.partenaires_comptes where user_id = auth.uid();
$$;
revoke all on function public.mon_partenaire() from public;
grant execute on function public.mon_partenaire() to authenticated;

-- ---------- 2. Les fiches des partenaires (produits, offres…) ----------
create table if not exists public.partenaires_placements (
  id uuid primary key default gen_random_uuid(),
  partenaire_id text not null check (partenaire_id ~ '^[a-z0-9][a-z0-9-]{0,60}$'),
  type text not null default 'produit' check (type in ('produit', 'offre', 'carte-cadeau', 'evenement')),
  titre text not null check (char_length(titre) between 1 and 120),
  texte text check (texte is null or char_length(texte) <= 2000),
  image text check (image is null or char_length(image) <= 600),
  prix text check (prix is null or char_length(prix) <= 40),
  -- avantage réservé aux membres BE+ (ex. « -10 % sur présentation de la carte membre »)
  avantage text check (avantage is null or char_length(avantage) <= 200),
  lien text check (lien is null or (char_length(lien) <= 600 and lien ~* '^https://')),
  -- carte cadeau : valeur en euros et nombre de points BE+ demandés (catalogue des récompenses)
  valeur_euros numeric(8, 2) check (valeur_euros is null or valeur_euros between 0 and 10000),
  points integer check (points is null or points between 0 and 1000000),
  debut date,
  fin date,
  statut text not null default 'brouillon' check (statut in ('brouillon', 'a_valider', 'publie', 'refuse', 'retire')),
  note_admin text check (note_admin is null or char_length(note_admin) <= 1000),
  vues integer not null default 0,
  clics integer not null default 0,
  cree_par uuid references auth.users (id) on delete set null,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  envoye_le timestamptz,
  valide_le timestamptz,
  check (fin is null or debut is null or fin >= debut)
);
create index if not exists partenaires_placements_partenaire on public.partenaires_placements (partenaire_id, modifie_le desc);
create index if not exists partenaires_placements_statut on public.partenaires_placements (statut);

-- Garde-fou : ce qu'un partenaire n'a pas le droit de changer
create or replace function public.partenaires_placements_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare admin boolean := public.est_admin() or auth.uid() is null; mien text := public.mon_partenaire();
begin
  new.modifie_le := now();
  if not admin then
    if mien is null then raise exception 'Réservé aux comptes partenaires'; end if;
    new.partenaire_id := mien;
    if tg_op = 'INSERT' then
      new.cree_par := auth.uid(); new.vues := 0; new.clics := 0; new.note_admin := null; new.valide_le := null;
    else
      if old.partenaire_id <> mien then raise exception 'Fiche d''un autre partenaire'; end if;
      new.cree_par := old.cree_par; new.vues := old.vues; new.clics := old.clics;
      new.note_admin := old.note_admin; new.valide_le := old.valide_le; new.cree_le := old.cree_le;
    end if;
    -- Un partenaire ne publie jamais lui-même : une fiche publiée qu'il modifie repasse « à valider »
    if new.statut = 'publie' then
      if tg_op = 'UPDATE' and old.statut = 'publie' and new.statut = 'publie'
         and (new.titre, coalesce(new.texte, ''), coalesce(new.image, ''), coalesce(new.prix, ''), coalesce(new.avantage, ''), coalesce(new.lien, ''), new.type,
              coalesce(new.valeur_euros, -1), coalesce(new.points, -1), coalesce(new.debut, '1900-01-01'), coalesce(new.fin, '1900-01-01'))
          is not distinct from
             (old.titre, coalesce(old.texte, ''), coalesce(old.image, ''), coalesce(old.prix, ''), coalesce(old.avantage, ''), coalesce(old.lien, ''), old.type,
              coalesce(old.valeur_euros, -1), coalesce(old.points, -1), coalesce(old.debut, '1900-01-01'), coalesce(old.fin, '1900-01-01')) then
        null; -- rien n'a changé : reste publiée
      else
        new.statut := 'a_valider';
      end if;
    end if;
    if new.statut = 'refuse' then new.statut := 'brouillon'; end if;
    if new.statut = 'a_valider' and (tg_op = 'INSERT' or old.statut <> 'a_valider' or new.statut is distinct from old.statut) then new.envoye_le := now(); end if;
  else
    if new.statut = 'publie' and (tg_op = 'INSERT' or old.statut <> 'publie') then new.valide_le := now(); end if;
  end if;
  return new;
end $$;
drop trigger if exists partenaires_placements_garde on public.partenaires_placements;
create trigger partenaires_placements_garde before insert or update on public.partenaires_placements
  for each row execute function public.partenaires_placements_garde();

-- Prévient l'administrateur dans sa Messagerie quand une fiche arrive « à valider »
create or replace function public.partenaires_placements_alerte() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.statut = 'a_valider' and (tg_op = 'INSERT' or old.statut is distinct from 'a_valider') and not public.est_admin() then
    begin
      insert into public.messages (source, nom, sujet, message, page)
      values ('espace-partenaire', new.partenaire_id, 'Fiche partenaire à valider : ' || new.titre,
              'Le partenaire « ' || new.partenaire_id || ' » a envoyé une fiche à valider (' || new.type || ') : ' || new.titre
              || E'\nÀ relire dans Espace admin › Espace partenaires.', '#/admin');
    exception when others then null; -- la Messagerie n'est pas indispensable
    end;
  end if;
  return new;
end $$;
drop trigger if exists partenaires_placements_alerte on public.partenaires_placements;
create trigger partenaires_placements_alerte after insert or update on public.partenaires_placements
  for each row execute function public.partenaires_placements_alerte();

alter table public.partenaires_placements enable row level security;
drop policy if exists "placements : admin" on public.partenaires_placements;
create policy "placements : admin" on public.partenaires_placements
  for all to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "placements : le partenaire lit les siens" on public.partenaires_placements;
create policy "placements : le partenaire lit les siens" on public.partenaires_placements
  for select to authenticated using (partenaire_id = public.mon_partenaire());
drop policy if exists "placements : le partenaire crée les siens" on public.partenaires_placements;
create policy "placements : le partenaire crée les siens" on public.partenaires_placements
  for insert to authenticated with check (partenaire_id = public.mon_partenaire() and statut in ('brouillon', 'a_valider'));
drop policy if exists "placements : le partenaire modifie les siens" on public.partenaires_placements;
create policy "placements : le partenaire modifie les siens" on public.partenaires_placements
  for update to authenticated using (partenaire_id = public.mon_partenaire()) with check (partenaire_id = public.mon_partenaire());
drop policy if exists "placements : le partenaire supprime les siens" on public.partenaires_placements;
create policy "placements : le partenaire supprime les siens" on public.partenaires_placements
  for delete to authenticated using (partenaire_id = public.mon_partenaire() and statut <> 'publie');
revoke all on public.partenaires_placements from anon;
grant select, insert, update, delete on public.partenaires_placements to authenticated;

-- ---------- 3. Ce que voient les visiteurs : fiches publiées et en cours ----------
create or replace function public.placements_en_ligne()
returns table (id uuid, partenaire_id text, type text, titre text, texte text, image text, prix text, avantage text, lien text,
               valeur_euros numeric, points integer, debut date, fin date, valide_le timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.partenaire_id, p.type, p.titre, p.texte, p.image, p.prix, p.avantage, p.lien, p.valeur_euros, p.points, p.debut, p.fin, p.valide_le
  from public.partenaires_placements p
  where p.statut = 'publie'
    and (p.debut is null or p.debut <= (now() at time zone 'Europe/Paris')::date)
    and (p.fin is null or p.fin >= (now() at time zone 'Europe/Paris')::date)
  order by p.valide_le desc nulls last
  limit 300;
$$;
revoke all on function public.placements_en_ligne() from public;
grant execute on function public.placements_en_ligne() to anon, authenticated;

-- Compteurs (vues de la fiche, clics sur le lien) : seulement sur une fiche publiée
create or replace function public.placement_stat(p_id uuid, p_quoi text) returns void
language sql security definer set search_path = public as $$
  update public.partenaires_placements
     set vues = vues + case when p_quoi = 'vue' then 1 else 0 end,
         clics = clics + case when p_quoi = 'clic' then 1 else 0 end
   where id = p_id and statut = 'publie' and p_quoi in ('vue', 'clic');
$$;
revoke all on function public.placement_stat(uuid, text) from public;
grant execute on function public.placement_stat(uuid, text) to anon, authenticated;

-- ---------- 4. Photos : chaque partenaire dépose dans son dossier ----------
-- Stockage « site » (déjà créé), dossier partenaires-espace/<identifiant du partenaire>/
drop policy if exists "partenaire depose ses photos" on storage.objects;
create policy "partenaire depose ses photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'site' and (storage.foldername(name))[1] = 'partenaires-espace' and (storage.foldername(name))[2] = public.mon_partenaire());
drop policy if exists "partenaire remplace ses photos" on storage.objects;
create policy "partenaire remplace ses photos" on storage.objects for update to authenticated
  using (bucket_id = 'site' and (storage.foldername(name))[1] = 'partenaires-espace' and (storage.foldername(name))[2] = public.mon_partenaire());
drop policy if exists "partenaire lit ses photos" on storage.objects;
create policy "partenaire lit ses photos" on storage.objects for select to authenticated
  using (bucket_id = 'site' and (storage.foldername(name))[1] = 'partenaires-espace' and (storage.foldername(name))[2] = public.mon_partenaire());
drop policy if exists "partenaire supprime ses photos" on storage.objects;
create policy "partenaire supprime ses photos" on storage.objects for delete to authenticated
  using (bucket_id = 'site' and (storage.foldername(name))[1] = 'partenaires-espace' and (storage.foldername(name))[2] = public.mon_partenaire());
