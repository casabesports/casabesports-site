-- ================================================================
-- ÉCOSYSTÈME BE+ : socle commun (décembre 2026)
--   1. Modules activables depuis l'admin, avec 5 états : projet, expérimentation, liste d'attente, disponible, suspendu
--   2. Compte professionnel unique : rôles cumulables (recruteur, scout, sponsor, institution…) accordés par l'admin
--   3. Organisations partenaires : un espace de travail par organisation, collaborateurs et permissions individuelles
--   4. Sondages de validation commerciale (3 minutes maximum), liste d'attente, lettres d'intention non engageantes
--   5. Registre des intermédiations BE+ (administrateur seul, partenaire concerné en lecture si autorisé)
--   6. BE+ Carrière et POTENTIEL : profil de carrière, données déclarées / vérifiées / estimées, visibilité recruteurs
--   7. Journal des actions sensibles
--
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller tout ce fichier › Run.
-- À lancer APRÈS supabase/administration.sql (il utilise est_admin()). Le script peut être relancé sans risque.
-- Facultatif mais conseillé avant : supabase/cloud.sql (un recruteur déjà vérifié dans BE+ Cloud est reconnu ici).
--
-- Règles tenues par la base (pas seulement par le site) :
--   • rien n'est visible d'un autre compte sans règle explicite ; un partenaire ne voit jamais les données d'un autre ;
--   • un rôle « habilité » (recruteur, scout, agent, sponsor, institution…) n'est actif qu'après validation de l'admin ;
--   • le profil POTENTIEL d'un mineur n'est jamais montré aux recruteurs sans accord parental validé par BE+ ;
--   • les observations d'un recruteur restent privées (le joueur ne les voit pas) ;
--   • une intermédiation marquée « réglementée » (transfert, contrat sportif, crédit, immobilier) ne peut porter
--     aucune rémunération due à BE+ tant que la validation juridique n'est pas cochée.
-- ================================================================

-- ========== 0. Outils ==========
-- Administrateur ? (repris de administration.sql ; redéfini ici seulement s'il manque)
do $$ begin
  if not exists (select 1 from pg_proc where proname = 'est_admin' and pronamespace = 'public'::regnamespace) then
    raise exception 'Lancez d''abord supabase/administration.sql (fonction est_admin absente).';
  end if;
end $$;

-- ========== 1. Modules activables ==========
create table if not exists public.be_modules (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  nom text not null check (length(nom) between 2 and 80),
  famille text not null default 'coeur' check (famille in ('coeur', 'partenaire', 'outil')),
  etat text not null default 'projet' check (etat in ('projet', 'experimentation', 'liste_attente', 'disponible', 'suspendu')),
  description text check (length(coalesce(description, '')) <= 1000),
  partenaire text check (length(coalesce(partenaire, '')) <= 80),
  reglages jsonb not null default '{}'::jsonb check (octet_length(reglages::text) <= 20000),
  ordre int not null default 100,
  maj_le timestamptz not null default now()
);
alter table public.be_modules enable row level security;
-- L'état des modules est lu par tout le monde (le site s'en sert pour afficher ou masquer, et pour ne pas présenter
-- comme disponible ce qui ne l'est pas) ; seul l'administrateur le change.
drop policy if exists "modules lecture" on public.be_modules;
create policy "modules lecture" on public.be_modules for select to anon, authenticated using (true);
drop policy if exists "modules admin" on public.be_modules;
create policy "modules admin" on public.be_modules for all to authenticated using (public.est_admin()) with check (public.est_admin());
grant select on public.be_modules to anon, authenticated;
grant insert, update, delete on public.be_modules to authenticated;

-- Tous les modules partent à l'état « projet » (invisibles du public). Une relance du script ne change pas les états choisis.
insert into public.be_modules (id, nom, famille, description, partenaire, ordre) values
  ('carriere', 'BE+ Carrière', 'coeur', 'Espace de gestion de carrière : CV, portfolio, expériences, diplômes, compétences, objectifs, disponibilités, candidatures, contacts, dossier PDF.', null, 10),
  ('potentiel', 'POTENTIEL', 'coeur', 'Profil sportif détaillé dans Ma trajectoire : données déclarées, vérifiées et estimées, progression, visibilité recruteurs habilités.', null, 20),
  ('detection', 'BE+ Détection', 'coeur', 'Événements de détection physiques ou à distance, présélection, évaluations, listes privées des recruteurs.', null, 30),
  ('network', 'BE+ Network', 'coeur', 'Annuaire intelligent, opportunités, missions, appels à projets, mises en relation suivies.', null, 40),
  ('business', 'BE+ Business', 'coeur', 'Prestations référencées, réservations, livrables, commissions sur prestations éligibles.', null, 50),
  ('sondages', 'Sondages et validation', 'outil', 'Questionnaires de 3 minutes, liste d''attente, manifestations d''intérêt, lettres d''intention non engageantes.', null, 60),
  ('registre', 'Registre des intermédiations', 'outil', 'Suivi administratif des mises en relation générées par BE+ et des rémunérations dues.', null, 70),
  ('a2i', 'Patrimoine et accession', 'partenaire', 'Série « Devenir propriétaire », éducation financière, simulateurs indicatifs, rendez-vous. Simple mise en relation : aucun conseil réglementé par BE+.', 'A2I', 80),
  ('kinsemy', 'Image et carrière', 'partenaire', 'Pack Image Athlète, personal branding, shootings, highlights, dossier de sponsoring.', 'KINSEMY Agency', 90),
  ('kinsemi', 'RSE et financement sportif', 'partenaire', 'Projets de clubs à financer, sponsoring, mécénat si applicable, accès BE+ financés, rapport d''impact.', 'KINSEMI', 100),
  ('cccibw', 'Réseau institutionnel et international', 'partenaire', 'Annuaire institutionnel, opportunités internationales, détection à distance, série « Le sport qui relie ».', 'CCCIBW', 110)
on conflict (id) do nothing;

-- be_module_ouvert(m) est définie plus bas, après be_a_role().

-- ========== 2. Rôles cumulables (compte professionnel unique) ==========
-- Deux familles :
--   activité (déclarée par la personne, active tout de suite) : sportif, entraineur, photographe, videaste, redacteur,
--     createur, arbitre, preparateur, professionnel, reconversion
--   habilité (demandée par la personne ou donnée par l'admin, active seulement après vérification) : recruteur, scout,
--     agent, partenaire, sponsor, institution, prestataire, entreprise, gestionnaire_projet, correspondant_international, testeur
create table if not exists public.be_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('sportif', 'entraineur', 'photographe', 'videaste', 'redacteur', 'createur', 'arbitre', 'preparateur', 'professionnel', 'reconversion',
    'recruteur', 'scout', 'agent', 'partenaire', 'sponsor', 'institution', 'prestataire', 'entreprise', 'gestionnaire_projet', 'correspondant_international', 'testeur')),
  statut text not null default 'demande' check (statut in ('demande', 'actif', 'suspendu', 'refuse')),
  structure text check (length(coalesce(structure, '')) <= 120),
  justificatif text check (length(coalesce(justificatif, '')) <= 2000),   -- licence d'agent FFF, carte de presse, SIRET…
  note_admin text check (length(coalesce(note_admin, '')) <= 2000),
  verifie_le timestamptz,
  expire_le timestamptz,
  cree_le timestamptz not null default now(),
  unique (user_id, role)
);
alter table public.be_roles enable row level security;

