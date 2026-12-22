-- ================================================================
-- ESPACES PARTENAIRES DE L'ÉCOSYSTÈME BE+ (décembre 2026)
--   Pages #/espace/a2i, #/espace/cccibw, #/espace/kinsemy, #/espace/kinsemi et #/espaces (js/espaces-partenaires.js)
--
--   1. Régions : liste extensible (Europe, Afrique centrale… puis d'autres, sans toucher au code)
--   2. Contenus d'un espace : épisodes de série, webinaires, conférences, masterclass, événements, appels à projets,
--      opportunités, portraits, interviews, offres partenaires, ressources, trophée
--   3. Annuaire institutionnel et professionnel (institutions, entreprises, clubs, correspondants, professionnels)
--   4. Demandes : qualification d'un projet, rendez-vous, inscriptions, candidatures, mobilités, mises en relation
--      → suivi par la personne, par l'admin, et par le partenaire SEULEMENT si la personne a accepté le partage
--
-- À lancer UNE fois APRÈS supabase/ecosysteme.sql : Supabase › SQL Editor › New query › coller tout › Run.
-- Le script peut être relancé sans risque. Il ne change jamais l'état des modules (tout reste « Projet »).
--
-- Règles tenues par la base :
--   • rien n'est lisible du public tant que le module de l'espace n'est pas ouvert (be_module_ouvert) ;
--   • un partenaire ne voit que les demandes de SON espace, et seulement celles dont la personne a accepté le partage ;
--   • un partenaire ne publie rien lui-même : ses contenus restent en brouillon jusqu'à la validation de l'admin ;
--   • les demandes sont conservées 3 ans au plus (prospection), puis supprimées par be_espace_purger() ;
--   • un mineur ne peut pas se référencer dans l'annuaire (les jeunes passent par POTENTIEL avec accord parental).
-- ================================================================

do $$ begin
  if to_regclass('public.be_modules') is null then
    raise exception 'Lancez d''abord supabase/ecosysteme.sql (table be_modules absente).';
  end if;
end $$;

-- ========== 1. Régions (extensibles) ==========
create table if not exists public.be_regions (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  nom text not null check (length(nom) between 2 and 80),
  actif boolean not null default true,
  ordre int not null default 100
);
alter table public.be_regions enable row level security;
drop policy if exists "regions lecture" on public.be_regions;
create policy "regions lecture" on public.be_regions for select to anon, authenticated using (true);
drop policy if exists "regions admin" on public.be_regions;
create policy "regions admin" on public.be_regions for all to authenticated using (public.est_admin()) with check (public.est_admin());
grant select on public.be_regions to anon, authenticated;
grant insert, update, delete on public.be_regions to authenticated;
insert into public.be_regions (id, nom, ordre) values
  ('france', 'France', 10), ('europe', 'Europe', 20), ('afrique-centrale', 'Afrique centrale', 30)
on conflict (id) do nothing;

-- Organisation partenaire rattachée à un espace : be_modules.reglages ->> 'org_id' (réglé par l'admin sur la page de l'espace)
create or replace function public.be_espace_org(p_espace text) returns uuid
language sql stable security definer set search_path = public as $$
  select case when (reglages ->> 'org_id') ~ '^[0-9a-f-]{36}$' then (reglages ->> 'org_id')::uuid end from public.be_modules where id = p_espace;
$$;

-- ========== 2. Contenus d'un espace ==========
create table if not exists public.be_espace_contenus (
  id uuid primary key default gen_random_uuid(),
  espace text not null references public.be_modules (id) on delete cascade,
  type text not null check (type in ('episode', 'ressource', 'webinaire', 'conference', 'masterclass', 'evenement', 'appel_projets', 'opportunite',
    'portrait', 'interview', 'offre', 'trophee')),
  titre text not null check (length(titre) between 2 and 160),
  resume text check (length(coalesce(resume, '')) <= 1200),
  corps text check (length(coalesce(corps, '')) <= 20000),
  lien text check (length(coalesce(lien, '')) <= 500),
  image text check (length(coalesce(image, '')) <= 500),
  date_debut timestamptz,
  date_limite date,                                        -- candidatures, inscriptions
  lieu text check (length(coalesce(lieu, '')) <= 160),     -- ville, ou « En ligne »
  region text references public.be_regions (id) on delete set null,
  sponsorise boolean not null default false,               -- transparence : affiché « Partenariat »
  inscription boolean not null default false,              -- bouton S'inscrire / Candidater
  statut text not null default 'brouillon' check (statut in ('brouillon', 'publie', 'archive')),
  ordre int not null default 100,
  auteur_id uuid default auth.uid(),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
create index if not exists be_espace_contenus_espace on public.be_espace_contenus (espace, statut, type);
alter table public.be_espace_contenus enable row level security;

-- Un membre de l'organisation partenaire (permission « projets ») peut proposer : toujours en brouillon
create or replace function public.be_espace_contenus_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.maj_le := now();
  if public.est_admin() then return new; end if;
  if tg_op = 'UPDATE' then new.espace := old.espace; new.auteur_id := old.auteur_id; end if;
  new.statut := case when tg_op = 'UPDATE' and old.statut = 'archive' then 'archive' else 'brouillon' end;
  new.sponsorise := true;   -- un contenu proposé par le partenaire est toujours signalé comme partenariat
  return new;
end $$;
drop trigger if exists be_espace_contenus_garde on public.be_espace_contenus;
create trigger be_espace_contenus_garde before insert or update on public.be_espace_contenus for each row execute function public.be_espace_contenus_garde();

drop policy if exists "contenus lecture" on public.be_espace_contenus;
create policy "contenus lecture" on public.be_espace_contenus for select to authenticated using (
  public.est_admin()
  or (statut = 'publie' and public.be_module_ouvert(espace))
  or (public.be_espace_org(espace) is not null and public.be_org_peut(public.be_espace_org(espace), 'projets')));
drop policy if exists "contenus lecture public" on public.be_espace_contenus;
create policy "contenus lecture public" on public.be_espace_contenus for select to anon using (statut = 'publie' and public.be_module_ouvert(espace));
drop policy if exists "contenus ajout" on public.be_espace_contenus;
create policy "contenus ajout" on public.be_espace_contenus for insert to authenticated with check (
  public.est_admin() or (public.be_espace_org(espace) is not null and public.be_org_peut(public.be_espace_org(espace), 'projets')));
drop policy if exists "contenus modif" on public.be_espace_contenus;
create policy "contenus modif" on public.be_espace_contenus for update to authenticated using (
  public.est_admin() or (statut = 'brouillon' and public.be_espace_org(espace) is not null and public.be_org_peut(public.be_espace_org(espace), 'projets')));
drop policy if exists "contenus suppression" on public.be_espace_contenus;
create policy "contenus suppression" on public.be_espace_contenus for delete to authenticated using (
  public.est_admin() or (statut = 'brouillon' and auteur_id = auth.uid()));
grant select on public.be_espace_contenus to anon, authenticated;
grant insert, update, delete on public.be_espace_contenus to authenticated;

-- ========== 3. Annuaire institutionnel et professionnel ==========
create table if not exists public.be_espace_annuaire (
  id uuid primary key default gen_random_uuid(),
  espace text not null references public.be_modules (id) on delete cascade,
  type text not null check (type in ('institution', 'entreprise', 'club', 'correspondant', 'professionnel', 'association')),
  nom text not null check (length(nom) between 2 and 140),
  pays text check (length(coalesce(pays, '')) <= 80),
  ville text check (length(coalesce(ville, '')) <= 80),
  region text references public.be_regions (id) on delete set null,
  secteur text check (length(coalesce(secteur, '')) <= 120),       -- discipline, métier, secteur d'activité
  description text check (length(coalesce(description, '')) <= 1500),
  site text check (length(coalesce(site, '')) <= 300),
  contact_public text check (length(coalesce(contact_public, '')) <= 200),   -- affiché seulement si la personne l'a choisi
  user_id uuid default auth.uid() references auth.users (id) on delete cascade,
  majeur boolean not null default false,
  statut text not null default 'demande' check (statut in ('demande', 'publie', 'refuse', 'retire')),
  note_admin text check (length(coalesce(note_admin, '')) <= 1000),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
create index if not exists be_espace_annuaire_espace on public.be_espace_annuaire (espace, statut, type);
alter table public.be_espace_annuaire enable row level security;

create or replace function public.be_espace_annuaire_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.maj_le := now();
  if public.est_admin() then return new; end if;
  if new.user_id is distinct from auth.uid() then raise exception 'Fiche d''un autre compte'; end if;
  if not new.majeur then raise exception 'Le référencement est réservé aux personnes majeures et aux structures. Les jeunes sportifs passent par POTENTIEL, avec l''accord de leurs parents.'; end if;
  if tg_op = 'INSERT' then new.statut := 'demande'; new.note_admin := null;
  else
    new.espace := old.espace; new.note_admin := old.note_admin;
    -- la personne peut retirer sa fiche ; toute autre modification repasse en validation
    new.statut := case when new.statut = 'retire' then 'retire' else 'demande' end;
  end if;
  return new;
end $$;
drop trigger if exists be_espace_annuaire_garde on public.be_espace_annuaire;
create trigger be_espace_annuaire_garde before insert or update on public.be_espace_annuaire for each row execute function public.be_espace_annuaire_garde();

drop policy if exists "annuaire lecture" on public.be_espace_annuaire;
create policy "annuaire lecture" on public.be_espace_annuaire for select to anon, authenticated using (
  public.est_admin() or user_id = auth.uid() or (statut = 'publie' and public.be_module_ouvert(espace)));
drop policy if exists "annuaire ajout" on public.be_espace_annuaire;
create policy "annuaire ajout" on public.be_espace_annuaire for insert to authenticated with check (
  public.est_admin() or (user_id = auth.uid() and public.be_module_ouvert(espace)));
drop policy if exists "annuaire modif" on public.be_espace_annuaire;
create policy "annuaire modif" on public.be_espace_annuaire for update to authenticated using (public.est_admin() or user_id = auth.uid());
drop policy if exists "annuaire suppression" on public.be_espace_annuaire;
create policy "annuaire suppression" on public.be_espace_annuaire for delete to authenticated using (public.est_admin() or user_id = auth.uid());
grant select on public.be_espace_annuaire to anon, authenticated;
grant insert, update, delete on public.be_espace_annuaire to authenticated;

-- ========== 4. Demandes (qualification, rendez-vous, inscriptions, candidatures, mobilités) ==========
create table if not exists public.be_espace_demandes (
  id uuid primary key default gen_random_uuid(),
  espace text not null references public.be_modules (id) on delete cascade,
  type text not null check (type in ('qualification', 'rendez_vous', 'inscription', 'candidature', 'mobilite', 'mise_en_relation', 'contact')),
  contenu_id uuid references public.be_espace_contenus (id) on delete set null,
  user_id uuid references auth.users (id) on delete cascade,
  nom text check (length(coalesce(nom, '')) <= 120),
  email text check (length(coalesce(email, '')) <= 200),
  tel text check (length(coalesce(tel, '')) <= 40),
  donnees jsonb not null default '{}'::jsonb check (octet_length(donnees::text) <= 12000),
  partage_partenaire boolean not null default false,     -- la personne accepte que BE+ transmette sa demande au partenaire
  source text check (length(coalesce(source, '')) <= 40), -- site, notification, qr, lien… (attribution sans pistage)
  statut text not null default 'nouvelle' check (statut in ('nouvelle', 'qualifiee', 'transmise', 'rendez_vous', 'en_cours', 'conclue', 'sans_suite', 'archivee')),
  org_id uuid references public.be_organisations (id) on delete set null,
  intermediation_id uuid references public.be_intermediations (id) on delete set null,
  note_admin text check (length(coalesce(note_admin, '')) <= 2000),
  note_partenaire text check (length(coalesce(note_partenaire, '')) <= 2000),
  conserver_jusqua date not null default (current_date + interval '3 years'),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
create index if not exists be_espace_demandes_espace on public.be_espace_demandes (espace, statut);
create index if not exists be_espace_demandes_user on public.be_espace_demandes (user_id);
alter table public.be_espace_demandes enable row level security;

-- Le partenaire ne change que le statut de suivi et sa note ; la personne ne change rien (elle peut supprimer sa demande)
create or replace function public.be_espace_demandes_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.maj_le := now();
  if public.est_admin() then return new; end if;
  if old.org_id is not null and public.be_org_peut(old.org_id, 'prospects') and old.partage_partenaire then
    if new.statut not in ('transmise', 'rendez_vous', 'en_cours', 'conclue', 'sans_suite') then new.statut := old.statut; end if;
    new := jsonb_populate_record(old, jsonb_build_object('statut', new.statut, 'note_partenaire', new.note_partenaire, 'maj_le', now()));
    return new;
  end if;
  raise exception 'Modification réservée à BE+';
end $$;
drop trigger if exists be_espace_demandes_garde on public.be_espace_demandes;
create trigger be_espace_demandes_garde before update on public.be_espace_demandes for each row execute function public.be_espace_demandes_garde();

drop policy if exists "demandes lecture" on public.be_espace_demandes;
create policy "demandes lecture" on public.be_espace_demandes for select to authenticated using (
  public.est_admin() or user_id = auth.uid()
  or (partage_partenaire and org_id is not null and public.be_org_peut(org_id, 'prospects')));
drop policy if exists "demandes modif" on public.be_espace_demandes;
create policy "demandes modif" on public.be_espace_demandes for update to authenticated using (
  public.est_admin() or (partage_partenaire and org_id is not null and public.be_org_peut(org_id, 'prospects')));
drop policy if exists "demandes suppression" on public.be_espace_demandes;
create policy "demandes suppression" on public.be_espace_demandes for delete to authenticated using (public.est_admin() or user_id = auth.uid());
-- Pas d'insertion directe : tout passe par be_espace_demander() (contrôles ci-dessous)
grant select, update, delete on public.be_espace_demandes to authenticated;
revoke insert on public.be_espace_demandes from authenticated;
revoke all on public.be_espace_demandes from anon;

-- Déposer une demande (avec ou sans compte). Contrôles : module ouvert (ou admin pour tester), coordonnées si pas de compte,
-- accord RGPD obligatoire, inscription seulement sur un contenu publié qui l'accepte.
create or replace function public.be_espace_demander(p_espace text, p_type text, p_donnees jsonb, p_contenu uuid default null,
  p_nom text default null, p_email text default null, p_tel text default null, p_partage boolean default false, p_rgpd boolean default false,
  p_source text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid; c public.be_espace_contenus;
begin
  if not public.be_module_ouvert(p_espace) then raise exception 'Cet espace n''est pas encore ouvert.'; end if;
  if not coalesce(p_rgpd, false) then raise exception 'Cochez l''accord pour que BE+ garde votre demande.'; end if;
  if auth.uid() is null and coalesce(trim(p_email), '') = '' and coalesce(trim(p_tel), '') = '' then
    raise exception 'Laissez un e-mail ou un téléphone pour être recontacté.';
  end if;
  if p_contenu is not null then
    select * into c from public.be_espace_contenus where id = p_contenu and espace = p_espace;
    if c.id is null or (c.statut <> 'publie' and not public.est_admin()) then raise exception 'Ce contenu n''est plus disponible.'; end if;
    if c.date_limite is not null and c.date_limite < current_date then raise exception 'La date limite est passée.'; end if;
  end if;
  -- garde-fou contre les envois répétés : 10 demandes par heure et par compte
  if auth.uid() is not null and (select count(*) from public.be_espace_demandes where user_id = auth.uid() and cree_le > now() - interval '1 hour') >= 10 then
    raise exception 'Trop de demandes en peu de temps. Réessayez dans une heure.';
  end if;
  insert into public.be_espace_demandes (espace, type, contenu_id, user_id, nom, email, tel, donnees, partage_partenaire, source, org_id)
  values (p_espace, p_type, p_contenu, auth.uid(), left(trim(p_nom), 120), left(trim(p_email), 200), left(trim(p_tel), 40),
    coalesce(p_donnees, '{}'::jsonb), coalesce(p_partage, false), left(p_source, 40), public.be_espace_org(p_espace))
  returning id into rid;
  return rid;
end $$;

-- Chiffres d'un espace (admin, ou membre de l'organisation avec la permission « stats ») : jamais de données personnelles
create or replace function public.be_espace_chiffres(p_espace text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare o uuid := public.be_espace_org(p_espace);
begin
  if not (public.est_admin() or (o is not null and public.be_org_peut(o, 'stats'))) then raise exception 'Réservé à BE+ et au partenaire'; end if;
  return jsonb_build_object(
    'demandes', (select count(*) from public.be_espace_demandes where espace = p_espace),
    'partagees', (select count(*) from public.be_espace_demandes where espace = p_espace and partage_partenaire),
    'par_type', (select coalesce(jsonb_object_agg(type, n), '{}'::jsonb) from (select type, count(*) n from public.be_espace_demandes where espace = p_espace group by type) x),
    'par_statut', (select coalesce(jsonb_object_agg(statut, n), '{}'::jsonb) from (select statut, count(*) n from public.be_espace_demandes where espace = p_espace group by statut) x),
    'par_source', (select coalesce(jsonb_object_agg(coalesce(source, 'site'), n), '{}'::jsonb) from (select source, count(*) n from public.be_espace_demandes where espace = p_espace group by source) x),
    'contenus_publies', (select count(*) from public.be_espace_contenus where espace = p_espace and statut = 'publie'),
    'annuaire', (select count(*) from public.be_espace_annuaire where espace = p_espace and statut = 'publie'),
    'annuaire_a_valider', (select count(*) from public.be_espace_annuaire where espace = p_espace and statut = 'demande')
  );
end $$;

-- Suppression des demandes arrivées au bout de leur durée de conservation (admin, bouton sur la page de l'espace)
create or replace function public.be_espace_purger() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  delete from public.be_espace_demandes where conserver_jusqua < current_date;
  get diagnostics n = row_count;
  return n;
end $$;

-- ========== 5. Journal des actions sensibles (réutilise be_journaliser de ecosysteme.sql) ==========
drop trigger if exists be_journal_espace_demandes on public.be_espace_demandes;
create trigger be_journal_espace_demandes after update or delete on public.be_espace_demandes for each row execute function public.be_journaliser();
drop trigger if exists be_journal_espace_annuaire on public.be_espace_annuaire;
create trigger be_journal_espace_annuaire after update or delete on public.be_espace_annuaire for each row execute function public.be_journaliser();

-- ========== 6. Droits d'exécution ==========
revoke all on function public.be_espace_org(text) from public;
grant execute on function public.be_espace_org(text) to anon, authenticated;
revoke all on function public.be_espace_demander(text, text, jsonb, uuid, text, text, text, boolean, boolean, text) from public;
grant execute on function public.be_espace_demander(text, text, jsonb, uuid, text, text, text, boolean, boolean, text) to anon, authenticated;
revoke all on function public.be_espace_chiffres(text) from public;
grant execute on function public.be_espace_chiffres(text) to authenticated;
revoke all on function public.be_espace_purger() from public;
grant execute on function public.be_espace_purger() to authenticated;
