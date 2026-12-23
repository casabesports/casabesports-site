-- ================================================================
-- BE+ INTERNATIONAL · TRANSFER DESK (décembre 2026)
--   Espace strictement réservé aux affaires avec les partenaires internationaux dans le cadre des transferts
--   de joueurs et de dirigeants (clubs, agents licenciés, fédérations, académies, conseils).
--   1. Accès sur autorisation : demande d'accès → validation par l'administrateur (licence d'agent vérifiée à part)
--   2. Dossiers de transfert : suivi de l'athlète ou du dirigeant, de la mise en contact jusqu'à la signature
--   3. Participants d'un dossier : seuls les partenaires invités voient le dossier (lecture ou écriture)
--   4. Échéancier : indemnités, primes, commissions, indemnité de formation, contribution de solidarité…
--      jusqu'à l'encaissement (prévu, exigible, facturé, payé, en retard, litige)
--   5. Fil d'activité : chaque étape, note, document ou paiement est daté et signé
--
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller tout ce fichier › Run.
-- À lancer APRÈS supabase/administration.sql et supabase/ecosysteme.sql. Le script peut être relancé sans risque.
--
-- Règles tenues par la base (pas seulement par le site) :
--   • module « international » en état Projet → administrateur seul ; en Expérimentation ou Disponible → seulement
--     les partenaires dont l'accès est ACTIF (validé par l'admin). Personne d'autre, même connecté, ne lit rien ;
--   • un dossier n'est visible que de ses participants (et de l'admin) ; un partenaire n'en ajoute un autre
--     que s'il en est le propriétaire, et seulement un partenaire actif ;
--   • athlète mineur : pas d'étape au-delà de « Intérêt » sans accord parental coché ; pas de signature d'un
--     transfert international sans exception FIFA (art. 19 RSTP) cochée ; aucune commission d'agent sur le contrat
--     d'un mineur (Code du sport) ;
--   • une ligne « commission d'agent » exige un agent renseigné avec un numéro de licence ;
--   • une ligne « frais BE+ » (rémunération de Casa Besports) est refusée tant que l'admin n'a pas coché la
--     validation juridique du dossier : un transfert est une opération réglementée (carte d'agent sportif).
-- ================================================================

do $$ begin
  if not exists (select 1 from pg_proc where proname = 'est_admin' and pronamespace = 'public'::regnamespace) then
    raise exception 'Lancez d''abord supabase/administration.sql (fonction est_admin absente).';
  end if;
  if to_regclass('public.be_modules') is null then
    raise exception 'Lancez d''abord supabase/ecosysteme.sql (table be_modules absente).';
  end if;
end $$;

-- ========== 1. Module (démarre en « Projet » : administrateur seul) ==========
insert into public.be_modules (id, nom, famille, description, partenaire, ordre) values
  ('international', 'BE+ International · Transfer Desk', 'coeur',
   'Espace réservé aux partenaires internationaux validés : dossiers de transfert de joueurs et de dirigeants, suivi de la mise en contact à la signature, échéancier des primes, indemnités et commissions jusqu''à l''encaissement. En anglais par défaut, français au choix.',
   null, 45)
on conflict (id) do nothing;

-- ========== 2. Partenaires internationaux (accès sur autorisation) ==========
create table if not exists public.be_intl_membres (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nom text not null check (length(nom) between 2 and 120),                       -- personne à contacter
  organisation text not null check (length(organisation) between 2 and 160),
  type text not null default 'club' check (type in ('club', 'agent', 'federation', 'academie', 'avocat', 'investisseur', 'autre')),
  fonction text check (length(coalesce(fonction, '')) <= 120),
  pays text not null check (length(pays) between 2 and 80),
  ville text check (length(coalesce(ville, '')) <= 80),
  site_web text check (site_web is null or site_web ~* '^https://[^\s<>"'']+$'),
  langue text not null default 'en' check (langue in ('en', 'fr')),
  licence_type text not null default 'aucune' check (licence_type in ('aucune', 'fifa', 'federation', 'autre')),
  licence_numero text check (length(coalesce(licence_numero, '')) <= 80),
  licence_autorite text check (length(coalesce(licence_autorite, '')) <= 120),    -- FIFA, FFF, FFHB, autre fédération…
  licence_expire date,
  presentation text check (length(coalesce(presentation, '')) <= 2000),
  disciplines text[] not null default '{football}' check (cardinality(disciplines) <= 12),
  statut text not null default 'demande' check (statut in ('demande', 'actif', 'suspendu', 'refuse')),
  licence_verifiee boolean not null default false,
  note_admin text check (length(coalesce(note_admin, '')) <= 2000),
  verifie_le timestamptz,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
alter table public.be_intl_membres enable row level security;

-- Accès actif d'un compte (licence expirée : l'accès reste, la mention « licence vérifiée » tombe côté annuaire)
create or replace function public.be_intl_membre_actif(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.be_intl_membres m where m.user_id = u and m.statut = 'actif');
$$;
-- La personne connectée peut-elle entrer dans le Transfer Desk ?
create or replace function public.be_intl_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (public.est_admin() or (
    coalesce((select b.etat in ('experimentation', 'disponible') from public.be_modules b where b.id = 'international'), false)
    and public.be_intl_membre_actif(auth.uid())));
$$;

create or replace function public.be_intl_membres_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.maj_le := now();
  if public.est_admin() then
    if new.statut = 'actif' and (tg_op = 'INSERT' or old.statut is distinct from 'actif') then new.verifie_le := now(); end if;
    return new;
  end if;
  if new.user_id is distinct from auth.uid() then raise exception 'Fiche d''un autre compte'; end if;
  if tg_op = 'INSERT' then
    new.statut := 'demande'; new.licence_verifiee := false; new.note_admin := null; new.verifie_le := null;
  else
    new.statut := old.statut; new.note_admin := old.note_admin; new.verifie_le := old.verifie_le; new.cree_le := old.cree_le;
    -- toute modification de la licence efface la vérification
    if (new.licence_numero, new.licence_autorite, new.licence_type, new.licence_expire) is distinct from (old.licence_numero, old.licence_autorite, old.licence_type, old.licence_expire)
      then new.licence_verifiee := false; else new.licence_verifiee := old.licence_verifiee; end if;
    if old.statut = 'refuse' and (new.organisation, new.pays, new.type) is distinct from (old.organisation, old.pays, old.type) then new.statut := 'demande'; end if;   -- nouvelle demande après refus
  end if;
  return new;
end $$;
drop trigger if exists be_intl_membres_garde on public.be_intl_membres;
create trigger be_intl_membres_garde before insert or update on public.be_intl_membres for each row execute function public.be_intl_membres_garde();

drop policy if exists "intl membres lecture" on public.be_intl_membres;
create policy "intl membres lecture" on public.be_intl_membres for select to authenticated using (user_id = auth.uid() or public.est_admin());
drop policy if exists "intl membres ajout" on public.be_intl_membres;
create policy "intl membres ajout" on public.be_intl_membres for insert to authenticated with check (user_id = auth.uid() or public.est_admin());
drop policy if exists "intl membres modif" on public.be_intl_membres;
create policy "intl membres modif" on public.be_intl_membres for update to authenticated using (user_id = auth.uid() or public.est_admin()) with check (user_id = auth.uid() or public.est_admin());
drop policy if exists "intl membres suppression" on public.be_intl_membres;
create policy "intl membres suppression" on public.be_intl_membres for delete to authenticated using (user_id = auth.uid() or public.est_admin());
grant select, insert, update, delete on public.be_intl_membres to authenticated;
revoke all on public.be_intl_membres from anon;

-- Annuaire des partenaires actifs (jamais d'e-mail, de téléphone ni de note de l'admin)
create or replace function public.be_intl_annuaire()
returns table (user_id uuid, nom text, organisation text, type text, fonction text, pays text, ville text, site_web text, langue text,
  licence_type text, licence_verifiee boolean, disciplines text[], presentation text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.be_intl_ok() then raise exception 'Access reserved to approved international partners'; end if;
  return query select m.user_id, m.nom, m.organisation, m.type, m.fonction, m.pays, m.ville, m.site_web, m.langue, m.licence_type,
      m.licence_verifiee and (m.licence_expire is null or m.licence_expire >= current_date), m.disciplines, m.presentation
    from public.be_intl_membres m where m.statut = 'actif' order by m.pays, m.organisation limit 2000;
end $$;

-- ========== 3. Dossiers de transfert ==========
-- Étapes : contact → interet → mandat → negociation → offre → accord → medicale → signature → enregistrement → paiements → clos
--          (abandonne à tout moment)
create table if not exists public.be_intl_dossiers (
  id uuid primary key default gen_random_uuid(),
  ref text unique,
  sujet_type text not null default 'athlete' check (sujet_type in ('athlete', 'dirigeant', 'entraineur', 'staff')),
  sujet_nom text not null check (length(sujet_nom) between 2 and 120),
  sujet_nationalite text check (length(coalesce(sujet_nationalite, '')) <= 80),
  sujet_naissance date check (sujet_naissance is null or sujet_naissance between date '1930-01-01' and current_date),
  sujet_poste text check (length(coalesce(sujet_poste, '')) <= 80),
  discipline text not null default 'football' check (length(discipline) between 2 and 40),
  club_origine text check (length(coalesce(club_origine, '')) <= 120),
  pays_origine text check (length(coalesce(pays_origine, '')) <= 80),
  club_cible text check (length(coalesce(club_cible, '')) <= 120),
  pays_cible text check (length(coalesce(pays_cible, '')) <= 80),
  operation text not null default 'transfert' check (operation in ('transfert', 'pret', 'libre', 'prolongation', 'nomination', 'autre')),
  etape text not null default 'contact' check (etape in ('contact', 'interet', 'mandat', 'negociation', 'offre', 'accord', 'medicale', 'signature', 'enregistrement', 'paiements', 'clos', 'abandonne')),
  jalons jsonb not null default '{}'::jsonb check (octet_length(jalons::text) <= 4000),           -- { "contact": "2026-12-23", … }
  devise text not null default 'EUR' check (devise ~ '^[A-Z]{3}$'),
  montant_transfert numeric(14, 2) check (montant_transfert is null or montant_transfert >= 0),
  duree_contrat text check (length(coalesce(duree_contrat, '')) <= 80),
  agent_nom text check (length(coalesce(agent_nom, '')) <= 120),
  agent_licence text check (length(coalesce(agent_licence, '')) <= 80),
  agent_autorite text check (length(coalesce(agent_autorite, '')) <= 120),
  agent_partie text check (agent_partie is null or agent_partie in ('athlete', 'club_vendeur', 'club_acheteur', 'dirigeant')),
  conformite jsonb not null default '{}'::jsonb check (octet_length(conformite::text) <= 4000),   -- cases de la liste de conformité
  mineur boolean not null default false,
  confidentiel boolean not null default true,
  validation_juridique boolean not null default false,       -- admin seul : autorise une rémunération de BE+ sur ce dossier
  intermediation_id uuid,                                    -- ligne du registre des intermédiations (admin)
  notes text check (length(coalesce(notes, '')) <= 4000),
  proprietaire_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
alter table public.be_intl_dossiers enable row level security;
create sequence if not exists public.be_intl_dossiers_seq;

create table if not exists public.be_intl_participants (
  dossier_id uuid not null references public.be_intl_dossiers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'observateur' check (role in ('proprietaire', 'agent', 'club_vendeur', 'club_acheteur', 'conseil', 'observateur')),
  ecriture boolean not null default false,
  ajoute_par uuid default auth.uid(),
  ajoute_le timestamptz not null default now(),
  primary key (dossier_id, user_id)
);
alter table public.be_intl_participants enable row level security;

create or replace function public.be_intl_lit(d uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or (public.be_intl_ok() and exists (select 1 from public.be_intl_participants p where p.dossier_id = d and p.user_id = auth.uid()));
$$;
create or replace function public.be_intl_ecrit(d uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or (public.be_intl_ok() and exists (select 1 from public.be_intl_participants p where p.dossier_id = d and p.user_id = auth.uid() and (p.ecriture or p.role = 'proprietaire')));
$$;
create or replace function public.be_intl_proprio(d uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or (public.be_intl_ok() and exists (select 1 from public.be_intl_dossiers x where x.id = d and x.proprietaire_id = auth.uid()));
$$;

create or replace function public.be_intl_rang(e text) returns int language sql immutable as $$
  select array_position(array['contact', 'interet', 'mandat', 'negociation', 'offre', 'accord', 'medicale', 'signature', 'enregistrement', 'paiements', 'clos'], e);
$$;

create table if not exists public.be_intl_evenements (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references public.be_intl_dossiers (id) on delete cascade,
  auteur_id uuid default auth.uid() references auth.users (id) on delete set null,
  type text not null default 'note' check (type in ('note', 'etape', 'document', 'paiement', 'participant', 'creation')),
  texte text not null check (length(texte) between 1 and 4000),
  lien text check (lien is null or lien ~* '^https://[^\s<>"'']+$'),     -- document (BE+ Cloud, data room, contrat signé…)
  cree_le timestamptz not null default now()
);
alter table public.be_intl_evenements enable row level security;

create or replace function public.be_intl_dossiers_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare c jsonb := coalesce(new.conformite, '{}'::jsonb);
begin
  if not public.be_intl_ok() then raise exception 'Access reserved to approved international partners'; end if;
  if tg_op = 'INSERT' then
    if new.ref is null then new.ref := 'BE-T-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.be_intl_dossiers_seq')::text, 4, '0'); end if;
    if not public.est_admin() then new.proprietaire_id := auth.uid(); new.validation_juridique := false; new.intermediation_id := null; end if;
  else
    if not public.est_admin() then
      new.ref := old.ref; new.proprietaire_id := old.proprietaire_id; new.validation_juridique := old.validation_juridique;
      new.intermediation_id := old.intermediation_id; new.cree_le := old.cree_le;
    end if;
  end if;
  new.mineur := new.sujet_type = 'athlete' and new.sujet_naissance is not null and new.sujet_naissance > (current_date - interval '18 years')::date;
  if new.mineur and coalesce(public.be_intl_rang(new.etape), 0) > public.be_intl_rang('interet') and coalesce((c ->> 'accord_parental')::boolean, false) is not true then
    raise exception 'Minor athlete: tick "Parental consent" in the compliance checklist before going further (mineur : accord parental obligatoire).';
  end if;
  if new.mineur and coalesce(public.be_intl_rang(new.etape), 0) >= public.be_intl_rang('signature') and new.operation <> 'nomination'
     and lower(trim(coalesce(new.pays_origine, ''))) <> lower(trim(coalesce(new.pays_cible, ''))) and coalesce((c ->> 'exception_art19')::boolean, false) is not true then
    raise exception 'International transfer of a minor: forbidden unless a FIFA exception applies (RSTP art. 19). Tick it only after checking with the federation.';
  end if;
  if tg_op = 'INSERT' or new.etape is distinct from old.etape then
    new.jalons := coalesce(new.jalons, '{}'::jsonb) || jsonb_build_object(new.etape, to_char(current_date, 'YYYY-MM-DD'));
  end if;
  new.maj_le := now();
  return new;
end $$;
drop trigger if exists be_intl_dossiers_garde on public.be_intl_dossiers;
create trigger be_intl_dossiers_garde before insert or update on public.be_intl_dossiers for each row execute function public.be_intl_dossiers_garde();

-- Le créateur devient participant « propriétaire » ; chaque changement d'étape s'inscrit au fil d'activité
create or replace function public.be_intl_dossiers_apres() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.be_intl_participants (dossier_id, user_id, role, ecriture) values (new.id, new.proprietaire_id, 'proprietaire', true) on conflict do nothing;
    insert into public.be_intl_evenements (dossier_id, type, texte) values (new.id, 'creation', 'Deal opened · stage: ' || new.etape);
  elsif new.etape is distinct from old.etape then
    insert into public.be_intl_evenements (dossier_id, type, texte) values (new.id, 'etape', old.etape || ' → ' || new.etape);
  end if;
  return new;
end $$;
drop trigger if exists be_intl_dossiers_apres on public.be_intl_dossiers;
create trigger be_intl_dossiers_apres after insert or update on public.be_intl_dossiers for each row execute function public.be_intl_dossiers_apres();

drop policy if exists "intl dossiers lecture" on public.be_intl_dossiers;
create policy "intl dossiers lecture" on public.be_intl_dossiers for select to authenticated using (public.be_intl_lit(id) or (proprietaire_id = auth.uid() and public.be_intl_ok()));
drop policy if exists "intl dossiers ajout" on public.be_intl_dossiers;
create policy "intl dossiers ajout" on public.be_intl_dossiers for insert to authenticated with check (public.be_intl_ok());
drop policy if exists "intl dossiers modif" on public.be_intl_dossiers;
create policy "intl dossiers modif" on public.be_intl_dossiers for update to authenticated using (public.be_intl_ecrit(id)) with check (public.be_intl_ecrit(id));
drop policy if exists "intl dossiers suppression" on public.be_intl_dossiers;
create policy "intl dossiers suppression" on public.be_intl_dossiers for delete to authenticated using (public.be_intl_proprio(id));
grant select, insert, update, delete on public.be_intl_dossiers to authenticated;
revoke all on public.be_intl_dossiers from anon;

-- Participants : ajoutés par le propriétaire (ou l'admin), uniquement des partenaires actifs
create or replace function public.be_intl_participants_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if old.role = 'proprietaire' and not public.est_admin() then raise exception 'The owner cannot be removed'; end if;
    return old;
  end if;
  if not public.be_intl_membre_actif(new.user_id) and not exists (select 1 from public.be_intl_dossiers x where x.id = new.dossier_id and x.proprietaire_id = new.user_id) then
    raise exception 'Only approved international partners can join a deal';
  end if;
  if new.role = 'proprietaire' and not exists (select 1 from public.be_intl_dossiers x where x.id = new.dossier_id and x.proprietaire_id = new.user_id) then new.role := 'observateur'; end if;
  return new;
end $$;
drop trigger if exists be_intl_participants_garde on public.be_intl_participants;
create trigger be_intl_participants_garde before insert or update or delete on public.be_intl_participants for each row execute function public.be_intl_participants_garde();

drop policy if exists "intl part lecture" on public.be_intl_participants;
create policy "intl part lecture" on public.be_intl_participants for select to authenticated using (public.be_intl_lit(dossier_id));
drop policy if exists "intl part ajout" on public.be_intl_participants;
create policy "intl part ajout" on public.be_intl_participants for insert to authenticated
  with check (public.be_intl_proprio(dossier_id) or (user_id = auth.uid() and role = 'proprietaire' and exists (select 1 from public.be_intl_dossiers x where x.id = dossier_id and x.proprietaire_id = auth.uid())));
drop policy if exists "intl part modif" on public.be_intl_participants;
create policy "intl part modif" on public.be_intl_participants for update to authenticated using (public.be_intl_proprio(dossier_id)) with check (public.be_intl_proprio(dossier_id));
drop policy if exists "intl part retrait" on public.be_intl_participants;
create policy "intl part retrait" on public.be_intl_participants for delete to authenticated using (public.be_intl_proprio(dossier_id) or user_id = auth.uid());
grant select, insert, update, delete on public.be_intl_participants to authenticated;
revoke all on public.be_intl_participants from anon;

-- Participants d'un dossier avec leur organisation (pour l'affichage)
create or replace function public.be_intl_participants_de(p_dossier uuid)
returns table (user_id uuid, role text, ecriture boolean, nom text, organisation text, pays text, type text, licence_verifiee boolean, moi boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.be_intl_lit(p_dossier) then raise exception 'Access denied'; end if;
  return query select p.user_id, p.role, p.ecriture, coalesce(m.nom, 'BE+'), coalesce(m.organisation, 'Casa Besports'), m.pays, m.type,
      coalesce(m.licence_verifiee and (m.licence_expire is null or m.licence_expire >= current_date), false), p.user_id = auth.uid()
    from public.be_intl_participants p left join public.be_intl_membres m on m.user_id = p.user_id
    where p.dossier_id = p_dossier order by (p.role = 'proprietaire') desc, p.ajoute_le;
end $$;

-- ========== 4. Fil d'activité ==========
drop policy if exists "intl ev lecture" on public.be_intl_evenements;
create policy "intl ev lecture" on public.be_intl_evenements for select to authenticated using (public.be_intl_lit(dossier_id));
drop policy if exists "intl ev ajout" on public.be_intl_evenements;
create policy "intl ev ajout" on public.be_intl_evenements for insert to authenticated
  with check (public.be_intl_lit(dossier_id) and auteur_id = auth.uid() and type in ('note', 'document'));
drop policy if exists "intl ev suppression" on public.be_intl_evenements;
create policy "intl ev suppression" on public.be_intl_evenements for delete to authenticated using (public.est_admin() or (auteur_id = auth.uid() and type in ('note', 'document')));
grant select, insert, delete on public.be_intl_evenements to authenticated;
revoke all on public.be_intl_evenements from anon;

-- ========== 5. Échéancier : primes, indemnités et commissions jusqu'à l'encaissement ==========
create table if not exists public.be_intl_paiements (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references public.be_intl_dossiers (id) on delete cascade,
  nature text not null check (nature in ('indemnite_transfert', 'prime_signature', 'prime_performance', 'commission_agent', 'indemnite_formation',
    'contribution_solidarite', 'pourcentage_revente', 'frais_be', 'autre')),
  libelle text check (length(coalesce(libelle, '')) <= 200),
  debiteur text not null check (length(debiteur) between 1 and 160),       -- qui paie
  creancier text not null check (length(creancier) between 1 and 160),     -- qui encaisse
  montant numeric(14, 2) not null check (montant >= 0),
  devise text not null default 'EUR' check (devise ~ '^[A-Z]{3}$'),
  echeance date,
  condition text check (length(coalesce(condition, '')) <= 300),           -- « après 20 matchs », « si montée »…
  statut text not null default 'prevu' check (statut in ('prevu', 'exigible', 'facture', 'paye', 'en_retard', 'litige', 'annule')),
  montant_paye numeric(14, 2) not null default 0 check (montant_paye >= 0),
  paye_le date,
  justificatif text check (length(coalesce(justificatif, '')) <= 500),     -- n° de facture, référence de virement, lien
  cree_par uuid default auth.uid() references auth.users (id) on delete set null,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
alter table public.be_intl_paiements enable row level security;

create or replace function public.be_intl_paiements_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare d public.be_intl_dossiers;
begin
  select * into d from public.be_intl_dossiers where id = new.dossier_id;
  if not found then raise exception 'Unknown deal'; end if;
  if new.nature = 'commission_agent' then
    if d.mineur then raise exception 'Minor athlete: no agent commission on the contract of a minor (French Sports Code).'; end if;
    if coalesce(trim(d.agent_nom), '') = '' or coalesce(trim(d.agent_licence), '') = '' then
      raise exception 'Agent commission: fill in the agent''s name and licence number in the deal first.';
    end if;
  end if;
  if new.nature = 'frais_be' and not d.validation_juridique then
    raise exception 'BE+ fee refused: a transfer is a regulated operation. Casa Besports cannot be paid on this deal until the legal validation is ticked by the administrator.';
  end if;
  if new.statut = 'paye' then
    if new.montant_paye = 0 then new.montant_paye := new.montant; end if;
    if new.paye_le is null then new.paye_le := current_date; end if;
  end if;
  if tg_op = 'UPDATE' then new.cree_par := old.cree_par; new.cree_le := old.cree_le; end if;
  new.maj_le := now();
  return new;
end $$;
drop trigger if exists be_intl_paiements_garde on public.be_intl_paiements;
create trigger be_intl_paiements_garde before insert or update on public.be_intl_paiements for each row execute function public.be_intl_paiements_garde();

create or replace function public.be_intl_paiements_apres() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.be_intl_evenements (dossier_id, type, texte) values (new.dossier_id, 'paiement', 'Payment line added · ' || new.nature || ' · ' || new.montant || ' ' || new.devise);
  elsif new.statut is distinct from old.statut then
    insert into public.be_intl_evenements (dossier_id, type, texte) values (new.dossier_id, 'paiement', new.nature || ' · ' || new.montant || ' ' || new.devise || ' · ' || old.statut || ' → ' || new.statut);
  end if;
  return new;
end $$;
drop trigger if exists be_intl_paiements_apres on public.be_intl_paiements;
create trigger be_intl_paiements_apres after insert or update on public.be_intl_paiements for each row execute function public.be_intl_paiements_apres();

drop policy if exists "intl pay lecture" on public.be_intl_paiements;
create policy "intl pay lecture" on public.be_intl_paiements for select to authenticated using (public.be_intl_lit(dossier_id));
drop policy if exists "intl pay ajout" on public.be_intl_paiements;
create policy "intl pay ajout" on public.be_intl_paiements for insert to authenticated with check (public.be_intl_ecrit(dossier_id));
drop policy if exists "intl pay modif" on public.be_intl_paiements;
create policy "intl pay modif" on public.be_intl_paiements for update to authenticated using (public.be_intl_ecrit(dossier_id)) with check (public.be_intl_ecrit(dossier_id));
drop policy if exists "intl pay suppression" on public.be_intl_paiements;
create policy "intl pay suppression" on public.be_intl_paiements for delete to authenticated using (public.be_intl_ecrit(dossier_id));
grant select, insert, update, delete on public.be_intl_paiements to authenticated;
revoke all on public.be_intl_paiements from anon;

-- Échéances dépassées : passées « en retard » à chaque lecture du tableau de bord (pas de tâche planifiée nécessaire)
create or replace function public.be_intl_retards() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.be_intl_ok() then return 0; end if;
  update public.be_intl_paiements p set statut = 'en_retard'
    where p.statut in ('prevu', 'exigible', 'facture') and p.echeance < current_date and public.be_intl_lit(p.dossier_id);
  get diagnostics n = row_count; return n;
end $$;

-- ========== 6. Administration ==========
drop function if exists public.be_intl_admin_membres();   -- redéfinie plus bas avec les habilitations
create or replace function public.be_intl_admin_membres()
returns table (user_id uuid, email text, nom text, organisation text, type text, fonction text, pays text, ville text, site_web text, langue text,
  licence_type text, licence_numero text, licence_autorite text, licence_expire date, licence_verifiee boolean, presentation text, disciplines text[],
  statut text, note_admin text, verifie_le timestamptz, cree_le timestamptz, dossiers bigint)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return query select m.user_id, u.email::text, m.nom, m.organisation, m.type, m.fonction, m.pays, m.ville, m.site_web, m.langue,
      m.licence_type, m.licence_numero, m.licence_autorite, m.licence_expire, m.licence_verifiee, m.presentation, m.disciplines,
      m.statut, m.note_admin, m.verifie_le, m.cree_le, (select count(*) from public.be_intl_participants p where p.user_id = m.user_id)
    from public.be_intl_membres m join auth.users u on u.id = m.user_id order by (m.statut = 'demande') desc, m.cree_le desc limit 5000;
end $$;

create or replace function public.be_intl_chiffres() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return jsonb_build_object(
    'demandes', (select count(*) from public.be_intl_membres where statut = 'demande'),
    'partenaires', (select count(*) from public.be_intl_membres where statut = 'actif'),
    'pays', (select count(distinct lower(pays)) from public.be_intl_membres where statut = 'actif'),
    'dossiers_ouverts', (select count(*) from public.be_intl_dossiers where etape not in ('clos', 'abandonne')),
    'signatures', (select count(*) from public.be_intl_dossiers where public.be_intl_rang(etape) >= public.be_intl_rang('signature')),
    'mineurs', (select count(*) from public.be_intl_dossiers where mineur and etape not in ('clos', 'abandonne')),
    'en_retard', (select count(*) from public.be_intl_paiements where statut = 'en_retard' or (statut in ('prevu', 'exigible', 'facture') and echeance < current_date)),
    'litiges', (select count(*) from public.be_intl_paiements where statut = 'litige')
  );
end $$;

-- Inscrire un dossier au registre des intermédiations (opération réglementée, sans rémunération tant que pas validée)
create or replace function public.be_intl_vers_registre(p_dossier uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare d public.be_intl_dossiers; i uuid;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  select * into d from public.be_intl_dossiers where id = p_dossier;
  if not found then raise exception 'Dossier introuvable'; end if;
  if d.intermediation_id is not null and exists (select 1 from public.be_intermediations where id = d.intermediation_id) then return d.intermediation_id; end if;
  insert into public.be_intermediations (origine, module_id, partie_a, partie_b, etat, prestation, montant_genere, reglementee, validation_juridique, territoire, notes)
    values ('partenaire', 'international', left(coalesce(nullif(d.club_origine, ''), d.sujet_nom), 200), left(coalesce(nullif(d.club_cible, ''), 'À définir'), 200),
      case when public.be_intl_rang(d.etape) >= public.be_intl_rang('signature') then 'conclue' when d.etape = 'abandonne' then 'perdue' else 'negociation' end,
      left(d.ref || ' · ' || d.operation || ' · ' || d.sujet_nom, 1000), case when d.devise = 'EUR' then coalesce(d.montant_transfert, 0) else 0 end,
      true, d.validation_juridique, left(coalesce(d.pays_origine, '') || ' → ' || coalesce(d.pays_cible, ''), 120), 'Dossier BE+ International ' || d.ref)
    returning id into i;
  update public.be_intl_dossiers set intermediation_id = i where id = p_dossier;
  return i;
end $$;

-- Journal des actions sensibles (si be_journaliser existe : fourni par ecosysteme.sql)
do $$ begin
  if exists (select 1 from pg_proc where proname = 'be_journaliser' and pronamespace = 'public'::regnamespace) then
    execute 'drop trigger if exists be_journal_intl_membres on public.be_intl_membres';
    execute 'create trigger be_journal_intl_membres after update of statut, licence_verifiee or delete on public.be_intl_membres for each row execute function public.be_journaliser()';
  end if;
end $$;

-- ========== 7. Droits d'exécution ==========
do $$ declare f text; begin
  foreach f in array array['be_intl_membre_actif(uuid)', 'be_intl_ok()', 'be_intl_annuaire()', 'be_intl_lit(uuid)', 'be_intl_ecrit(uuid)', 'be_intl_proprio(uuid)',
    'be_intl_participants_de(uuid)', 'be_intl_retards()', 'be_intl_admin_membres()', 'be_intl_chiffres()', 'be_intl_vers_registre(uuid)'] loop
    execute 'revoke all on function public.' || f || ' from public';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;

-- ================================================================
-- 8. HABILITATIONS (ajout du 23 décembre 2026 — le script entier peut être relancé)
--   L'admin valide chaque demande depuis casabesports.fr (Espace admin › BE+ International) et règle, par partenaire :
--   compte pro ou perso, habilitations (ouvrir des dossiers, voir l'annuaire, gérer les paiements, inviter des partenaires),
--   date de fin d'accès. Il peut aussi donner un accès directement à un compte existant, par son adresse e-mail.
-- ================================================================
alter table public.be_intl_membres add column if not exists compte text not null default 'pro';
alter table public.be_intl_membres add column if not exists habilitations text[] not null default '{dossiers,annuaire,paiements,inviter}';
alter table public.be_intl_membres add column if not exists acces_expire date;
do $$ begin
  alter table public.be_intl_membres add constraint be_intl_membres_compte check (compte in ('pro', 'perso'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.be_intl_membres add constraint be_intl_membres_habil check (habilitations <@ array['dossiers', 'annuaire', 'paiements', 'inviter']::text[]);
exception when duplicate_object then null; end $$;

create or replace function public.be_intl_membre_actif(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.be_intl_membres m where m.user_id = u and m.statut = 'actif' and (m.acces_expire is null or m.acces_expire >= current_date));
$$;
-- Habilitation de la personne connectée (l'admin les a toutes)
create or replace function public.be_intl_peut(h text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or (public.be_intl_ok() and exists (select 1 from public.be_intl_membres m where m.user_id = auth.uid() and h = any (m.habilitations)));
$$;

create or replace function public.be_intl_membres_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.maj_le := now();
  if public.est_admin() then
    if new.statut = 'actif' and (tg_op = 'INSERT' or old.statut is distinct from 'actif') then new.verifie_le := now(); end if;
    return new;
  end if;
  if new.user_id is distinct from auth.uid() then raise exception 'Fiche d''un autre compte'; end if;
  if tg_op = 'INSERT' then
    new.statut := 'demande'; new.licence_verifiee := false; new.note_admin := null; new.verifie_le := null;
    new.habilitations := '{dossiers,annuaire,paiements,inviter}'; new.acces_expire := null;
  else
    new.statut := old.statut; new.note_admin := old.note_admin; new.verifie_le := old.verifie_le; new.cree_le := old.cree_le;
    new.habilitations := old.habilitations; new.acces_expire := old.acces_expire;
    if (new.licence_numero, new.licence_autorite, new.licence_type, new.licence_expire) is distinct from (old.licence_numero, old.licence_autorite, old.licence_type, old.licence_expire)
      then new.licence_verifiee := false; else new.licence_verifiee := old.licence_verifiee; end if;
    if old.statut = 'refuse' and (new.organisation, new.pays, new.type) is distinct from (old.organisation, old.pays, old.type) then new.statut := 'demande'; end if;
  end if;
  return new;
end $$;

create or replace function public.be_intl_annuaire()
returns table (user_id uuid, nom text, organisation text, type text, fonction text, pays text, ville text, site_web text, langue text,
  licence_type text, licence_verifiee boolean, disciplines text[], presentation text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.be_intl_peut('annuaire') and not public.be_intl_peut('inviter') then raise exception 'Access reserved to approved international partners'; end if;
  return query select m.user_id, m.nom, m.organisation, m.type, m.fonction, m.pays, m.ville, m.site_web, m.langue, m.licence_type,
      m.licence_verifiee and (m.licence_expire is null or m.licence_expire >= current_date), m.disciplines, m.presentation
    from public.be_intl_membres m where m.statut = 'actif' and (m.acces_expire is null or m.acces_expire >= current_date) order by m.pays, m.organisation limit 2000;
end $$;

drop policy if exists "intl dossiers ajout" on public.be_intl_dossiers;
create policy "intl dossiers ajout" on public.be_intl_dossiers for insert to authenticated with check (public.be_intl_peut('dossiers'));
drop policy if exists "intl part ajout" on public.be_intl_participants;
create policy "intl part ajout" on public.be_intl_participants for insert to authenticated
  with check ((public.be_intl_proprio(dossier_id) and public.be_intl_peut('inviter')) or (user_id = auth.uid() and role = 'proprietaire' and exists (select 1 from public.be_intl_dossiers x where x.id = dossier_id and x.proprietaire_id = auth.uid())));
drop policy if exists "intl pay ajout" on public.be_intl_paiements;
create policy "intl pay ajout" on public.be_intl_paiements for insert to authenticated with check (public.be_intl_ecrit(dossier_id) and public.be_intl_peut('paiements'));
drop policy if exists "intl pay modif" on public.be_intl_paiements;
create policy "intl pay modif" on public.be_intl_paiements for update to authenticated using (public.be_intl_ecrit(dossier_id) and public.be_intl_peut('paiements')) with check (public.be_intl_ecrit(dossier_id) and public.be_intl_peut('paiements'));
drop policy if exists "intl pay suppression" on public.be_intl_paiements;
create policy "intl pay suppression" on public.be_intl_paiements for delete to authenticated using (public.be_intl_ecrit(dossier_id) and public.be_intl_peut('paiements'));

drop function if exists public.be_intl_admin_membres();
create or replace function public.be_intl_admin_membres()
returns table (user_id uuid, email text, nom text, organisation text, type text, fonction text, pays text, ville text, site_web text, langue text,
  licence_type text, licence_numero text, licence_autorite text, licence_expire date, licence_verifiee boolean, presentation text, disciplines text[],
  statut text, note_admin text, verifie_le timestamptz, cree_le timestamptz, dossiers bigint, compte text, habilitations text[], acces_expire date)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return query select m.user_id, u.email::text, m.nom, m.organisation, m.type, m.fonction, m.pays, m.ville, m.site_web, m.langue,
      m.licence_type, m.licence_numero, m.licence_autorite, m.licence_expire, m.licence_verifiee, m.presentation, m.disciplines,
      m.statut, m.note_admin, m.verifie_le, m.cree_le, (select count(*) from public.be_intl_participants p where p.user_id = m.user_id),
      m.compte, m.habilitations, m.acces_expire
    from public.be_intl_membres m join auth.users u on u.id = m.user_id order by (m.statut = 'demande') desc, m.cree_le desc limit 5000;
end $$;

-- Donner un accès directement à un compte BE+ existant (pro ou perso), sans attendre sa demande
create or replace function public.be_intl_admin_donner(p_email text, p_organisation text, p_pays text, p_type text default 'club', p_compte text default 'pro',
  p_habilitations text[] default '{dossiers,annuaire,paiements,inviter}', p_expire date default null) returns uuid
language plpgsql security definer set search_path = public, auth as $$
declare u uuid; n text;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  select id, coalesce(nullif(raw_user_meta_data ->> 'name', ''), split_part(email, '@', 1)) into u, n from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if u is null then raise exception 'Aucun compte BE+ avec cette adresse : la personne doit d''abord créer son compte sur casabesports.fr.'; end if;
  insert into public.be_intl_membres (user_id, nom, organisation, pays, type, compte, habilitations, acces_expire, statut)
    values (u, left(n, 120), trim(p_organisation), trim(p_pays), p_type, p_compte, p_habilitations, p_expire, 'actif')
    on conflict (user_id) do update set statut = 'actif', organisation = excluded.organisation, pays = excluded.pays, type = excluded.type,
      compte = excluded.compte, habilitations = excluded.habilitations, acces_expire = excluded.acces_expire;
  return u;
end $$;

do $$ declare f text; begin
  foreach f in array array['be_intl_peut(text)', 'be_intl_admin_membres()', 'be_intl_admin_donner(text, text, text, text, text, text[], date)'] loop
    execute 'revoke all on function public.' || f || ' from public';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