create or replace function public.be_role_habilite(r text) returns boolean language sql immutable as $$
  select r in ('recruteur', 'scout', 'agent', 'partenaire', 'sponsor', 'institution', 'prestataire', 'entreprise', 'gestionnaire_projet', 'correspondant_international', 'testeur');
$$;

-- La personne connectée a-t-elle ce rôle actif ? (l'admin a tous les rôles ; un recruteur vérifié de BE+ Cloud compte)
create or replace function public.be_a_role(r text) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if public.est_admin() then return true; end if;
  if exists (select 1 from public.be_roles x where x.user_id = auth.uid() and x.role = r and x.statut = 'actif'
             and (x.expire_le is null or x.expire_le > now())) then return true; end if;
  if r = 'recruteur' and to_regclass('public.cloud_comptes') is not null then
    return exists (select 1 from public.cloud_comptes c where c.user_id = auth.uid() and c.recruteur_verifie);
  end if;
  return false;
end $$;
-- Le module est-il ouvert à la personne connectée ?
--   disponible : à tous · expérimentation : admin + testeurs · projet, liste d'attente, suspendu : admin seul
--   (liste d'attente : la présentation reste visible avec l'inscription, mais l'outil n'est pas utilisable)
create or replace function public.be_module_ouvert(m text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select case b.etat
      when 'disponible' then true
      when 'experimentation' then public.est_admin() or public.be_a_role('testeur')
      else public.est_admin() end
    from public.be_modules b where b.id = m), false);
$$;

-- Garde-fou : une personne ne peut ni s'activer un rôle habilité, ni modifier la vérification
create or replace function public.be_roles_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.est_admin() then
    if new.statut = 'actif' and (tg_op = 'INSERT' or old.statut is distinct from 'actif') then new.verifie_le := now(); end if;
    return new;
  end if;
  if new.user_id is distinct from auth.uid() then raise exception 'Rôle d''un autre compte'; end if;
  if tg_op = 'INSERT' then
    new.statut := case when public.be_role_habilite(new.role) then 'demande' else 'actif' end;
    new.verifie_le := null; new.note_admin := null; new.expire_le := null;
  else
    -- La personne peut compléter sa structure et son justificatif ; le reste ne bouge pas
    new.role := old.role; new.statut := old.statut; new.verifie_le := old.verifie_le; new.note_admin := old.note_admin; new.expire_le := old.expire_le;
    if public.be_role_habilite(old.role) and old.statut = 'refuse' then new.statut := 'demande'; end if;   -- nouvelle demande après un refus
  end if;
  return new;
end $$;
drop trigger if exists be_roles_garde on public.be_roles;
create trigger be_roles_garde before insert or update on public.be_roles for each row execute function public.be_roles_garde();

