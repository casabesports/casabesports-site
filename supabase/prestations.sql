-- ================================================================
-- BE+ PRESTATIONS : KINSEMY Agency (image et carrière) + professionnels indépendants référencés (décembre 2026)
--   1. Cahier des charges des prestataires : rédigé par l'administrateur (réglages du module « business »)
--   2. Référencement des indépendants (photographes, vidéastes, rédacteurs, préparateurs…) : validé par l'admin
--   3. Catalogue des prestations : KINSEMY Agency (organisation partenaire) et indépendants, publié après validation
--   4. Réservations et suivi : demande → devis → accord → planification → réalisation → livraison → validation
--   5. Livrables : fichiers privés (lien sécurisé à durée limitée), validation par le client, autorisation de publication
--   6. Facturation et suivi commercial : référence de facture, montant, règlement (AUCUN paiement en ligne ici)
--   7. Lien avec le registre des intermédiations : chaque prestation réalisée y entre toute seule, avec la commission due
--
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller tout ce fichier › Run.
-- À lancer APRÈS supabase/ecosysteme.sql (il utilise be_modules, be_organisations, be_intermediations…).
-- Le script peut être relancé sans risque : il ne change ni l'état des modules, ni ce que vous avez déjà saisi.
--
-- Règles tenues par la base (pas seulement par le site) :
--   • rien n'est réservable tant que le module (« kinsemy » ou « business ») n'est pas ouvert ; au départ : « Projet » ;
--   • un indépendant ne publie rien lui-même : chaque prestation passe « à valider » puis l'admin la publie ;
--   • une prestation d'image (shooting, portrait vidéo, highlights…) exige l'accord de droit à l'image du client ;
--   • pour un mineur, rien n'est planifié sans l'accord parental validé par BE+ (colonne accord_parental de be_carriere) ;
--   • le client et le prestataire voient leur réservation ; un autre prestataire ou partenaire ne la voit jamais ;
--   • les fichiers livrés sont privés : seules les deux parties (et l'admin) peuvent les ouvrir ;
--   • les conditions de commission d'une organisation restent visibles de l'admin seul (be_org_conditions).
-- ================================================================

do $$ begin
  if to_regclass('public.be_modules') is null or to_regclass('public.be_intermediations') is null then
    raise exception 'Lancez d''abord supabase/ecosysteme.sql (tables be_modules et be_intermediations absentes).';
  end if;
end $$;

-- Script lancé depuis la console Supabase (SQL Editor) : pas de compte connecté, droits du propriétaire de la base
create or replace function public.be_console() returns boolean language sql stable as $$
  select auth.uid() is null and session_user not in ('authenticator', 'anon', 'authenticated');
$$;

-- ========== 1. Cahier des charges des prestataires (texte modifiable dans l'admin) ==========
update public.be_modules set reglages = reglages || jsonb_build_object('cahier', jsonb_build_object('version', 1, 'texte',
'1. Identité : vous exercez sous un statut déclaré (micro-entreprise, société, association) et indiquez votre numéro SIRET.
2. Assurance : vous disposez d''une responsabilité civile professionnelle couvrant vos prestations.
3. Prix : vos tarifs sont affichés TTC ou HT clairement, avec ce qui est inclus. Le devis précise le prix final avant tout accord.
4. Délais : vous annoncez un délai de livraison réaliste et vous le tenez. Tout retard est signalé dans le suivi de la réservation.
5. Droit à l''image : vous ne photographiez ni ne filmez personne sans son accord ; pour un mineur, sans l''accord écrit de ses parents.
6. Livrables : vous déposez vos fichiers dans BE+ ; le client les valide ou demande une retouche. Vous ne publiez un contenu qu''avec son autorisation.
7. Confidentialité : les informations des clients ne servent qu''à la prestation. Vous ne les revendez ni ne les réutilisez.
8. Facturation : vous facturez vous-même le client. BE+ n''encaisse rien à votre place sans accord écrit préalable.
9. Commission : la commission de mise en relation de BE+ est fixée dans votre accord de référencement ; elle n''est jamais prélevée sans votre accord.
10. Hors champ : aucune négociation de contrat sportif, de transfert ou d''opération financière (réservée aux professionnels habilités).
11. Qualité : BE+ peut suspendre le référencement en cas de plaintes répétées, de retard grave ou de manquement à ces règles.'))
where id = 'business' and not (reglages ? 'cahier');

-- ========== 2. Référencement des indépendants ==========
create table if not exists public.be_prestataires (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nom_pro text not null check (length(nom_pro) between 2 and 120),
  activite text not null default 'autre' check (activite in ('photographe', 'videaste', 'redacteur', 'createur', 'preparateur', 'coach', 'graphiste', 'communication', 'autre')),
  presentation text check (length(coalesce(presentation, '')) <= 2000),
  zone text check (length(coalesce(zone, '')) <= 160),
  portfolio text check (length(coalesce(portfolio, '')) <= 300),
  siret text check (length(coalesce(siret, '')) <= 20),
  assurance_rc boolean not null default false,
  contact_email text check (length(coalesce(contact_email, '')) <= 200),
  contact_tel text check (length(coalesce(contact_tel, '')) <= 40),
  cahier_version int,                         -- version du cahier des charges acceptée
  cahier_accepte_le timestamptz,
  statut text not null default 'demande' check (statut in ('demande', 'reference', 'suspendu', 'refuse')),
  taux_commission numeric(5, 2) check (taux_commission between 0 and 100),   -- fixé par l'admin, lu par le prestataire lui-même
  note_admin text check (length(coalesce(note_admin, '')) <= 2000),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
alter table public.be_prestataires enable row level security;

create or replace function public.be_prestataires_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.maj_le := now();
  if public.est_admin() or public.be_console() then return new; end if;
  if new.user_id is distinct from auth.uid() then raise exception 'Fiche d''un autre compte'; end if;
  if new.cahier_version is null then raise exception 'Acceptez le cahier des charges des prestataires BE+ pour demander votre référencement.'; end if;
  if tg_op = 'INSERT' then
    new.statut := 'demande'; new.taux_commission := null; new.note_admin := null; new.cahier_accepte_le := now();
  else
    new.taux_commission := old.taux_commission; new.note_admin := old.note_admin;
    new.statut := case when old.statut = 'refuse' then 'demande' else old.statut end;   -- nouvelle demande après un refus
    if new.cahier_version is distinct from old.cahier_version then new.cahier_accepte_le := now(); else new.cahier_accepte_le := old.cahier_accepte_le; end if;
  end if;
  return new;
end $$;
drop trigger if exists be_prestataires_garde on public.be_prestataires;
create trigger be_prestataires_garde before insert or update on public.be_prestataires for each row execute function public.be_prestataires_garde();

-- Un prestataire référencé est-il actif ?
create or replace function public.be_prestataire_actif(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.be_prestataires p where p.user_id = u and p.statut = 'reference');
$$;

drop policy if exists "prestataires lecture" on public.be_prestataires;
create policy "prestataires lecture" on public.be_prestataires for select to authenticated using (user_id = auth.uid() or public.est_admin());
drop policy if exists "prestataires ajout" on public.be_prestataires;
create policy "prestataires ajout" on public.be_prestataires for insert to authenticated with check (user_id = auth.uid() or public.est_admin());
drop policy if exists "prestataires modif" on public.be_prestataires;
create policy "prestataires modif" on public.be_prestataires for update to authenticated using (user_id = auth.uid() or public.est_admin()) with check (user_id = auth.uid() or public.est_admin());
drop policy if exists "prestataires suppression" on public.be_prestataires;
create policy "prestataires suppression" on public.be_prestataires for delete to authenticated using (user_id = auth.uid() or public.est_admin());
grant select, insert, update, delete on public.be_prestataires to authenticated;
revoke all on public.be_prestataires from anon;

-- Fiche publique d'un prestataire (sans coordonnées, sans SIRET, sans commission) : pour le catalogue
create or replace function public.be_prestataires_publics()
returns table (user_id uuid, nom_pro text, activite text, presentation text, zone text, portfolio text)
language sql stable security definer set search_path = public as $$
  select p.user_id, p.nom_pro, p.activite, p.presentation, p.zone, p.portfolio from public.be_prestataires p
  where p.statut = 'reference' and (public.be_module_ouvert('business') or public.est_admin()) order by p.nom_pro;
$$;

-- ========== 3. Catalogue des prestations ==========
create table if not exists public.be_prestations (
  id uuid primary key default gen_random_uuid(),
  module_id text not null default 'business' check (module_id in ('kinsemy', 'business')),
  org_id uuid references public.be_organisations (id) on delete cascade,        -- KINSEMY Agency (ou autre agence partenaire)
  prestataire_id uuid references auth.users (id) on delete cascade,             -- indépendant référencé
  categorie text not null default 'autre' check (categorie in ('pack_image', 'branding', 'shooting', 'portrait_video', 'highlights', 'communication',
    'image_publique', 'sponsoring', 'partenaires', 'accompagnement', 'debutants', 'redaction', 'preparation', 'autre')),
  titre text not null check (length(titre) between 3 and 120),
  accroche text check (length(coalesce(accroche, '')) <= 240),
  description text check (length(coalesce(description, '')) <= 4000),
  livrables text check (length(coalesce(livrables, '')) <= 2000),
  delai text check (length(coalesce(delai, '')) <= 120),
  publics text[] not null default '{}',             -- sportif, jeune, photographe, redacteur, createur, club… (vide = tous)
  prix_mode text not null default 'devis' check (prix_mode in ('devis', 'fixe', 'fourchette')),
  prix_min numeric(10, 2) check (prix_min >= 0),
  prix_max numeric(10, 2) check (prix_max >= 0),
  tarif_valide boolean not null default false,      -- false : affiché « tarif indicatif, à confirmer »
  droit_image boolean not null default false,       -- la prestation photographie ou filme le client
  statut text not null default 'brouillon' check (statut in ('brouillon', 'a_valider', 'publie', 'retire')),
  ordre int not null default 100,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now(),
  check ((org_id is not null) <> (prestataire_id is not null))
);
alter table public.be_prestations enable row level security;

create or replace function public.be_prestations_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.maj_le := now();
  if new.categorie in ('pack_image', 'shooting', 'portrait_video', 'highlights') then new.droit_image := true; end if;
  if public.est_admin() or public.be_console() then return new; end if;
  if tg_op = 'INSERT' then
    if new.org_id is not null then
      if not (public.be_org_membre(new.org_id) and public.be_org_peut(new.org_id, 'prestations')) then raise exception 'Réservé aux membres de l''organisation (permission « Prestations »)'; end if;
      new.module_id := case when exists (select 1 from public.be_organisations g where g.id = new.org_id and 'kinsemy' = any (g.modules)) then 'kinsemy' else 'business' end;
    else
      new.prestataire_id := auth.uid(); new.module_id := 'business';
      if not public.be_prestataire_actif(auth.uid()) then raise exception 'Votre référencement de prestataire doit d''abord être validé par BE+.'; end if;
    end if;
  else
    new.org_id := old.org_id; new.prestataire_id := old.prestataire_id; new.module_id := old.module_id; new.ordre := old.ordre;
  end if;
  -- Seul BE+ publie et valide un tarif : toute modification repasse « à valider »
  new.tarif_valide := case when tg_op = 'UPDATE' and new.prix_min is not distinct from old.prix_min and new.prix_max is not distinct from old.prix_max and new.prix_mode = old.prix_mode then old.tarif_valide else false end;
  if new.statut = 'publie' or (tg_op = 'UPDATE' and old.statut = 'publie' and new.statut <> 'retire') then new.statut := 'a_valider'; end if;
  return new;
end $$;
drop trigger if exists be_prestations_garde on public.be_prestations;
create trigger be_prestations_garde before insert or update on public.be_prestations for each row execute function public.be_prestations_garde();

drop policy if exists "prestations lecture" on public.be_prestations;
create policy "prestations lecture" on public.be_prestations for select to authenticated
  using ((statut = 'publie' and public.be_module_ouvert(module_id)) or public.est_admin() or ((prestataire_id is not null and prestataire_id = auth.uid()) or (org_id is not null and public.be_org_membre(org_id) and public.be_org_peut(org_id, 'prestations'))));
drop policy if exists "prestations lecture sans compte" on public.be_prestations;
create policy "prestations lecture sans compte" on public.be_prestations for select to anon using (statut = 'publie' and public.be_module_ouvert(module_id));
drop policy if exists "prestations ajout" on public.be_prestations;
create policy "prestations ajout" on public.be_prestations for insert to authenticated with check (true);   -- contrôlé par be_prestations_garde
drop policy if exists "prestations modif" on public.be_prestations;
create policy "prestations modif" on public.be_prestations for update to authenticated
  using (public.est_admin() or ((prestataire_id is not null and prestataire_id = auth.uid()) or (org_id is not null and public.be_org_membre(org_id) and public.be_org_peut(org_id, 'prestations')))) with check (public.est_admin() or ((prestataire_id is not null and prestataire_id = auth.uid()) or (org_id is not null and public.be_org_membre(org_id) and public.be_org_peut(org_id, 'prestations'))));
drop policy if exists "prestations suppression" on public.be_prestations;
create policy "prestations suppression" on public.be_prestations for delete to authenticated
  using (public.est_admin() or (((prestataire_id is not null and prestataire_id = auth.uid()) or (org_id is not null and public.be_org_membre(org_id) and public.be_org_peut(org_id, 'prestations'))) and statut <> 'publie'));
grant select on public.be_prestations to anon, authenticated;
grant insert, update, delete on public.be_prestations to authenticated;

-- ========== 4. Réservations ==========
create sequence if not exists public.be_reservations_seq;
create table if not exists public.be_reservations (
  id uuid primary key default gen_random_uuid(),
  ref text unique,
  prestation_id uuid references public.be_prestations (id) on delete set null,
  titre text,                                        -- copie du titre (garde l'historique si la prestation est retirée)
  module_id text,
  org_id uuid references public.be_organisations (id) on delete set null,
  prestataire_id uuid references auth.users (id) on delete set null,
  client_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_nom text check (length(coalesce(client_nom, '')) <= 120),
  client_email text check (length(coalesce(client_email, '')) <= 200),
  client_tel text check (length(coalesce(client_tel, '')) <= 40),
  pour_mineur boolean not null default false,
  tuteur_nom text check (length(coalesce(tuteur_nom, '')) <= 120),
  tuteur_email text check (length(coalesce(tuteur_email, '')) <= 200),
  accord_droit_image boolean not null default false,
  date_souhaitee date,
  lieu text check (length(coalesce(lieu, '')) <= 200),
  message text check (length(coalesce(message, '')) <= 3000),
  source text not null default 'catalogue' check (source in ('catalogue', 'potentiel', 'carriere', 'sondage', 'lien', 'admin')),   -- attribution, sans pistage
  statut text not null default 'demande' check (statut in ('demande', 'devis', 'acceptee', 'planifiee', 'realisee', 'livree', 'validee', 'annulee', 'litige')),
  devis_montant numeric(10, 2) check (devis_montant >= 0),
  devis_detail text check (length(coalesce(devis_detail, '')) <= 3000),
  date_prevue timestamptz,
  facture_ref text check (length(coalesce(facture_ref, '')) <= 60),
  facture_montant numeric(10, 2) check (facture_montant >= 0),
  reglement text not null default 'a_regler' check (reglement in ('a_regler', 'regle', 'sans_objet')),
  intermediation_id uuid references public.be_intermediations (id) on delete set null,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
alter table public.be_reservations enable row level security;

-- Qui est de quel côté ?
create or replace function public.be_resa_cote_presta(r uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.be_reservations x where x.id = r and (
    (x.prestataire_id is not null and x.prestataire_id = auth.uid()) or (x.org_id is not null and public.be_org_membre(x.org_id) and public.be_org_peut(x.org_id, 'prestations'))));
$$;
create or replace function public.be_resa_participant(r uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or public.be_resa_cote_presta(r) or exists (select 1 from public.be_reservations x where x.id = r and x.client_id = auth.uid());
$$;

create or replace function public.be_reservations_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare p public.be_prestations; c public.be_carriere; presta boolean; client boolean; adm boolean; ordre text[] := array['demande', 'devis', 'acceptee', 'planifiee', 'realisee', 'livree', 'validee'];
begin
  if current_setting('be.systeme', true) = '1' then return new; end if;   -- mise à jour faite par BE+ (lien vers le registre)
  adm := public.est_admin() or public.be_console();
  new.maj_le := now();
  if tg_op = 'INSERT' then
    select * into p from public.be_prestations where id = new.prestation_id;
    if p.id is null then raise exception 'Prestation introuvable'; end if;
    if not adm then
      if p.statut <> 'publie' or not public.be_module_ouvert(p.module_id) then raise exception 'Cette prestation n''est pas encore réservable sur BE+.'; end if;
      new.client_id := auth.uid(); new.statut := 'demande'; new.source := case when new.source = 'admin' then 'catalogue' else new.source end;
      new.devis_montant := null; new.devis_detail := null; new.date_prevue := null; new.facture_ref := null; new.facture_montant := null; new.reglement := 'a_regler'; new.intermediation_id := null;
      if p.prestataire_id = auth.uid() then raise exception 'Vous ne pouvez pas réserver votre propre prestation'; end if;
    end if;
    new.titre := p.titre; new.module_id := p.module_id; new.org_id := p.org_id; new.prestataire_id := p.prestataire_id;
    if p.droit_image and not new.accord_droit_image then raise exception 'Cette prestation vous photographie ou vous filme : cochez l''accord de droit à l''image.'; end if;
    select * into c from public.be_carriere where user_id = new.client_id;
    if c.mineur then new.pour_mineur := true; end if;
    if new.pour_mineur and (coalesce(trim(new.tuteur_nom), '') = '' or coalesce(trim(new.tuteur_email), '') = '') then
      raise exception 'Pour un mineur, indiquez le nom et l''e-mail d''un parent ou tuteur.';
    end if;
    if new.ref is null then new.ref := 'BE-P-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.be_reservations_seq')::text, 4, '0'); end if;
    return new;
  end if;

  -- Mise à jour : ce que chacun peut changer
  new.id := old.id; new.ref := old.ref; new.prestation_id := old.prestation_id; new.titre := old.titre; new.module_id := old.module_id;
  new.org_id := old.org_id; new.prestataire_id := old.prestataire_id; new.client_id := old.client_id; new.cree_le := old.cree_le;
  if not adm then
    new.intermediation_id := old.intermediation_id; new.source := old.source; new.pour_mineur := old.pour_mineur or new.pour_mineur;
    presta := public.be_resa_cote_presta(old.id); client := old.client_id = auth.uid();
    if client and not presta then
      -- Le client : accepter le devis, valider la livraison, annuler avant réalisation, signaler un litige, compléter sa demande
      new.devis_montant := old.devis_montant; new.devis_detail := old.devis_detail; new.date_prevue := old.date_prevue;
      new.facture_ref := old.facture_ref; new.facture_montant := old.facture_montant; new.reglement := old.reglement;
      if new.statut is distinct from old.statut and not (
        (old.statut = 'devis' and new.statut = 'acceptee') or (old.statut = 'livree' and new.statut = 'validee')
        or (new.statut = 'annulee' and old.statut in ('demande', 'devis', 'acceptee', 'planifiee')) or (new.statut = 'litige' and old.statut not in ('annulee', 'demande'))) then
        raise exception 'Changement d''étape non autorisé';
      end if;
      if old.statut <> 'demande' then new.message := old.message; new.date_souhaitee := old.date_souhaitee; new.lieu := old.lieu; end if;
      new.accord_droit_image := old.accord_droit_image or new.accord_droit_image;
    elsif presta then
      -- Le prestataire : devis, planification, réalisation, livraison, facture ; jamais la validation du client
      new.client_nom := old.client_nom; new.client_email := old.client_email; new.client_tel := old.client_tel; new.message := old.message;
      new.tuteur_nom := old.tuteur_nom; new.tuteur_email := old.tuteur_email; new.accord_droit_image := old.accord_droit_image;
      new.date_souhaitee := old.date_souhaitee; new.lieu := old.lieu;
      if new.statut is distinct from old.statut and not (
        (new.statut = 'devis' and old.statut in ('demande', 'devis')) or (new.statut = 'planifiee' and old.statut in ('acceptee', 'planifiee'))
        or (new.statut = 'realisee' and old.statut = 'planifiee') or (new.statut = 'livree' and old.statut in ('realisee', 'livree'))
        or (new.statut = 'annulee' and old.statut in ('demande', 'devis', 'acceptee', 'planifiee')) or (new.statut = 'litige' and old.statut not in ('annulee', 'demande'))) then
        raise exception 'Changement d''étape non autorisé';
      end if;
      if new.statut = 'devis' and coalesce(new.devis_montant, 0) <= 0 then raise exception 'Indiquez le montant du devis.'; end if;
      if old.statut not in ('demande', 'devis') then new.devis_montant := old.devis_montant; new.devis_detail := old.devis_detail; end if;
    else
      raise exception 'Réservation d''un autre compte';
    end if;
  end if;
  -- Mineur : rien n'est planifié sans l'accord parental validé par BE+
  if new.pour_mineur and new.statut in ('planifiee', 'realisee', 'livree', 'validee') and old.statut not in ('planifiee', 'realisee', 'livree', 'validee')
     and not exists (select 1 from public.be_carriere cc where cc.user_id = new.client_id and cc.accord_parental) and not adm then
    raise exception 'Client mineur : l''accord parental doit d''abord être validé par BE+.';
  end if;
  return new;
end $$;
drop trigger if exists be_reservations_garde on public.be_reservations;
create trigger be_reservations_garde before insert or update on public.be_reservations for each row execute function public.be_reservations_garde();

drop policy if exists "resa lecture" on public.be_reservations;
create policy "resa lecture" on public.be_reservations for select to authenticated
  using (client_id = auth.uid() or public.est_admin() or (prestataire_id is not null and prestataire_id = auth.uid())
    or (org_id is not null and public.be_org_membre(org_id) and public.be_org_peut(org_id, 'prestations')));
drop policy if exists "resa ajout" on public.be_reservations;
create policy "resa ajout" on public.be_reservations for insert to authenticated with check (client_id = auth.uid() or public.est_admin());
drop policy if exists "resa modif" on public.be_reservations;
create policy "resa modif" on public.be_reservations for update to authenticated using (public.be_resa_participant(id)) with check (public.be_resa_participant(id));
drop policy if exists "resa suppression" on public.be_reservations;
create policy "resa suppression" on public.be_reservations for delete to authenticated using (public.est_admin());
grant select, insert, update, delete on public.be_reservations to authenticated;
revoke all on public.be_reservations from anon;

-- ========== 5. Suivi (messages et étapes) ==========
create table if not exists public.be_resa_suivi (
  id uuid primary key default gen_random_uuid(),
  resa_id uuid not null references public.be_reservations (id) on delete cascade,
  auteur_id uuid default auth.uid() references auth.users (id) on delete set null,
  cote text not null default 'client' check (cote in ('client', 'prestataire', 'be', 'systeme')),
  type text not null default 'message' check (type in ('message', 'etape', 'livrable', 'validation', 'retouche')),
  texte text not null check (length(texte) between 1 and 3000),
  cree_le timestamptz not null default now()
);
alter table public.be_resa_suivi enable row level security;
create index if not exists be_resa_suivi_resa on public.be_resa_suivi (resa_id, cree_le);
create or replace function public.be_resa_suivi_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if current_setting('be.systeme', true) = '1' then return new; end if;
  new.auteur_id := auth.uid();
  new.cote := case when public.est_admin() and not public.be_resa_cote_presta(new.resa_id) and not exists (select 1 from public.be_reservations x where x.id = new.resa_id and x.client_id = auth.uid()) then 'be'
                   when public.be_resa_cote_presta(new.resa_id) then 'prestataire' else 'client' end;
  if new.type = 'etape' then new.type := 'message'; end if;
  return new;
end $$;
drop trigger if exists be_resa_suivi_garde on public.be_resa_suivi;
create trigger be_resa_suivi_garde before insert on public.be_resa_suivi for each row execute function public.be_resa_suivi_garde();
drop policy if exists "suivi lecture" on public.be_resa_suivi;
create policy "suivi lecture" on public.be_resa_suivi for select to authenticated using (public.be_resa_participant(resa_id));
drop policy if exists "suivi ajout" on public.be_resa_suivi;
create policy "suivi ajout" on public.be_resa_suivi for insert to authenticated with check (public.be_resa_participant(resa_id));
grant select, insert on public.be_resa_suivi to authenticated;
revoke all on public.be_resa_suivi from anon;

-- ========== 6. Livrables (fichiers privés ou lien) ==========
create table if not exists public.be_livrables (
  id uuid primary key default gen_random_uuid(),
  resa_id uuid not null references public.be_reservations (id) on delete cascade,
  titre text not null check (length(titre) between 1 and 160),
  chemin text check (length(coalesce(chemin, '')) <= 400),         -- fichier dans le stockage privé « be-prestations » : <réservation>/<fichier>
  lien text check (lien is null or lien ~ '^https://' and length(lien) <= 600),   -- ou lien externe (galerie, transfert)
  type_mime text check (length(coalesce(type_mime, '')) <= 100),
  taille bigint,
  version int not null default 1,
  statut text not null default 'propose' check (statut in ('propose', 'valide', 'retouche')),
  commentaire text check (length(coalesce(commentaire, '')) <= 2000),
  publication_autorisee boolean not null default false,          -- le client autorise le prestataire à s'en servir (portfolio, réseaux)
  depose_par uuid default auth.uid() references auth.users (id) on delete set null,
  cree_le timestamptz not null default now(),
  valide_le timestamptz,
  check (chemin is not null or lien is not null)
);
alter table public.be_livrables enable row level security;
create or replace function public.be_livrables_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare client boolean;
begin
  if public.est_admin() or public.be_console() then return new; end if;
  if tg_op = 'INSERT' then
    if not public.be_resa_cote_presta(new.resa_id) then raise exception 'Seul le prestataire dépose les livrables'; end if;
    new.depose_par := auth.uid(); new.statut := 'propose'; new.publication_autorisee := false; new.valide_le := null; new.commentaire := null;
    if new.chemin is not null and split_part(new.chemin, '/', 1) <> new.resa_id::text then raise exception 'Chemin de fichier invalide'; end if;
    return new;
  end if;
  client := exists (select 1 from public.be_reservations x where x.id = old.resa_id and x.client_id = auth.uid());
  if client and not public.be_resa_cote_presta(old.resa_id) then
    -- Le client valide, demande une retouche, commente, autorise ou non la publication ; il ne change pas le fichier
    new.titre := old.titre; new.chemin := old.chemin; new.lien := old.lien; new.version := old.version; new.depose_par := old.depose_par; new.type_mime := old.type_mime; new.taille := old.taille;
    new.valide_le := case when new.statut = 'valide' then coalesce(old.valide_le, now()) else null end;
  else
    -- Le prestataire remplace le fichier (nouvelle version) : la validation repart de zéro
    new.publication_autorisee := old.publication_autorisee; new.commentaire := old.commentaire;
    if new.chemin is distinct from old.chemin or new.lien is distinct from old.lien then new.version := old.version + 1; new.statut := 'propose'; new.valide_le := null;
    else new.statut := old.statut; new.valide_le := old.valide_le; end if;
  end if;
  return new;
end $$;
drop trigger if exists be_livrables_garde on public.be_livrables;
create trigger be_livrables_garde before insert or update on public.be_livrables for each row execute function public.be_livrables_garde();
drop policy if exists "livrables lecture" on public.be_livrables;
create policy "livrables lecture" on public.be_livrables for select to authenticated using (public.be_resa_participant(resa_id));
drop policy if exists "livrables ajout" on public.be_livrables;
create policy "livrables ajout" on public.be_livrables for insert to authenticated with check (public.be_resa_participant(resa_id));
drop policy if exists "livrables modif" on public.be_livrables;
create policy "livrables modif" on public.be_livrables for update to authenticated using (public.be_resa_participant(resa_id)) with check (public.be_resa_participant(resa_id));
drop policy if exists "livrables suppression" on public.be_livrables;
create policy "livrables suppression" on public.be_livrables for delete to authenticated using (public.est_admin() or (public.be_resa_cote_presta(resa_id) and statut <> 'valide'));
grant select, insert, update, delete on public.be_livrables to authenticated;
revoke all on public.be_livrables from anon;

-- Stockage privé des livrables : 50 Mo par fichier (photos, vidéos courtes, PDF, archives). Lien d'accès à durée limitée.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('be-prestations', 'be-prestations', false, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/tiff',
  'video/mp4', 'video/quicktime', 'video/webm', 'application/pdf', 'application/zip', 'application/x-zip-compressed', 'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.be_presta_resa_du_chemin(chemin text) returns uuid
language plpgsql immutable as $$
begin return split_part(chemin, '/', 1)::uuid; exception when others then return null; end $$;
drop policy if exists "prestations fichiers lecture" on storage.objects;
create policy "prestations fichiers lecture" on storage.objects for select to authenticated
  using (bucket_id = 'be-prestations' and public.be_resa_participant(public.be_presta_resa_du_chemin(name)));
drop policy if exists "prestations fichiers depot" on storage.objects;
create policy "prestations fichiers depot" on storage.objects for insert to authenticated
  with check (bucket_id = 'be-prestations' and (public.be_resa_cote_presta(public.be_presta_resa_du_chemin(name)) or public.est_admin()));
drop policy if exists "prestations fichiers retrait" on storage.objects;
create policy "prestations fichiers retrait" on storage.objects for delete to authenticated
  using (bucket_id = 'be-prestations' and (owner_id = auth.uid()::text or public.est_admin()));

-- ========== 7. Étapes automatiques + registre des intermédiations ==========
create or replace function public.be_reservations_apres() returns trigger
language plpgsql security definer set search_path = public as $$
declare lib text; taux numeric; montant numeric; iid uuid; nom_presta text; etat_reg text;
begin
  if tg_op = 'UPDATE' and new.statut is not distinct from old.statut and new.facture_montant is not distinct from old.facture_montant and new.reglement is not distinct from old.reglement then
    return new;
  end if;
  perform set_config('be.systeme', '1', true);
  if tg_op = 'INSERT' then
    insert into public.be_resa_suivi (resa_id, auteur_id, cote, type, texte) values (new.id, auth.uid(), 'systeme', 'etape', 'Demande envoyée.');
  elsif new.statut is distinct from old.statut then
    lib := ('{"devis": "Devis envoyé", "acceptee": "Devis accepté", "planifiee": "Prestation planifiée", "realisee": "Prestation réalisée",
      "livree": "Livrables déposés", "validee": "Livraison validée par le client", "annulee": "Réservation annulée", "litige": "Litige signalé : BE+ est prévenu"}'::jsonb ->> new.statut);
    insert into public.be_resa_suivi (resa_id, auteur_id, cote, type, texte) values (new.id, auth.uid(), 'systeme', 'etape', coalesce(lib, new.statut) || '.');
  end if;
  perform set_config('be.systeme', '0', true);

  -- Registre : dès que la prestation est réalisée, une ligne « BE+ Business » est créée ou mise à jour (commission due selon l'accord)
  if new.statut in ('realisee', 'livree', 'validee', 'litige', 'annulee') then
    montant := coalesce(new.facture_montant, new.devis_montant, 0);
    if new.org_id is not null then select c.taux_commission into taux from public.be_org_conditions c where c.org_id = new.org_id;
      select g.nom into nom_presta from public.be_organisations g where g.id = new.org_id;
    else select p.taux_commission, p.nom_pro into taux, nom_presta from public.be_prestataires p where p.user_id = new.prestataire_id; end if;
    etat_reg := case new.statut when 'validee' then 'realisee' when 'litige' then 'litige' when 'annulee' then 'perdue' else 'conclue' end;
    if new.intermediation_id is null and new.statut <> 'annulee' then
      insert into public.be_intermediations (origine, module_id, org_id, partie_a, partie_b, date_mise_en_relation, etat, prestation, montant_genere, mode_remuneration, remuneration_due, justificatifs, notes)
      values ('business', new.module_id, new.org_id, left(coalesce(nullif(new.client_nom, ''), 'Client BE+') || ' (' || new.ref || ')', 200), left(coalesce(nom_presta, 'Prestataire'), 200),
        new.cree_le::date, etat_reg, new.titre, montant, case when coalesce(taux, 0) > 0 then 'commission' else 'aucune' end, round(montant * coalesce(taux, 0) / 100, 2),
        nullif(new.facture_ref, ''), 'Créé automatiquement depuis la réservation ' || new.ref || ' (source : ' || new.source || ').')
      returning id into iid;
      perform set_config('be.systeme', '1', true);
      update public.be_reservations set intermediation_id = iid where id = new.id;
      perform set_config('be.systeme', '0', true);
    elsif new.intermediation_id is not null then
      update public.be_intermediations set etat = etat_reg, montant_genere = montant, justificatifs = coalesce(nullif(new.facture_ref, ''), justificatifs),
        remuneration_due = case when etat_reg = 'perdue' then 0 else round(montant * coalesce(taux, 0) / 100, 2) end,
        mode_remuneration = case when coalesce(taux, 0) > 0 then 'commission' else mode_remuneration end
      where id = new.intermediation_id and etat <> 'archivee';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists be_reservations_apres on public.be_reservations;
create trigger be_reservations_apres after insert or update on public.be_reservations for each row execute function public.be_reservations_apres();

-- Journal des actions sensibles (référencements, publication au catalogue)
drop trigger if exists be_journal_prestataires on public.be_prestataires;
create trigger be_journal_prestataires after insert or update or delete on public.be_prestataires for each row execute function public.be_journaliser();
drop trigger if exists be_journal_prestations on public.be_prestations;
create trigger be_journal_prestations after insert or update or delete on public.be_prestations for each row execute function public.be_journaliser();

-- ========== 8. Chiffres pour l'admin ==========
create or replace function public.be_presta_chiffres() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return jsonb_build_object(
    'prestataires', (select count(*) from public.be_prestataires where statut = 'reference'),
    'demandes_referencement', (select count(*) from public.be_prestataires where statut = 'demande'),
    'catalogue_publie', (select count(*) from public.be_prestations where statut = 'publie'),
    'a_valider', (select count(*) from public.be_prestations where statut = 'a_valider'),
    'reservations', (select count(*) from public.be_reservations where statut not in ('annulee')),
    'en_cours', (select count(*) from public.be_reservations where statut in ('demande', 'devis', 'acceptee', 'planifiee', 'realisee', 'livree')),
    'litiges', (select count(*) from public.be_reservations where statut = 'litige'),
    'montant_realise', (select coalesce(sum(coalesce(facture_montant, devis_montant, 0)), 0) from public.be_reservations where statut in ('realisee', 'livree', 'validee')),
    'commission_due', (select coalesce(sum(i.remuneration_due), 0) from public.be_intermediations i join public.be_reservations r on r.intermediation_id = i.id where i.etat in ('conclue', 'realisee')),
    'par_categorie', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select coalesce(p.categorie, 'autre') categorie, count(*) n from public.be_reservations r
      left join public.be_prestations p on p.id = r.prestation_id where r.statut <> 'annulee' group by 1 order by 2 desc) x)
  );
end $$;

-- ========== 9. KINSEMY Agency : organisation pilote + catalogue en brouillon ==========
-- Organisation partenaire (créée une seule fois, à l'état « pilote »). Les collaborateurs de l'agence s'ajoutent dans l'admin.
insert into public.be_organisations (nom, type, modules, statut)
select 'KINSEMY Agency', 'agence', array['kinsemy'], 'pilote'
where not exists (select 1 from public.be_organisations where lower(nom) = 'kinsemy agency');
update public.be_organisations set modules = array_append(modules, 'kinsemy') where lower(nom) = 'kinsemy agency' and not ('kinsemy' = any (modules));

-- Catalogue de départ en BROUILLON : textes à relire avec KINSEMY Agency. Aucun prix réel : seul le Pack Image Athlète porte
-- la fourchette à tester du cahier des charges (149 à 990 €), affichée « tarif indicatif, à confirmer ».
insert into public.be_prestations (module_id, org_id, categorie, titre, accroche, description, livrables, publics, prix_mode, prix_min, prix_max, statut, ordre)
select 'kinsemy', g.id, x.categorie, x.titre, x.accroche, x.description, x.livrables, x.publics, x.prix_mode, x.prix_min, x.prix_max, 'brouillon', x.ordre
from public.be_organisations g
cross join (values
  ('pack_image', 'Pack Image Athlète', 'Votre image de sportif, prête à présenter aux clubs, médias et partenaires.', 'Shooting, portrait vidéo court, sélection de highlights et une page de présentation cohérente. Le contenu exact du pack est fixé dans le devis.', 'Photos retouchées, portrait vidéo, montage highlights, fiche de présentation PDF', array['sportif', 'jeune'], 'fourchette', 149::numeric, 990::numeric, 10),
  ('branding', 'Personal branding', 'Définir ce que vous voulez montrer, et comment.', 'Atelier pour clarifier votre positionnement, vos valeurs et votre ton, puis une charte simple pour vos réseaux.', 'Charte personnelle, biographie courte et longue, conseils de publication', array['sportif', 'entraineur', 'createur'], 'devis', null, null, 20),
  ('shooting', 'Shooting photographique', 'Des photos professionnelles en action et en portrait.', 'Séance en club, en extérieur ou en studio. Le lieu et la durée sont fixés dans le devis.', 'Galerie de photos retouchées en haute définition', array['sportif', 'jeune', 'club'], 'devis', null, null, 30),
  ('portrait_video', 'Portrait vidéo', 'Votre histoire racontée en une à deux minutes.', 'Interview filmée, images d''entraînement et montage court adapté aux réseaux et aux dossiers.', 'Vidéo montée (format paysage et vertical)', array['sportif', 'entraineur'], 'devis', null, null, 40),
  ('highlights', 'Vidéos highlights', 'Vos meilleures actions, montées pour les recruteurs.', 'Montage à partir de vos vidéos de match (ou filmées par l''agence), avec identification claire du joueur.', 'Vidéo highlights de 2 à 4 minutes, versions courtes pour les réseaux', array['sportif', 'jeune'], 'devis', null, null, 50),
  ('communication', 'Communication digitale', 'Des réseaux sociaux tenus avec régularité.', 'Calendrier éditorial, création de visuels et accompagnement à la publication.', 'Calendrier mensuel, modèles de visuels, bilan', array['sportif', 'createur', 'club'], 'devis', null, null, 60),
  ('image_publique', 'Gestion de l''image publique', 'Préparer vos prises de parole et vos interviews.', 'Préparation aux médias, relecture de vos publications sensibles, conseils de présentation.', 'Séance de préparation, fiche de messages clés', array['sportif', 'entraineur'], 'devis', null, null, 70),
  ('sponsoring', 'Dossier de sponsoring', 'Un dossier clair pour convaincre un partenaire.', 'Présentation de votre parcours, de votre audience et des contreparties proposées, mise en page professionnelle.', 'Dossier PDF, version courte pour e-mail', array['sportif', 'club'], 'devis', null, null, 80),
  ('partenaires', 'Recherche de partenaires', 'Identifier les entreprises qui vous correspondent.', 'Liste ciblée d''entreprises, préparation des prises de contact. Hors négociation de contrat sportif ou de transfert, réservée aux agents sportifs licenciés.', 'Liste de cibles, modèles de messages, suivi des contacts', array['sportif', 'club'], 'devis', null, null, 90),
  ('accompagnement', 'Accompagnement des sportifs', 'Un suivi régulier de votre image et de votre carrière.', 'Point mensuel sur votre image, vos objectifs et vos supports, en lien avec votre profil POTENTIEL et BE+ Carrière.', 'Rendez-vous mensuel, plan d''action', array['sportif', 'jeune'], 'devis', null, null, 100),
  ('debutants', 'Accompagnement des photographes, rédacteurs et créateurs débutants', 'Progresser et construire son portfolio.', 'Retours sur vos travaux, conseils techniques et éditoriaux, mise en situation sur des événements sportifs.', 'Séances de retour, plan de progression, portfolio structuré', array['photographe', 'videaste', 'redacteur', 'createur'], 'devis', null, null, 110)
) as x (categorie, titre, accroche, description, livrables, publics, prix_mode, prix_min, prix_max, ordre)
where lower(g.nom) = 'kinsemy agency'
  and not exists (select 1 from public.be_prestations p where p.org_id = g.id);

-- ========== 10. Droits d'exécution ==========
do $$ declare f text; begin
  foreach f in array array['be_prestataire_actif(uuid)', 'be_resa_cote_presta(uuid)', 'be_resa_participant(uuid)', 'be_presta_chiffres()'] loop
    execute 'revoke all on function public.' || f || ' from public';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
revoke all on function public.be_prestataires_publics() from public;
grant execute on function public.be_prestataires_publics() to anon, authenticated;