drop policy if exists "roles lecture" on public.be_roles;
create policy "roles lecture" on public.be_roles for select to authenticated using (user_id = auth.uid() or public.est_admin());
drop policy if exists "roles ajout" on public.be_roles;
create policy "roles ajout" on public.be_roles for insert to authenticated with check (user_id = auth.uid() or public.est_admin());
drop policy if exists "roles modif" on public.be_roles;
create policy "roles modif" on public.be_roles for update to authenticated using (user_id = auth.uid() or public.est_admin()) with check (user_id = auth.uid() or public.est_admin());
drop policy if exists "roles suppression" on public.be_roles;
create policy "roles suppression" on public.be_roles for delete to authenticated using (user_id = auth.uid() or public.est_admin());
grant select, insert, update, delete on public.be_roles to authenticated;
revoke all on public.be_roles from anon;

-- Mes rôles actifs (lu par le site à la connexion)
create or replace function public.be_mes_roles() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct x.role order by x.role), '{}'::text[]) from (
    select r.role from public.be_roles r where r.user_id = auth.uid() and r.statut = 'actif' and (r.expire_le is null or r.expire_le > now())
    union all select 'recruteur' where to_regclass('public.cloud_comptes') is not null and public.be_a_role('recruteur') and not public.est_admin()
  ) x;
$$;

-- Admin : tous les rôles avec l'e-mail du compte
create or replace function public.be_admin_roles()
returns table (id uuid, user_id uuid, email text, nom text, role text, statut text, structure text, justificatif text, note_admin text, verifie_le timestamptz, expire_le timestamptz, cree_le timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return query select r.id, r.user_id, lower(u.email)::text, coalesce(u.raw_user_meta_data ->> 'name', u.raw_user_meta_data ->> 'full_name')::text,
    r.role, r.statut, r.structure, r.justificatif, r.note_admin, r.verifie_le, r.expire_le, r.cree_le
  from public.be_roles r join auth.users u on u.id = r.user_id order by r.cree_le desc limit 5000;
end $$;

-- Admin : donner un rôle à une adresse e-mail (compte déjà créé)
create or replace function public.be_admin_donner_role(p_email text, p_role text, p_structure text default null, p_expire timestamptz default null) returns uuid
language plpgsql security definer set search_path = public, auth as $$
declare u uuid; rid uuid;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  select id into u from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if u is null then raise exception 'Aucun compte BE+ avec cette adresse. La personne doit d''abord créer son compte.'; end if;
  insert into public.be_roles (user_id, role, statut, structure, expire_le) values (u, p_role, 'actif', nullif(trim(p_structure), ''), p_expire)
    on conflict (user_id, role) do update set statut = 'actif', structure = coalesce(excluded.structure, public.be_roles.structure), expire_le = excluded.expire_le
    returning id into rid;
  return rid;
end $$;

-- ========== 3. Organisations partenaires (espaces de travail cloisonnés) ==========
create table if not exists public.be_organisations (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(nom) between 2 and 120),
  type text not null default 'partenaire' check (type in ('partenaire', 'sponsor', 'institution', 'club', 'entreprise', 'agence', 'prestataire')),
  territoire text check (length(coalesce(territoire, '')) <= 120),     -- Manche, Normandie, Afrique centrale… (extensible sans code)
  modules text[] not null default '{}',                                 -- modules ouverts à cette organisation
  statut text not null default 'pilote' check (statut in ('pilote', 'actif', 'suspendu', 'archive')),
  site text check (length(coalesce(site, '')) <= 300),
  cree_le timestamptz not null default now()
);
create table if not exists public.be_org_membres (
  org_id uuid not null references public.be_organisations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  gestionnaire boolean not null default false,
  -- permissions individuelles : tableau, prospects, projets, prestations, documents, rdv, messagerie, stats, facturation, commissions, rapports, exports, sondages, registre
  permissions text[] not null default '{tableau}',
  ajoute_le timestamptz not null default now(),
  primary key (org_id, user_id)
);
-- Conditions commerciales : administrateur seul (jamais lues par le partenaire)
create table if not exists public.be_org_conditions (
  org_id uuid primary key references public.be_organisations (id) on delete cascade,
  remuneration text check (length(coalesce(remuneration, '')) <= 2000),
  taux_commission numeric(5, 2) check (taux_commission between 0 and 100),
  forfait_mensuel numeric(10, 2) check (forfait_mensuel >= 0),
  contreparties text check (length(coalesce(contreparties, '')) <= 4000),
  contrat_signe boolean not null default false,
  echeance date,
  notes text check (length(coalesce(notes, '')) <= 4000)
);
alter table public.be_organisations enable row level security;
alter table public.be_org_membres enable row level security;
alter table public.be_org_conditions enable row level security;

create or replace function public.be_org_membre(o uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.be_org_membres m where m.org_id = o and m.user_id = auth.uid());
$$;
create or replace function public.be_org_peut(o uuid, p text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or exists (select 1 from public.be_org_membres m join public.be_organisations g on g.id = m.org_id
    where m.org_id = o and m.user_id = auth.uid() and g.statut in ('pilote', 'actif') and (m.gestionnaire or p = any (m.permissions)));
$$;

drop policy if exists "org lecture" on public.be_organisations;
create policy "org lecture" on public.be_organisations for select to authenticated using (public.est_admin() or public.be_org_membre(id));
drop policy if exists "org admin" on public.be_organisations;
create policy "org admin" on public.be_organisations for all to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "org membres lecture" on public.be_org_membres;
create policy "org membres lecture" on public.be_org_membres for select to authenticated using (public.est_admin() or public.be_org_membre(org_id));
drop policy if exists "org membres admin" on public.be_org_membres;
create policy "org membres admin" on public.be_org_membres for all to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "org conditions admin" on public.be_org_conditions;
create policy "org conditions admin" on public.be_org_conditions for all to authenticated using (public.est_admin()) with check (public.est_admin());
grant select, insert, update, delete on public.be_organisations, public.be_org_membres, public.be_org_conditions to authenticated;
revoke all on public.be_organisations, public.be_org_membres, public.be_org_conditions from anon;

-- Le gestionnaire d'une organisation ajoute ou retire ses collaborateurs (adresse d'un compte BE+ existant)
create or replace function public.be_org_collaborateur(p_org uuid, p_email text, p_permissions text[], p_retirer boolean default false) returns text
language plpgsql security definer set search_path = public, auth as $$
declare u uuid;
begin
  if not (public.est_admin() or exists (select 1 from public.be_org_membres m where m.org_id = p_org and m.user_id = auth.uid() and m.gestionnaire)) then
    raise exception 'Réservé au gestionnaire de l''organisation';
  end if;
  select id into u from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if u is null then raise exception 'Aucun compte BE+ avec cette adresse'; end if;
  if p_retirer then delete from public.be_org_membres where org_id = p_org and user_id = u and (not gestionnaire or public.est_admin()); return 'retiré'; end if;
  if not (p_permissions <@ array['tableau', 'prospects', 'projets', 'prestations', 'documents', 'rdv', 'messagerie', 'stats', 'facturation', 'commissions', 'rapports', 'exports', 'sondages', 'registre']::text[]) then
    raise exception 'Permission inconnue';
  end if;
  insert into public.be_org_membres (org_id, user_id, permissions) values (p_org, u, p_permissions)
    on conflict (org_id, user_id) do update set permissions = excluded.permissions;
  return 'ajouté';
end $$;

-- Mes organisations (espace partenaire)
create or replace function public.be_mes_organisations()
returns table (id uuid, nom text, type text, territoire text, modules text[], statut text, gestionnaire boolean, permissions text[])
language sql stable security definer set search_path = public as $$
  select g.id, g.nom, g.type, g.territoire, g.modules, g.statut, m.gestionnaire, m.permissions
  from public.be_org_membres m join public.be_organisations g on g.id = m.org_id
  where m.user_id = auth.uid() and g.statut <> 'archive' order by g.nom;
$$;

-- ========== 4. Sondages de validation commerciale ==========
create table if not exists public.be_sondages (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (length(titre) between 3 and 140),
  intro text check (length(coalesce(intro, '')) <= 1200),
  module_id text references public.be_modules (id) on delete set null,
  org_id uuid references public.be_organisations (id) on delete set null,
  cible text[] not null default '{}',         -- profils visés (vide = tout le monde)
  questions jsonb not null default '[]'::jsonb check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) <= 12 and octet_length(questions::text) <= 40000),
  statut text not null default 'brouillon' check (statut in ('brouillon', 'ouvert', 'ferme')),
  sans_compte boolean not null default true,  -- lien partageable et QR code sans compte
  minutes int not null default 3 check (minutes between 1 and 3),
  cree_le timestamptz not null default now(),
  ferme_le timestamptz
);
create table if not exists public.be_sondage_reponses (
  id uuid primary key default gen_random_uuid(),
  sondage_id uuid not null references public.be_sondages (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  profil text check (length(coalesce(profil, '')) <= 40),
  reponses jsonb not null check (octet_length(reponses::text) <= 20000),
  interet int check (interet between 0 and 10),
  prix_max numeric(10, 2) check (prix_max between 0 and 100000),
  liste_attente boolean not null default false,
  lettre_intention boolean not null default false,       -- manifestation d'intérêt non engageante
  contact_nom text check (length(coalesce(contact_nom, '')) <= 120),
  contact_email text check (length(coalesce(contact_email, '')) <= 200),
  contact_tel text check (length(coalesce(contact_tel, '')) <= 40),
  partage_partenaire boolean not null default false,     -- accord pour transmettre ses coordonnées au partenaire concerné
  source text check (source in ('lien', 'qr', 'notification', 'site', 'autre')),
  cree_le timestamptz not null default now()
);
create unique index if not exists be_sondage_reponses_un_par_compte on public.be_sondage_reponses (sondage_id, user_id) where user_id is not null;
alter table public.be_sondages enable row level security;
alter table public.be_sondage_reponses enable row level security;

drop policy if exists "sondages lecture" on public.be_sondages;
create policy "sondages lecture" on public.be_sondages for select to authenticated
  using (statut = 'ouvert' or public.est_admin() or (org_id is not null and public.be_org_peut(org_id, 'sondages')));
drop policy if exists "sondages lecture sans compte" on public.be_sondages;
create policy "sondages lecture sans compte" on public.be_sondages for select to anon using (statut = 'ouvert' and sans_compte);
drop policy if exists "sondages admin" on public.be_sondages;
create policy "sondages admin" on public.be_sondages for all to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "reponses admin" on public.be_sondage_reponses;
create policy "reponses admin" on public.be_sondage_reponses for select to authenticated using (public.est_admin() or user_id = auth.uid());
drop policy if exists "reponses suppression" on public.be_sondage_reponses;
create policy "reponses suppression" on public.be_sondage_reponses for delete to authenticated using (public.est_admin() or user_id = auth.uid());
grant select on public.be_sondages to anon, authenticated;
grant insert, update, delete on public.be_sondages to authenticated;
grant select, delete on public.be_sondage_reponses to authenticated;
revoke insert, update on public.be_sondage_reponses from anon, authenticated;   -- on répond uniquement par be_repondre()

-- Répondre (avec ou sans compte). Une réponse par compte ; sans compte, la réponse est anonyme sauf coordonnées données.
create or replace function public.be_repondre(p_sondage uuid, p_reponses jsonb, p_profil text default null, p_interet int default null, p_prix numeric default null,
  p_attente boolean default false, p_lettre boolean default false, p_nom text default null, p_email text default null, p_tel text default null,
  p_partage boolean default false, p_source text default 'lien') returns uuid
language plpgsql security definer set search_path = public as $$
declare s public.be_sondages; rid uuid;
begin
  select * into s from public.be_sondages b where b.id = p_sondage;
  if s.id is null or s.statut <> 'ouvert' then raise exception 'Ce sondage n''est pas ouvert'; end if;
  if not s.sans_compte and auth.uid() is null then raise exception 'Connectez-vous pour répondre à ce sondage'; end if;
  if jsonb_typeof(p_reponses) <> 'object' or octet_length(p_reponses::text) > 20000 then raise exception 'Réponses invalides'; end if;
  if (p_attente or p_lettre) and coalesce(trim(p_email), '') = '' and coalesce(trim(p_tel), '') = '' and auth.uid() is null then
    raise exception 'Laissez un e-mail ou un téléphone pour la liste d''attente';
  end if;
  insert into public.be_sondage_reponses (sondage_id, user_id, profil, reponses, interet, prix_max, liste_attente, lettre_intention, contact_nom, contact_email, contact_tel, partage_partenaire, source)
  values (p_sondage, auth.uid(), left(p_profil, 40), p_reponses, p_interet, p_prix, coalesce(p_attente, false), coalesce(p_lettre, false),
    nullif(left(trim(coalesce(p_nom, '')), 120), ''), nullif(lower(left(trim(coalesce(p_email, '')), 200)), ''), nullif(left(trim(coalesce(p_tel, '')), 40), ''),
    coalesce(p_partage, false), case when p_source in ('lien', 'qr', 'notification', 'site', 'autre') then p_source else 'autre' end)
  on conflict (sondage_id, user_id) where user_id is not null do update set reponses = excluded.reponses, profil = excluded.profil, interet = excluded.interet,
    prix_max = excluded.prix_max, liste_attente = excluded.liste_attente, lettre_intention = excluded.lettre_intention, contact_nom = excluded.contact_nom,
    contact_email = excluded.contact_email, contact_tel = excluded.contact_tel, partage_partenaire = excluded.partage_partenaire, cree_le = now()
  returning id into rid;
  return rid;
end $$;
grant execute on function public.be_repondre(uuid, jsonb, text, int, numeric, boolean, boolean, text, text, text, boolean, text) to anon, authenticated;

-- Résultats d'un sondage : l'admin voit tout ; le partenaire (permission « sondages ») voit les réponses,
-- mais les coordonnées seulement quand la personne a accepté de les lui transmettre.
create or replace function public.be_sondage_resultats(p_sondage uuid)
returns table (id uuid, profil text, reponses jsonb, interet int, prix_max numeric, liste_attente boolean, lettre_intention boolean,
  contact_nom text, contact_email text, contact_tel text, partage_partenaire boolean, source text, cree_le timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare s public.be_sondages; tout boolean;
begin
  select * into s from public.be_sondages b where b.id = p_sondage;
  if s.id is null then raise exception 'Sondage introuvable'; end if;
  tout := public.est_admin();
  if not tout and not (s.org_id is not null and public.be_org_peut(s.org_id, 'sondages')) then raise exception 'Accès refusé'; end if;
  return query select r.id, r.profil, r.reponses, r.interet, r.prix_max, r.liste_attente, r.lettre_intention,
    case when tout or r.partage_partenaire then r.contact_nom end, case when tout or r.partage_partenaire then r.contact_email end,
    case when tout or r.partage_partenaire then r.contact_tel end, r.partage_partenaire, r.source, r.cree_le
  from public.be_sondage_reponses r where r.sondage_id = p_sondage order by r.cree_le desc limit 10000;
end $$;

-- ========== 5. Registre des intermédiations ==========
create table if not exists public.be_intermediations (
  id uuid primary key default gen_random_uuid(),
  ref text unique,
  origine text not null default 'autre' check (origine in ('network', 'detection', 'business', 'partenaire', 'sondage', 'redaction', 'evenement', 'direct', 'autre')),
  module_id text references public.be_modules (id) on delete set null,
  org_id uuid references public.be_organisations (id) on delete set null,      -- partenaire concerné
  partie_a text not null check (length(partie_a) between 1 and 200),
  partie_b text not null check (length(partie_b) between 1 and 200),
  date_mise_en_relation date not null default current_date,
  etat text not null default 'ouverte' check (etat in ('ouverte', 'negociation', 'conclue', 'realisee', 'perdue', 'litige', 'archivee')),
  prestation text check (length(coalesce(prestation, '')) <= 1000),
  montant_genere numeric(12, 2) not null default 0 check (montant_genere >= 0),
  mode_remuneration text not null default 'aucune' check (mode_remuneration in ('aucune', 'commission', 'forfait', 'apport_affaires', 'abonnement', 'echange')),
  remuneration_due numeric(12, 2) not null default 0 check (remuneration_due >= 0),
  remuneration_reglee numeric(12, 2) not null default 0 check (remuneration_reglee >= 0),
  echeance date,
  justificatifs text check (length(coalesce(justificatifs, '')) <= 4000),       -- n° de facture, lien BE+ Cloud, contrat…
  litige text check (length(coalesce(litige, '')) <= 4000),
  reglementee boolean not null default false,             -- transfert, contrat sportif, crédit, assurance, immobilier…
  validation_juridique boolean not null default false,
  territoire text check (length(coalesce(territoire, '')) <= 120),
  notes text check (length(coalesce(notes, '')) <= 4000),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
alter table public.be_intermediations enable row level security;
create sequence if not exists public.be_intermediations_seq;

create or replace function public.be_intermediations_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.ref is null then new.ref := 'BE-I-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.be_intermediations_seq')::text, 4, '0'); end if;
  if new.reglementee and not new.validation_juridique and (new.remuneration_due > 0 or new.mode_remuneration not in ('aucune', 'abonnement')) then
    raise exception 'Opération réglementée : aucune rémunération de BE+ sans validation juridique préalable (cochez-la seulement après avis d''un juriste).';
  end if;
  new.maj_le := now();
  return new;
end $$;
drop trigger if exists be_intermediations_garde on public.be_intermediations;
create trigger be_intermediations_garde before insert or update on public.be_intermediations for each row execute function public.be_intermediations_garde();

drop policy if exists "registre admin" on public.be_intermediations;
create policy "registre admin" on public.be_intermediations for all to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "registre partenaire" on public.be_intermediations;
create policy "registre partenaire" on public.be_intermediations for select to authenticated using (org_id is not null and public.be_org_peut(org_id, 'registre'));
grant select, insert, update, delete on public.be_intermediations to authenticated;
revoke all on public.be_intermediations from anon;

-- ========== 6. BE+ Carrière et POTENTIEL ==========
-- carriere : CV dynamique, expériences, diplômes, compétences, objectifs, disponibilités, candidatures, contacts, partenariats…
-- potentiel : profil sportif DÉCLARÉ par la personne · verifie : champs VÉRIFIÉS (admin ou entraîneur habilité)
-- Les valeurs ESTIMÉES (calculs de Ma trajectoire, analyse vidéo) ne sont jamais stockées comme des faits : elles sont
-- recalculées à l'écran et toujours étiquetées « estimation ».
create table if not exists public.be_carriere (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  activite text check (length(coalesce(activite, '')) <= 40),
  carriere jsonb not null default '{}'::jsonb check (octet_length(carriere::text) <= 400000),
  potentiel jsonb not null default '{}'::jsonb check (octet_length(potentiel::text) <= 200000),
  verifie jsonb not null default '{}'::jsonb check (octet_length(verifie::text) <= 50000),
  visibilite text not null default 'prive' check (visibilite in ('prive', 'recruteurs', 'public')),
  disponible_essais boolean not null default false,
  mineur boolean not null default false,
  tuteur_email text check (length(coalesce(tuteur_email, '')) <= 200),
  accord_parental boolean not null default false,       -- validé par BE+ seulement (jamais par le mineur)
  maj_le timestamptz not null default now()
);
alter table public.be_carriere enable row level security;

create or replace function public.be_carriere_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.est_admin() then new.maj_le := now(); return new; end if;
  if new.user_id is distinct from auth.uid() then raise exception 'Profil d''un autre compte'; end if;
  if tg_op = 'INSERT' then new.verifie := '{}'::jsonb; new.accord_parental := false;
  else new.verifie := old.verifie; new.accord_parental := old.accord_parental;
    if old.mineur and not new.mineur then new.mineur := true; end if;      -- seul BE+ retire la mention mineur
  end if;
  if new.mineur and not new.accord_parental and new.visibilite <> 'prive' then new.visibilite := 'prive'; end if;
  new.maj_le := now();
  return new;
end $$;
drop trigger if exists be_carriere_garde on public.be_carriere;
create trigger be_carriere_garde before insert or update on public.be_carriere for each row execute function public.be_carriere_garde();

-- Un recruteur ou scout habilité peut-il voir ce profil ?
create or replace function public.be_potentiel_visible(c public.be_carriere) returns boolean
language sql stable security definer set search_path = public as $$
  select c.visibilite in ('recruteurs', 'public') and (not c.mineur or c.accord_parental)
    and public.be_module_ouvert('potentiel') and (public.be_a_role('recruteur') or public.be_a_role('scout') or public.be_a_role('agent'));
$$;

drop policy if exists "carriere soi" on public.be_carriere;
create policy "carriere soi" on public.be_carriere for all to authenticated using (user_id = auth.uid() or public.est_admin()) with check (user_id = auth.uid() or public.est_admin());
drop policy if exists "carriere recruteurs" on public.be_carriere;
create policy "carriere recruteurs" on public.be_carriere for select to authenticated using (
  visibilite in ('recruteurs', 'public') and (not mineur or accord_parental) and public.be_module_ouvert('potentiel')
  and (public.be_a_role('recruteur') or public.be_a_role('scout') or public.be_a_role('agent')));
grant select, insert, update, delete on public.be_carriere to authenticated;
revoke all on public.be_carriere from anon;

-- Observations, évaluations et recommandations
--   recommandation : écrite par un entraîneur habilité, visible du joueur
--   observation / evaluation : écrite par un recruteur ou scout habilité, PRIVÉE (auteur + admin), jamais montrée au joueur
create table if not exists public.be_observations (
  id uuid primary key default gen_random_uuid(),
  joueur_id uuid not null references auth.users (id) on delete cascade,
  auteur_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('recommandation', 'observation', 'evaluation')),
  contenu jsonb not null check (octet_length(contenu::text) <= 20000),
  cree_le timestamptz not null default now()
);
alter table public.be_observations enable row level security;
create or replace function public.be_observations_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare c public.be_carriere;
begin
  if public.est_admin() then return new; end if;
  new.auteur_id := auth.uid();
  if new.joueur_id = auth.uid() then raise exception 'On ne s''évalue pas soi-même'; end if;
  select * into c from public.be_carriere where user_id = new.joueur_id;
  if new.type = 'recommandation' then
    if not public.be_a_role('entraineur') then raise exception 'Réservé aux entraîneurs'; end if;
  else
    if c.user_id is null or not public.be_potentiel_visible(c) then raise exception 'Profil non visible pour vous'; end if;
  end if;
  return new;
end $$;
drop trigger if exists be_observations_garde on public.be_observations;
create trigger be_observations_garde before insert on public.be_observations for each row execute function public.be_observations_garde();
drop policy if exists "observations lecture" on public.be_observations;
create policy "observations lecture" on public.be_observations for select to authenticated
  using (public.est_admin() or auteur_id = auth.uid() or (type = 'recommandation' and joueur_id = auth.uid()));
drop policy if exists "observations ajout" on public.be_observations;
create policy "observations ajout" on public.be_observations for insert to authenticated with check (auteur_id = auth.uid() or public.est_admin());
drop policy if exists "observations suppression" on public.be_observations;
create policy "observations suppression" on public.be_observations for delete to authenticated using (auteur_id = auth.uid() or public.est_admin());
grant select, insert, delete on public.be_observations to authenticated;
revoke all on public.be_observations from anon;

-- Statistiques de visibilité : un compteur par jour et par rôle du visiteur, sans identité (pas de surveillance)
create table if not exists public.be_potentiel_vues (
  joueur_id uuid not null references auth.users (id) on delete cascade,
  jour date not null default current_date,
  role text not null,
  vues int not null default 1,
  primary key (joueur_id, jour, role)
);
alter table public.be_potentiel_vues enable row level security;
drop policy if exists "vues soi" on public.be_potentiel_vues;
create policy "vues soi" on public.be_potentiel_vues for select to authenticated using (joueur_id = auth.uid() or public.est_admin());
grant select on public.be_potentiel_vues to authenticated;
revoke all on public.be_potentiel_vues from anon;

-- Liste des profils visibles pour un recruteur habilité (filtres simples ; jamais d'e-mail ni de téléphone)
create or replace function public.be_potentiel_recherche(p_discipline text default null, p_poste text default null, p_dispo boolean default null)
returns table (user_id uuid, activite text, potentiel jsonb, verifie jsonb, disponible_essais boolean, maj_le timestamptz)
language plpgsql volatile security definer set search_path = public as $$
declare r text;
begin
  if not (public.be_a_role('recruteur') or public.be_a_role('scout') or public.be_a_role('agent')) then raise exception 'Réservé aux recruteurs habilités'; end if;
  if not public.be_module_ouvert('potentiel') then raise exception 'POTENTIEL n''est pas encore ouvert'; end if;
  r := case when public.be_a_role('scout') then 'scout' when public.be_a_role('agent') then 'agent' else 'recruteur' end;
  return query select c.user_id, c.activite, c.potentiel, c.verifie, c.disponible_essais, c.maj_le from public.be_carriere c
    where public.be_potentiel_visible(c) and c.user_id <> auth.uid()
      and (p_discipline is null or c.potentiel ->> 'discipline' = p_discipline)
      and (p_poste is null or c.potentiel ->> 'poste' ilike '%' || p_poste || '%')
      and (p_dispo is null or c.disponible_essais = p_dispo)
    order by c.maj_le desc limit 200;
  insert into public.be_potentiel_vues (joueur_id, role)
    select c.user_id, r from public.be_carriere c where public.be_potentiel_visible(c) and c.user_id <> auth.uid()
      and (p_discipline is null or c.potentiel ->> 'discipline' = p_discipline) limit 200
    on conflict (joueur_id, jour, role) do update set vues = public.be_potentiel_vues.vues + 1;
end $$;

-- ========== 7. Journal des actions sensibles ==========
create table if not exists public.be_journal (
  id bigint generated always as identity primary key,
  quand timestamptz not null default now(),
  user_id uuid,
  action text not null,
  objet text,
  details jsonb
);
alter table public.be_journal enable row level security;
drop policy if exists "journal admin" on public.be_journal;
create policy "journal admin" on public.be_journal for select to authenticated using (public.est_admin());
grant select on public.be_journal to authenticated;
revoke all on public.be_journal from anon;

create or replace function public.be_journaliser() returns trigger
language plpgsql security definer set search_path = public as $$
declare o jsonb; n jsonb;
begin
  o := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  n := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  -- jamais le contenu des profils dans le journal : seulement ce qui a changé de statut
  if tg_table_name = 'be_carriere' then
    o := o - 'carriere' - 'potentiel' - 'tuteur_email'; n := n - 'carriere' - 'potentiel' - 'tuteur_email';
    if tg_op = 'UPDATE' and o = n then return new; end if;
  end if;
  insert into public.be_journal (user_id, action, objet, details) values (auth.uid(), tg_table_name || '.' || lower(tg_op),
    coalesce(n ->> 'id', o ->> 'id', n ->> 'user_id', o ->> 'user_id', n ->> 'org_id', o ->> 'org_id'), jsonb_build_object('avant', o, 'apres', n));
  return coalesce(new, old);
end $$;
drop trigger if exists be_journal_modules on public.be_modules;
create trigger be_journal_modules after insert or update or delete on public.be_modules for each row execute function public.be_journaliser();
drop trigger if exists be_journal_roles on public.be_roles;
create trigger be_journal_roles after insert or update or delete on public.be_roles for each row execute function public.be_journaliser();
drop trigger if exists be_journal_orgm on public.be_org_membres;
create trigger be_journal_orgm after insert or update or delete on public.be_org_membres for each row execute function public.be_journaliser();
drop trigger if exists be_journal_cond on public.be_org_conditions;
create trigger be_journal_cond after insert or update or delete on public.be_org_conditions for each row execute function public.be_journaliser();
drop trigger if exists be_journal_registre on public.be_intermediations;
create trigger be_journal_registre after insert or update or delete on public.be_intermediations for each row execute function public.be_journaliser();
drop trigger if exists be_journal_carriere on public.be_carriere;
create trigger be_journal_carriere after update on public.be_carriere for each row execute function public.be_journaliser();

-- ========== 8. Tableau de bord de l'admin ==========
create or replace function public.be_eco_chiffres() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return jsonb_build_object(
    'comptes', (select count(*) from auth.users),
    'actifs_30j', (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'roles', (select coalesce(jsonb_object_agg(role, n), '{}'::jsonb) from (select role, count(*) n from public.be_roles where statut = 'actif' group by role) x),
    'roles_en_attente', (select count(*) from public.be_roles where statut = 'demande'),
    'organisations', (select count(*) from public.be_organisations where statut in ('pilote', 'actif')),
    'carrieres', (select count(*) from public.be_carriere),
    'potentiel_visibles', (select count(*) from public.be_carriere where visibilite <> 'prive'),
    'sondages_ouverts', (select count(*) from public.be_sondages where statut = 'ouvert'),
    'reponses', (select count(*) from public.be_sondage_reponses),
    'liste_attente', (select count(*) from public.be_sondage_reponses where liste_attente),
    'lettres', (select count(*) from public.be_sondage_reponses where lettre_intention),
    'intermediations', (select count(*) from public.be_intermediations where etat <> 'archivee'),
    'montant_genere', (select coalesce(sum(montant_genere), 0) from public.be_intermediations where etat in ('conclue', 'realisee')),
    'remuneration_due', (select coalesce(sum(remuneration_due), 0) from public.be_intermediations where etat in ('conclue', 'realisee')),
    'remuneration_reglee', (select coalesce(sum(remuneration_reglee), 0) from public.be_intermediations),
    'par_partenaire', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select coalesce(g.nom, 'Sans partenaire') nom, count(*) n, sum(i.montant_genere) montant, sum(i.remuneration_due) du
      from public.be_intermediations i left join public.be_organisations g on g.id = i.org_id where i.etat <> 'archivee' group by 1 order by 3 desc nulls last) x),
    'par_territoire', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select coalesce(nullif(territoire, ''), 'Non précisé') territoire, count(*) n, sum(remuneration_due) du
      from public.be_intermediations where etat <> 'archivee' group by 1 order by 2 desc) x)
  );
end $$;

-- ========== 9. Droits d'exécution ==========
do $$ declare f text; begin
  foreach f in array array['be_module_ouvert(text)', 'be_a_role(text)', 'be_mes_roles()', 'be_admin_roles()', 'be_admin_donner_role(text, text, text, timestamptz)',
    'be_org_membre(uuid)', 'be_org_peut(uuid, text)', 'be_org_collaborateur(uuid, text, text[], boolean)', 'be_mes_organisations()',
    'be_sondage_resultats(uuid)', 'be_potentiel_visible(public.be_carriere)', 'be_potentiel_recherche(text, text, boolean)', 'be_eco_chiffres()'] loop
    execute 'revoke all on function public.' || f || ' from public';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
grant execute on function public.be_module_ouvert(text) to anon;
