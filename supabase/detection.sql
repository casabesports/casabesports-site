-- ================================================================
-- BE+ DÉTECTION : recrutement sportif physique et à distance (décembre 2026)
--   Avant  : événements, inscriptions, critères, catégories/postes/niveaux, profils POTENTIEL des inscrits, présélection,
--            groupes, compositions proposées par les scouts, numéros, horaires et rotations, convocations, causerie
--   Pendant: lien du direct ou du différé (recruteurs autorisés seulement), identification par numéro, notes privées,
--            évaluations par critère, annotations horodatées, statistiques, comparaison des observations partagées
--   Après  : listes privées (retenus, surveillance), demandes (infos, entretien, essai, discussion), rapports,
--            décisions publiées (le joueur voit le résultat, jamais les observations), discussion privée sur accord
--
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller tout ce fichier › Run. Le script peut être relancé sans risque.
-- À lancer APRÈS supabase/administration.sql et supabase/ecosysteme.sql (il utilise est_admin(), be_a_role(),
-- be_module_ouvert(), be_carriere et be_journal). Facultatif : supabase/discussions.sql (discussion privée après accord).
--
-- Règles tenues par la base (pas seulement par le site) :
--   • le module « detection » suit l'état réglé dans Écosystème BE+ › Modules (projet = administrateur seul) ;
--   • seuls l'administrateur et les comptes habilités (recruteur, scout, institution, partenaire, gestionnaire de projet)
--     créent un événement ; seuls des recruteurs, scouts ou agents VÉRIFIÉS entrent dans le staff d'un événement ;
--   • les notes, évaluations, présélections et rapports ne sont JAMAIS lisibles par le joueur ;
--   • un mineur ne peut être ni convoqué, ni retenu, ni évalué, ni contacté sans accord parental (donné par le parent
--     depuis son compte BE+, ou validé par l'organisateur sur pièce) ; une demande faite à un mineur ne peut être acceptée
--     que par son parent ; une discussion avec un mineur inclut toujours son parent ; l'administrateur supervise tout ;
--   • anti-sollicitation : 20 demandes par jour et par recruteur au plus, une seule demande en attente par type et
--     par joueur, blocage d'un recruteur par le joueur, signalement à l'administrateur ;
--   • le contact du parent n'est visible que du joueur, du parent et de l'organisateur (jamais des scouts) ;
--   • aucune donnée n'est gardée sans fin : be_det_purger() efface les événements terminés depuis 24 mois.
-- ================================================================

do $$ begin
  if to_regprocedure('public.est_admin()') is null then raise exception 'Lancez d''abord supabase/administration.sql (fonction est_admin absente).'; end if;
  if to_regprocedure('public.be_a_role(text)') is null or to_regclass('public.be_carriere') is null then
    raise exception 'Lancez d''abord supabase/ecosysteme.sql (socle de l''écosystème BE+).';
  end if;
end $$;

-- ========== 1. Les tables ==========
create table if not exists public.be_det_evenements (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (length(trim(titre)) between 3 and 120),
  discipline text not null default 'Football' check (length(discipline) <= 40),
  format text not null default 'physique' check (format in ('physique', 'distance', 'mixte')),
  lieu text check (length(coalesce(lieu, '')) <= 200),
  debut timestamptz,
  fin timestamptz,
  inscription_fin timestamptz,
  categories text[] not null default '{}' check (cardinality(categories) <= 30),
  postes text[] not null default '{}' check (cardinality(postes) <= 40),
  niveaux text[] not null default '{}' check (cardinality(niveaux) <= 30),
  criteres jsonb not null default '[{"k":"technique","l":"Technique"},{"k":"physique","l":"Physique"},{"k":"tactique","l":"Intelligence de jeu"},{"k":"mental","l":"Mental et attitude"},{"k":"potentiel","l":"Marge de progression"}]'::jsonb
    check (jsonb_typeof(criteres) = 'array' and jsonb_array_length(criteres) <= 12),
  selection text check (length(coalesce(selection, '')) <= 2000),      -- critères de sélection lisibles par les candidats
  description text check (length(coalesce(description, '')) <= 4000),
  places int check (places is null or places between 1 and 5000),
  age_min int check (age_min is null or age_min between 5 and 60),
  age_max int check (age_max is null or age_max between 5 and 80),
  tarif text check (length(coalesce(tarif, '')) <= 120),               -- indicatif : aucun paiement n'est déclenché ici
  image text check (image is null or image ~ '^https://'),             -- affiche : reprise dans les notifications
  statut text not null default 'brouillon' check (statut in ('brouillon', 'inscriptions', 'preselection', 'en_cours', 'termine', 'archive')),
  liste boolean not null default true,                                 -- listé pour les sportifs (sinon : sur invitation)
  org_id uuid,
  cree_par uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
-- Organisation partenaire facultative (CCCIBW, club, ligue…) : lien posé seulement si la table existe
do $$ begin
  if to_regclass('public.be_organisations') is not null and not exists (select 1 from pg_constraint where conname = 'be_det_evenements_org_fk') then
    alter table public.be_det_evenements add constraint be_det_evenements_org_fk foreign key (org_id) references public.be_organisations (id) on delete set null;
  end if;
end $$;
create index if not exists be_det_evenements_statut on public.be_det_evenements (statut, debut);

create table if not exists public.be_det_staff (
  event_id uuid not null references public.be_det_evenements (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'scout' check (role in ('organisateur', 'scout', 'recruteur', 'observateur')),
  acces_distance boolean not null default true,     -- voit le direct et le différé
  structure text check (length(coalesce(structure, '')) <= 120),
  ajoute_le timestamptz not null default now(),
  primary key (event_id, user_id)
);
create index if not exists be_det_staff_user on public.be_det_staff (user_id);

-- Coulisses : ce que seul le staff voit (liens vidéo privés, consignes), plus la causerie et les horaires
-- (montrés aux convoqués par be_det_ma_convocation)
create table if not exists public.be_det_coulisses (
  event_id uuid primary key references public.be_det_evenements (id) on delete cascade,
  direct_url text check (direct_url is null or direct_url ~ '^https://'),
  replay_url text check (replay_url is null or replay_url ~ '^https://'),
  causerie jsonb not null default '{}'::jsonb check (octet_length(causerie::text) <= 20000),   -- { texte, audio, video }
  horaires jsonb not null default '[]'::jsonb check (jsonb_typeof(horaires) = 'array' and octet_length(horaires::text) <= 30000),
  consignes text check (length(coalesce(consignes, '')) <= 4000),
  maj_le timestamptz not null default now()
);

create table if not exists public.be_det_groupes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.be_det_evenements (id) on delete cascade,
  nom text not null check (length(trim(nom)) between 1 and 60),
  couleur text check (couleur is null or couleur ~ '^#[0-9a-fA-F]{6}$'),
  creneau text check (length(coalesce(creneau, '')) <= 80),
  terrain text check (length(coalesce(terrain, '')) <= 80),
  ordre int not null default 0
);
create index if not exists be_det_groupes_event on public.be_det_groupes (event_id, ordre);

create table if not exists public.be_det_inscriptions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.be_det_evenements (id) on delete cascade,
  joueur_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nom text not null check (length(trim(nom)) between 2 and 80),         -- nom affiché au staff (identification)
  poste text check (length(coalesce(poste, '')) <= 60),
  categorie text check (length(coalesce(categorie, '')) <= 60),
  niveau text check (length(coalesce(niveau, '')) <= 60),
  club text check (length(coalesce(club, '')) <= 120),
  ne_le date,
  mineur boolean not null default false,                                -- calculé par la base à partir de la date de naissance
  tuteur_user_id uuid references auth.users (id) on delete set null,     -- compte BE+ du parent (retrouvé par son e-mail)
  accord_parental boolean not null default false,
  accord_par uuid references auth.users (id) on delete set null,
  accord_le timestamptz,
  consentement_donnees boolean not null check (consentement_donnees),     -- partage du dossier et du profil POTENTIEL avec le staff
  consentement_image boolean not null default false,                      -- filmé, diffusé au staff, extraits
  video_url text check (video_url is null or video_url ~ '^https://'),
  motivation text check (length(coalesce(motivation, '')) <= 2000),
  disponibilites text check (length(coalesce(disponibilites, '')) <= 600),
  statut text not null default 'inscrit' check (statut in ('inscrit', 'convoque', 'liste_attente', 'retenu', 'non_retenu', 'retire')),
  numero text check (length(coalesce(numero, '')) <= 4),
  groupe_id uuid references public.be_det_groupes (id) on delete set null,
  message text check (length(coalesce(message, '')) <= 1500),           -- message de l'organisateur, lu par le joueur
  publie_le timestamptz,
  cree_le timestamptz not null default now(),
  unique (event_id, joueur_id)
);
create index if not exists be_det_inscriptions_joueur on public.be_det_inscriptions (joueur_id);
create index if not exists be_det_inscriptions_tuteur on public.be_det_inscriptions (tuteur_user_id);

-- Contact du parent : joueur, parent et organisateur seulement
create table if not exists public.be_det_tuteurs (
  inscription_id uuid primary key references public.be_det_inscriptions (id) on delete cascade,
  nom text not null check (length(trim(nom)) between 2 and 80),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  tel text check (length(coalesce(tel, '')) <= 30),
  lien text check (length(coalesce(lien, '')) <= 30)                  -- mère, père, tuteur légal…
);

-- Présélection et décision : staff seulement, jamais le joueur
create table if not exists public.be_det_tri (
  inscription_id uuid primary key references public.be_det_inscriptions (id) on delete cascade,
  event_id uuid not null references public.be_det_evenements (id) on delete cascade,
  presel text not null default 'a_voir' check (presel in ('a_voir', 'oui', 'peut_etre', 'non')),
  decision text not null default '' check (decision in ('', 'retenu', 'non_retenu', 'liste_attente')),
  note text check (length(coalesce(note, '')) <= 1000),
  maj_par uuid default auth.uid(),
  maj_le timestamptz not null default now()
);

create table if not exists public.be_det_compos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.be_det_evenements (id) on delete cascade,
  groupe_id uuid references public.be_det_groupes (id) on delete set null,
  auteur_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nom text not null default 'Composition' check (length(nom) between 1 and 80),
  schema jsonb not null default '{}'::jsonb check (octet_length(schema::text) <= 200000),
  rotation text check (length(coalesce(rotation, '')) <= 200),
  etat text not null default 'brouillon' check (etat in ('brouillon', 'proposee', 'validee')),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
create index if not exists be_det_compos_event on public.be_det_compos (event_id);

-- Notes, évaluations, annotations vidéo, statistiques, rapports intermédiaires
--   privées par défaut (auteur + administrateur) ; « partage » = visibles des autres membres du staff pour comparer
create table if not exists public.be_det_notes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.be_det_evenements (id) on delete cascade,
  inscription_id uuid references public.be_det_inscriptions (id) on delete cascade,
  auteur_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('note', 'evaluation', 'annotation', 'stat', 'rapport')),
  contenu jsonb not null check (octet_length(contenu::text) <= 20000),
  partage boolean not null default false,
  cree_le timestamptz not null default now()
);
create index if not exists be_det_notes_event on public.be_det_notes (event_id, inscription_id);

-- Listes privées de chaque recruteur
create table if not exists public.be_det_listes (
  id uuid primary key default gen_random_uuid(),
  recruteur_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  joueur_id uuid not null references auth.users (id) on delete cascade,
  event_id uuid references public.be_det_evenements (id) on delete set null,
  liste text not null check (liste in ('retenus', 'surveillance')),
  nom text check (length(coalesce(nom, '')) <= 80),
  note text check (length(coalesce(note, '')) <= 2000),
  suivi jsonb not null default '[]'::jsonb check (jsonb_typeof(suivi) = 'array' and octet_length(suivi::text) <= 30000),   -- historique daté
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now(),
  unique (recruteur_id, joueur_id, liste)
);

-- Demandes du recruteur au joueur (et à son parent s'il est mineur)
create table if not exists public.be_det_demandes (
  id uuid primary key default gen_random_uuid(),
  recruteur_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recruteur_nom text check (length(coalesce(recruteur_nom, '')) <= 120),
  joueur_id uuid not null references auth.users (id) on delete cascade,
  joueur_nom text check (length(coalesce(joueur_nom, '')) <= 80),
  event_id uuid references public.be_det_evenements (id) on delete set null,
  type text not null check (type in ('infos', 'entretien', 'essai', 'discussion')),
  message text not null check (length(trim(message)) between 5 and 1500),
  propose_le timestamptz,
  lieu text check (length(coalesce(lieu, '')) <= 300),                 -- adresse ou lien de visio
  statut text not null default 'envoyee' check (statut in ('envoyee', 'acceptee', 'refusee', 'annulee', 'signalee')),
  reponse text check (length(coalesce(reponse, '')) <= 1500),
  mineur boolean not null default false,
  tuteur_user_id uuid references auth.users (id) on delete set null,
  groupe_id uuid,                                                       -- discussion ouverte après accord
  cree_le timestamptz not null default now(),
  repondu_le timestamptz
);
alter table public.be_det_demandes add column if not exists joueur_nom text check (length(coalesce(joueur_nom, '')) <= 80);
create index if not exists be_det_demandes_joueur on public.be_det_demandes (joueur_id, statut);
create index if not exists be_det_demandes_recruteur on public.be_det_demandes (recruteur_id, cree_le desc);

create table if not exists public.be_det_blocages (
  joueur_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recruteur_id uuid not null references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (joueur_id, recruteur_id)
);

create table if not exists public.be_det_rapports (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  event_id uuid references public.be_det_evenements (id) on delete set null,
  titre text not null check (length(trim(titre)) between 2 and 120),
  contenu jsonb not null default '{}'::jsonb check (octet_length(contenu::text) <= 100000),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);

-- Avis reçus par le joueur et son parent (convocation, résultat, demande) : écrits seulement par les fonctions ci-dessous
create table if not exists public.be_det_avis (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  event_id uuid references public.be_det_evenements (id) on delete cascade,
  titre text not null check (length(titre) <= 120),
  texte text check (length(coalesce(texte, '')) <= 1500),
  image text check (image is null or image ~ '^https://'),
  par uuid references auth.users (id) on delete set null,
  pousse boolean not null default false,       -- notification push déjà envoyée
  lu boolean not null default false,
  cree_le timestamptz not null default now()
);
create index if not exists be_det_avis_user on public.be_det_avis (user_id, cree_le desc);

do $$ declare t text; begin
  foreach t in array array['be_det_evenements', 'be_det_staff', 'be_det_coulisses', 'be_det_groupes', 'be_det_inscriptions', 'be_det_tuteurs', 'be_det_tri',
    'be_det_compos', 'be_det_notes', 'be_det_listes', 'be_det_demandes', 'be_det_blocages', 'be_det_rapports', 'be_det_avis'] loop
    execute 'alter table public.' || t || ' enable row level security';
    execute 'revoke all on public.' || t || ' from anon';
  end loop;
end $$;

-- ========== 2. Les vérifications (security definer : pas de boucle entre les règles) ==========
-- Un compte a-t-il un de ces rôles actifs ? (pour vérifier un AUTRE compte que soi : staff ajouté par l'organisateur)
create or replace function public.be_det_role_de(u uuid, roles text[]) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if exists (select 1 from public.be_roles r where r.user_id = u and r.role = any (roles) and r.statut = 'actif' and (r.expire_le is null or r.expire_le > now())) then return true; end if;
  if 'recruteur' = any (roles) and to_regclass('public.cloud_comptes') is not null then
    return exists (select 1 from public.cloud_comptes c where c.user_id = u and c.recruteur_verifie);
  end if;
  return false;
end $$;

-- Module ouvert à la personne connectée ?
create or replace function public.be_det_ouvert() returns boolean
language sql stable security definer set search_path = public as $$ select public.be_module_ouvert('detection'); $$;

-- Membre du staff (ou créateur, ou administrateur) ?
create or replace function public.be_det_staff_de(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (public.est_admin()
    or (public.be_det_ouvert() and (exists (select 1 from public.be_det_evenements v where v.id = e and v.cree_par = auth.uid())
      or exists (select 1 from public.be_det_staff s where s.event_id = e and s.user_id = auth.uid()))));
$$;
-- Organisateur (créateur, staff « organisateur », ou administrateur) ?
create or replace function public.be_det_organise(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (public.est_admin()
    or (public.be_det_ouvert() and (exists (select 1 from public.be_det_evenements v where v.id = e and v.cree_par = auth.uid())
      or exists (select 1 from public.be_det_staff s where s.event_id = e and s.user_id = auth.uid() and s.role = 'organisateur'))));
$$;
-- Peut créer un événement ?
create or replace function public.be_det_peut_creer() returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or (public.be_det_ouvert() and (public.be_a_role('recruteur') or public.be_a_role('scout')
    or public.be_a_role('institution') or public.be_a_role('partenaire') or public.be_a_role('gestionnaire_projet')));
$$;
-- Recruteur, scout ou agent habilité (ou administrateur) ?
create or replace function public.be_det_recruteur() returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or (public.be_det_ouvert() and (public.be_a_role('recruteur') or public.be_a_role('scout') or public.be_a_role('agent')));
$$;
-- Le joueur est-il mineur ? A-t-il un accord parental ? Qui est son parent ? (dernière inscription connue, ou profil Carrière)
create or replace function public.be_det_protection(j uuid) returns table (mineur boolean, accord boolean, tuteur uuid)
language sql stable security definer set search_path = public as $$
  select coalesce(i.mineur, c.mineur, false),
    case when coalesce(i.mineur, c.mineur, false) then coalesce(i.accord_parental, false) or coalesce(c.accord_parental, false) else true end,
    i.tuteur_user_id
  from (select 1) x
  left join lateral (select * from public.be_det_inscriptions z where z.joueur_id = j order by z.mineur desc, z.cree_le desc limit 1) i on true
  left join public.be_carriere c on c.user_id = j;
$$;
-- Le recruteur connecté peut-il suivre ce joueur ? (inscrit à un événement dont il est staff, ou POTENTIEL visible)
create or replace function public.be_det_suivi_possible(j uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or (public.be_det_recruteur() and (
    exists (select 1 from public.be_det_inscriptions i where i.joueur_id = j and i.statut <> 'retire' and public.be_det_staff_de(i.event_id))
    or exists (select 1 from public.be_carriere c where c.user_id = j and public.be_potentiel_visible(c))));
$$;

-- Journal des actions sensibles (dans be_journal de l'écosystème), sans le contenu des dossiers
create or replace function public.be_det_journal(p_action text, p_objet text, p_details jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.be_journal (user_id, action, objet, details) values (auth.uid(), p_action, p_objet, p_details);
$$;
revoke all on function public.be_det_journal(text, text, jsonb) from public, anon, authenticated;

-- ========== 3. Gardes (triggers) ==========
create or replace function public.be_det_evenement_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not public.est_admin() then new.cree_par := auth.uid(); end if;
    if new.org_id is not null and not public.est_admin() and to_regprocedure('public.be_org_membre(uuid)') is not null then
      if not public.be_org_membre(new.org_id) then new.org_id := null; end if;
    end if;
  else
    if not public.est_admin() then new.cree_par := old.cree_par; new.org_id := old.org_id; end if;
  end if;
  if new.age_min is not null and new.age_max is not null and new.age_min > new.age_max then raise exception 'Âge minimum supérieur à l''âge maximum'; end if;
  new.maj_le := now();
  return new;
end $$;
drop trigger if exists be_det_evenement_garde on public.be_det_evenements;
create trigger be_det_evenement_garde before insert or update on public.be_det_evenements for each row execute function public.be_det_evenement_garde();

create or replace function public.be_det_evenement_apres() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.be_det_staff (event_id, user_id, role) values (new.id, new.cree_par, 'organisateur') on conflict do nothing;
  insert into public.be_det_coulisses (event_id) values (new.id) on conflict do nothing;
  perform public.be_det_journal('detection.evenement.cree', new.id::text, jsonb_build_object('titre', new.titre, 'format', new.format));
  return new;
end $$;
drop trigger if exists be_det_evenement_apres on public.be_det_evenements;
create trigger be_det_evenement_apres after insert on public.be_det_evenements for each row execute function public.be_det_evenement_apres();

-- Staff : seuls des recruteurs, scouts ou agents vérifiés (ou l'administrateur, ou le créateur lui-même)
create or replace function public.be_det_staff_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare cree uuid;
begin
  if tg_op = 'DELETE' then
    select cree_par into cree from public.be_det_evenements where id = old.event_id;
    if old.user_id = cree and not public.est_admin() then raise exception 'Le créateur de l''événement reste dans le staff'; end if;
    perform public.be_det_journal('detection.staff.retire', old.event_id::text, jsonb_build_object('user_id', old.user_id));
    return old;
  end if;
  select cree_par into cree from public.be_det_evenements where id = new.event_id;
  if exists (select 1 from public.be_det_inscriptions i where i.event_id = new.event_id and i.joueur_id = new.user_id) then
    raise exception 'Cette personne est candidate à cet événement : elle ne peut pas faire partie du staff';
  end if;
  if new.user_id <> cree and not public.be_det_role_de(new.user_id, array['recruteur', 'scout', 'agent'])
     and not exists (select 1 from public.be_roles r where r.user_id = new.user_id and r.role = 'testeur' and r.statut = 'actif') then
    -- l'administrateur peut ajouter quelqu'un sans rôle (ex. entraîneur invité), mais seulement comme observateur
    if public.est_admin() then new.role := 'observateur';
    else raise exception 'Ce compte n''est pas un recruteur, scout ou agent vérifié par BE+. Demandez-lui de faire vérifier son rôle dans Mon espace.'; end if;
  end if;
  perform public.be_det_journal('detection.staff.' || lower(tg_op), new.event_id::text, jsonb_build_object('user_id', new.user_id, 'role', new.role, 'distance', new.acces_distance));
  return new;
end $$;
drop trigger if exists be_det_staff_garde on public.be_det_staff;
create trigger be_det_staff_garde before insert or update or delete on public.be_det_staff for each row execute function public.be_det_staff_garde();

-- Inscriptions : ce que chacun a le droit de changer
create or replace function public.be_det_inscription_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare v public.be_det_evenements; organisateur boolean; staff boolean;
begin
  select * into v from public.be_det_evenements where id = new.event_id;
  if v.id is null then raise exception 'Événement introuvable'; end if;
  organisateur := public.be_det_organise(new.event_id);
  staff := public.be_det_staff_de(new.event_id);

  if tg_op = 'INSERT' then
    if not public.est_admin() then
      if not public.be_det_ouvert() then raise exception 'BE+ Détection n''est pas encore ouvert'; end if;
      new.joueur_id := auth.uid();
      if v.statut <> 'inscriptions' then raise exception 'Les inscriptions ne sont pas ouvertes pour cet événement'; end if;
      if v.inscription_fin is not null and v.inscription_fin < now() then raise exception 'Les inscriptions sont closes'; end if;
    end if;
    new.statut := 'inscrit'; new.numero := null; new.groupe_id := null; new.message := null; new.publie_le := null;
    new.accord_parental := false; new.accord_par := null; new.accord_le := null; new.tuteur_user_id := null;
    if v.places is not null and (select count(*) from public.be_det_inscriptions i where i.event_id = v.id and i.statut <> 'retire') >= v.places * 3 then
      raise exception 'Cet événement a atteint son nombre maximum de candidatures';
    end if;
  else
    -- mise à jour interne (parent relié par son e-mail, voir be_det_tuteur_garde et be_det_moi)
    if coalesce(current_setting('be_det.interne', true), '') = '1' then return new; end if;
    -- champs que personne ne change après coup
    new.event_id := old.event_id; new.joueur_id := old.joueur_id; new.cree_le := old.cree_le;
    if auth.uid() = old.joueur_id and not staff then
      -- le joueur complète son dossier ; il peut se retirer, rien d'autre
      new.statut := case when new.statut = 'retire' then 'retire' else old.statut end;
      new.numero := old.numero; new.groupe_id := old.groupe_id; new.message := old.message; new.publie_le := old.publie_le;
      new.accord_parental := old.accord_parental; new.accord_par := old.accord_par; new.accord_le := old.accord_le;
      new.tuteur_user_id := old.tuteur_user_id;
      if old.mineur then new.ne_le := old.ne_le; end if;            -- un mineur ne peut pas se « vieillir »
    elsif auth.uid() = old.tuteur_user_id and not staff then
      -- le parent donne (ou retire) son accord, rien d'autre
      new := public.be_det_accord_parent(old, new.accord_parental);
    elsif staff then
      -- le staff organise ; il ne réécrit pas le dossier du joueur
      new.nom := old.nom; new.ne_le := old.ne_le; new.consentement_donnees := old.consentement_donnees; new.consentement_image := old.consentement_image;
      new.video_url := old.video_url; new.motivation := old.motivation; new.disponibilites := old.disponibilites; new.club := old.club;
      new.tuteur_user_id := old.tuteur_user_id;
      if not organisateur then new.statut := old.statut; new.message := old.message; new.publie_le := old.publie_le; new.accord_parental := old.accord_parental; end if;
      if new.accord_parental is distinct from old.accord_parental then
        new.accord_par := auth.uid(); new.accord_le := case when new.accord_parental then now() end;
      else new.accord_par := old.accord_par; new.accord_le := old.accord_le; end if;
    elsif not public.est_admin() then
      raise exception 'Inscription d''un autre compte';
    end if;
  end if;

  -- âge calculé par la base (à la date de l'événement)
  if new.ne_le is not null then
    new.mineur := new.ne_le > (coalesce(v.debut, now()) - interval '18 years')::date;
  elsif tg_op = 'INSERT' then new.mineur := false; end if;
  if tg_op = 'INSERT' and v.age_min is not null and new.ne_le is not null and new.ne_le > (coalesce(v.debut, now()) - make_interval(years => v.age_min))::date then
    raise exception 'Cet événement est ouvert à partir de % ans', v.age_min;
  end if;
  if tg_op = 'INSERT' and v.age_max is not null and new.ne_le is not null and new.ne_le <= (coalesce(v.debut, now()) - make_interval(years => v.age_max + 1))::date then
    raise exception 'Cet événement est ouvert jusqu''à % ans', v.age_max;
  end if;
  if tg_op = 'INSERT' and new.ne_le is null and (v.age_min is not null or v.age_max is not null) then raise exception 'Indiquez votre date de naissance'; end if;
  if not new.mineur then new.accord_parental := false; end if;
  -- protection des mineurs : ni convocation, ni sélection sans accord parental
  if new.mineur and not new.accord_parental and new.statut in ('convoque', 'retenu', 'liste_attente') then
    raise exception 'Accord parental manquant pour % : impossible de le convoquer ou de le retenir', new.nom;
  end if;
  return new;
end $$;
-- Petit outil : copie de l'ancienne ligne avec seulement l'accord parental changé (utilisé quand le parent répond)
create or replace function public.be_det_accord_parent(o public.be_det_inscriptions, accord boolean) returns public.be_det_inscriptions
language plpgsql security definer set search_path = public as $$
begin
  if accord is distinct from o.accord_parental then
    o.accord_parental := coalesce(accord, false); o.accord_par := auth.uid(); o.accord_le := case when accord then now() end;
    if not o.accord_parental and o.statut in ('convoque', 'retenu', 'liste_attente') then o.statut := 'inscrit'; end if;
  end if;
  return o;
end $$;
revoke all on function public.be_det_accord_parent(public.be_det_inscriptions, boolean) from public, anon, authenticated;
drop trigger if exists be_det_inscription_garde on public.be_det_inscriptions;
create trigger be_det_inscription_garde before insert or update on public.be_det_inscriptions for each row execute function public.be_det_inscription_garde();

create or replace function public.be_det_inscription_apres() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.be_det_tri (inscription_id, event_id) values (new.id, new.event_id) on conflict do nothing;
  elsif new.statut is distinct from old.statut or new.accord_parental is distinct from old.accord_parental then
    perform public.be_det_journal('detection.inscription.maj', new.id::text, jsonb_build_object('event', new.event_id, 'statut', jsonb_build_array(old.statut, new.statut),
      'accord_parental', jsonb_build_array(old.accord_parental, new.accord_parental), 'mineur', new.mineur));
  end if;
  return new;
end $$;
drop trigger if exists be_det_inscription_apres on public.be_det_inscriptions;
create trigger be_det_inscription_apres after insert or update on public.be_det_inscriptions for each row execute function public.be_det_inscription_apres();

-- Contact du parent : saisi par le joueur ; le compte BE+ du parent est retrouvé par son e-mail
create or replace function public.be_det_tuteur_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare i public.be_det_inscriptions; u uuid;
begin
  select * into i from public.be_det_inscriptions where id = new.inscription_id;
  if i.id is null then raise exception 'Inscription introuvable'; end if;
  if i.joueur_id <> auth.uid() and not public.be_det_organise(i.event_id) then raise exception 'Seul le joueur ou l''organisateur renseigne le parent'; end if;
  new.email := lower(trim(new.email));
  select id into u from auth.users where lower(email) = new.email limit 1;
  if u = i.joueur_id then raise exception 'Indiquez l''adresse e-mail de votre parent, pas la vôtre'; end if;
  -- changer de parent annule l'accord déjà donné
  perform set_config('be_det.interne', '1', true);
  update public.be_det_inscriptions set tuteur_user_id = u,
    accord_parental = case when tuteur_user_id is distinct from u then false else accord_parental end,
    statut = case when tuteur_user_id is distinct from u and statut in ('convoque', 'retenu', 'liste_attente') then 'inscrit' else statut end
  where id = i.id;
  perform set_config('be_det.interne', '', true);
  return new;
end $$;
drop trigger if exists be_det_tuteur_garde on public.be_det_tuteurs;
create trigger be_det_tuteur_garde before insert or update on public.be_det_tuteurs for each row execute function public.be_det_tuteur_garde();

create or replace function public.be_det_tri_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select event_id into new.event_id from public.be_det_inscriptions where id = new.inscription_id;
  new.maj_par := auth.uid(); new.maj_le := now();
  return new;
end $$;
drop trigger if exists be_det_tri_garde on public.be_det_tri;
create trigger be_det_tri_garde before insert or update on public.be_det_tri for each row execute function public.be_det_tri_garde();

create or replace function public.be_det_compo_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.auteur_id := auth.uid();
  else new.auteur_id := old.auteur_id; new.event_id := old.event_id; end if;
  if new.etat = 'validee' and (tg_op = 'INSERT' or old.etat <> 'validee') and not public.be_det_organise(new.event_id) then
    raise exception 'Seul l''organisateur valide une composition';
  end if;
  if tg_op = 'UPDATE' and old.auteur_id <> auth.uid() and not public.be_det_organise(new.event_id) then raise exception 'Composition d''un autre scout'; end if;
  new.maj_le := now();
  return new;
end $$;
drop trigger if exists be_det_compo_garde on public.be_det_compos;
create trigger be_det_compo_garde before insert or update on public.be_det_compos for each row execute function public.be_det_compo_garde();

create or replace function public.be_det_note_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare i public.be_det_inscriptions;
begin
  if tg_op = 'UPDATE' then new.auteur_id := old.auteur_id; new.event_id := old.event_id; new.inscription_id := old.inscription_id; new.type := old.type; return new; end if;
  new.auteur_id := auth.uid();
  if new.inscription_id is not null then
    select * into i from public.be_det_inscriptions where id = new.inscription_id;
    if i.id is null or i.event_id <> new.event_id then raise exception 'Ce joueur n''est pas inscrit à cet événement'; end if;
    if i.joueur_id = auth.uid() then raise exception 'On ne s''évalue pas soi-même'; end if;
    if i.mineur and not i.accord_parental then raise exception 'Accord parental manquant : pas d''observation enregistrée pour ce joueur'; end if;
  elsif new.type <> 'rapport' then raise exception 'Choisissez un joueur';
  end if;
  return new;
end $$;
drop trigger if exists be_det_note_garde on public.be_det_notes;
create trigger be_det_note_garde before insert or update on public.be_det_notes for each row execute function public.be_det_note_garde();

create or replace function public.be_det_liste_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.recruteur_id := auth.uid();
    if not public.be_det_suivi_possible(new.joueur_id) then raise exception 'Ce profil n''est pas visible pour vous'; end if;
  else new.recruteur_id := old.recruteur_id; new.joueur_id := old.joueur_id; end if;
  new.maj_le := now();
  return new;
end $$;
drop trigger if exists be_det_liste_garde on public.be_det_listes;
create trigger be_det_liste_garde before insert or update on public.be_det_listes for each row execute function public.be_det_liste_garde();

-- Demandes : anti-sollicitation et protection des mineurs
create or replace function public.be_det_demande_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record; moi uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    new.recruteur_id := moi; new.statut := 'envoyee'; new.reponse := null; new.repondu_le := null; new.groupe_id := null;
    if not public.be_det_suivi_possible(new.joueur_id) then raise exception 'Ce profil n''est pas visible pour vous'; end if;
    if new.joueur_id = moi then raise exception 'Demande à soi-même'; end if;
    if exists (select 1 from public.be_det_blocages b where b.joueur_id = new.joueur_id and b.recruteur_id = moi) then raise exception 'Ce sportif ne souhaite plus recevoir vos demandes'; end if;
    if not public.est_admin() and (select count(*) from public.be_det_demandes d where d.recruteur_id = moi and d.cree_le > now() - interval '24 hours') >= 20 then
      raise exception 'Limite atteinte : 20 demandes par jour';
    end if;
    if exists (select 1 from public.be_det_demandes d where d.recruteur_id = moi and d.joueur_id = new.joueur_id and d.type = new.type and d.statut = 'envoyee') then
      raise exception 'Une demande du même type attend déjà sa réponse';
    end if;
    select * into p from public.be_det_protection(new.joueur_id);
    new.mineur := coalesce(p.mineur, false); new.tuteur_user_id := p.tuteur;
    if new.mineur and not p.accord then raise exception 'Sportif mineur sans accord parental : aucune demande possible'; end if;
    if new.mineur and new.tuteur_user_id is null then raise exception 'Sportif mineur : son parent doit avoir un compte BE+ pour recevoir la demande'; end if;
    select i.nom into new.joueur_nom from public.be_det_inscriptions i where i.joueur_id = new.joueur_id order by i.cree_le desc limit 1;
    if new.joueur_nom is null then select c.potentiel ->> 'nom' into new.joueur_nom from public.be_carriere c where c.user_id = new.joueur_id; end if;
    select coalesce(nullif(trim(new.recruteur_nom), ''), u.raw_user_meta_data ->> 'name', u.raw_user_meta_data ->> 'full_name', 'Recruteur BE+') into new.recruteur_nom from auth.users u where u.id = moi;
    return new;
  end if;
  -- mise à jour
  new.recruteur_id := old.recruteur_id; new.joueur_id := old.joueur_id; new.type := old.type; new.mineur := old.mineur; new.tuteur_user_id := old.tuteur_user_id;
  new.event_id := old.event_id; new.cree_le := old.cree_le; new.recruteur_nom := old.recruteur_nom; new.joueur_nom := old.joueur_nom;
  if public.est_admin() then return new; end if;
  if moi = old.recruteur_id then
    new.message := old.message; new.reponse := old.reponse; new.groupe_id := old.groupe_id; new.repondu_le := old.repondu_le;
    new.statut := case when old.statut = 'envoyee' and new.statut = 'annulee' then 'annulee' else old.statut end;
    if old.statut <> 'envoyee' then new.propose_le := old.propose_le; new.lieu := old.lieu; end if;
    return new;
  end if;
  if moi = old.joueur_id or moi = old.tuteur_user_id then
    new.message := old.message; new.propose_le := old.propose_le; new.lieu := old.lieu; new.groupe_id := old.groupe_id;
    if new.statut not in ('acceptee', 'refusee', 'signalee') then new.statut := old.statut; end if;
    -- un mineur peut refuser ou signaler ; seul son parent accepte
    if old.mineur and new.statut = 'acceptee' and moi <> old.tuteur_user_id then raise exception 'Votre parent doit accepter cette demande depuis son compte BE+'; end if;
    if old.statut in ('annulee', 'signalee') then new.statut := old.statut; end if;
    if new.statut is distinct from old.statut then new.repondu_le := now(); end if;
    return new;
  end if;
  raise exception 'Demande d''un autre compte';
end $$;
drop trigger if exists be_det_demande_garde on public.be_det_demandes;
create trigger be_det_demande_garde before insert or update on public.be_det_demandes for each row execute function public.be_det_demande_garde();

create or replace function public.be_det_demande_apres() returns trigger
language plpgsql security definer set search_path = public as $$
declare t text; ty text;
begin
  ty := case new.type when 'infos' then 'demande d''informations' when 'entretien' then 'proposition d''entretien' when 'essai' then 'proposition d''essai' else 'invitation à discuter' end;
  if tg_op = 'INSERT' then
    t := coalesce(new.recruteur_nom, 'Un recruteur') || ' : ' || ty;
    insert into public.be_det_avis (user_id, event_id, titre, texte, par) values (new.joueur_id, new.event_id, left(t, 120),
      case when new.mineur then 'Votre parent doit accepter cette demande. Vous pouvez la refuser ou la signaler.' else 'Répondez dans BE+ Détection › Mes demandes.' end, auth.uid());
    if new.mineur and new.tuteur_user_id is not null then
      insert into public.be_det_avis (user_id, event_id, titre, texte, par) values (new.tuteur_user_id, new.event_id, left('Pour votre enfant · ' || t, 120),
        'Une demande attend votre accord dans BE+ Détection › Mes demandes. Rien n''est transmis sans votre réponse.', auth.uid());
    end if;
    perform public.be_det_journal('detection.demande.envoyee', new.id::text, jsonb_build_object('type', new.type, 'mineur', new.mineur));
  elsif new.statut is distinct from old.statut then
    if new.statut in ('acceptee', 'refusee') then
      insert into public.be_det_avis (user_id, event_id, titre, texte, par) values (new.recruteur_id, new.event_id,
        left('Réponse à votre ' || ty, 120), case when new.statut = 'acceptee' then 'Demande acceptée.' else 'Demande déclinée.' end || coalesce(' « ' || left(new.reponse, 300) || ' »', ''), auth.uid());
    end if;
    perform public.be_det_journal('detection.demande.' || new.statut, new.id::text, jsonb_build_object('type', new.type, 'mineur', new.mineur));
  end if;
  return new;
end $$;
drop trigger if exists be_det_demande_apres on public.be_det_demandes;
create trigger be_det_demande_apres after insert or update on public.be_det_demandes for each row execute function public.be_det_demande_apres();

create or replace function public.be_det_rapport_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.auteur_id := auth.uid(); else new.auteur_id := old.auteur_id; end if;
  new.maj_le := now(); return new;
end $$;
drop trigger if exists be_det_rapport_garde on public.be_det_rapports;
create trigger be_det_rapport_garde before insert or update on public.be_det_rapports for each row execute function public.be_det_rapport_garde();

-- ========== 4. Règles d'accès (RLS) ==========
-- Événements
drop policy if exists "det ev lecture" on public.be_det_evenements;
create policy "det ev lecture" on public.be_det_evenements for select to authenticated using (
  public.be_det_staff_de(id)
  or (public.be_det_ouvert() and statut not in ('brouillon', 'archive'))   -- « liste » = affichée dans la liste ; sinon accessible par le lien d'invitation
  or exists (select 1 from public.be_det_inscriptions i where i.event_id = be_det_evenements.id and (i.joueur_id = auth.uid() or i.tuteur_user_id = auth.uid())));
drop policy if exists "det ev ajout" on public.be_det_evenements;
create policy "det ev ajout" on public.be_det_evenements for insert to authenticated with check (public.be_det_peut_creer());
drop policy if exists "det ev modif" on public.be_det_evenements;
create policy "det ev modif" on public.be_det_evenements for update to authenticated using (public.be_det_organise(id)) with check (public.be_det_organise(id));
drop policy if exists "det ev suppression" on public.be_det_evenements;
create policy "det ev suppression" on public.be_det_evenements for delete to authenticated using (public.est_admin() or (cree_par = auth.uid() and statut = 'brouillon'));
grant select, insert, update, delete on public.be_det_evenements to authenticated;

-- Staff
drop policy if exists "det staff lecture" on public.be_det_staff;
create policy "det staff lecture" on public.be_det_staff for select to authenticated using (public.be_det_staff_de(event_id));
drop policy if exists "det staff gestion" on public.be_det_staff;
create policy "det staff gestion" on public.be_det_staff for all to authenticated using (public.be_det_organise(event_id)) with check (public.be_det_organise(event_id));
grant select, insert, update, delete on public.be_det_staff to authenticated;

-- Coulisses : le staff lit, l'organisateur écrit
drop policy if exists "det coulisses" on public.be_det_coulisses;
create policy "det coulisses" on public.be_det_coulisses for all to authenticated using (public.be_det_staff_de(event_id)) with check (public.be_det_organise(event_id));
grant select, insert, update on public.be_det_coulisses to authenticated;

-- Groupes : staff ; le joueur voit le sien
drop policy if exists "det groupes lecture" on public.be_det_groupes;
create policy "det groupes lecture" on public.be_det_groupes for select to authenticated using (public.be_det_staff_de(event_id)
  or exists (select 1 from public.be_det_inscriptions i where i.groupe_id = be_det_groupes.id and (i.joueur_id = auth.uid() or i.tuteur_user_id = auth.uid())));
drop policy if exists "det groupes gestion" on public.be_det_groupes;
create policy "det groupes gestion" on public.be_det_groupes for all to authenticated using (public.be_det_organise(event_id)) with check (public.be_det_organise(event_id));
grant select, insert, update, delete on public.be_det_groupes to authenticated;

-- Inscriptions
drop policy if exists "det insc lecture" on public.be_det_inscriptions;
create policy "det insc lecture" on public.be_det_inscriptions for select to authenticated using (joueur_id = auth.uid() or tuteur_user_id = auth.uid() or public.be_det_staff_de(event_id));
drop policy if exists "det insc ajout" on public.be_det_inscriptions;
create policy "det insc ajout" on public.be_det_inscriptions for insert to authenticated with check (joueur_id = auth.uid() or public.est_admin());
drop policy if exists "det insc modif" on public.be_det_inscriptions;
create policy "det insc modif" on public.be_det_inscriptions for update to authenticated
  using (joueur_id = auth.uid() or tuteur_user_id = auth.uid() or public.be_det_staff_de(event_id)) with check (true);
drop policy if exists "det insc suppression" on public.be_det_inscriptions;
create policy "det insc suppression" on public.be_det_inscriptions for delete to authenticated using (joueur_id = auth.uid() or public.est_admin());
grant select, insert, update, delete on public.be_det_inscriptions to authenticated;

-- Contact du parent
drop policy if exists "det tuteur lecture" on public.be_det_tuteurs;
create policy "det tuteur lecture" on public.be_det_tuteurs for select to authenticated using (exists (select 1 from public.be_det_inscriptions i where i.id = inscription_id
  and (i.joueur_id = auth.uid() or i.tuteur_user_id = auth.uid() or public.be_det_organise(i.event_id))));
drop policy if exists "det tuteur ecriture" on public.be_det_tuteurs;
create policy "det tuteur ecriture" on public.be_det_tuteurs for all to authenticated using (exists (select 1 from public.be_det_inscriptions i where i.id = inscription_id
  and (i.joueur_id = auth.uid() or public.be_det_organise(i.event_id)))) with check (exists (select 1 from public.be_det_inscriptions i where i.id = inscription_id
  and (i.joueur_id = auth.uid() or public.be_det_organise(i.event_id))));
grant select, insert, update, delete on public.be_det_tuteurs to authenticated;

-- Présélection et décisions : staff seulement
drop policy if exists "det tri" on public.be_det_tri;
create policy "det tri" on public.be_det_tri for all to authenticated using (public.be_det_staff_de(event_id)) with check (public.be_det_staff_de(event_id));
grant select, insert, update on public.be_det_tri to authenticated;

-- Compositions : staff
drop policy if exists "det compos lecture" on public.be_det_compos;
create policy "det compos lecture" on public.be_det_compos for select to authenticated using (public.be_det_staff_de(event_id));
drop policy if exists "det compos ajout" on public.be_det_compos;
create policy "det compos ajout" on public.be_det_compos for insert to authenticated with check (public.be_det_staff_de(event_id));
drop policy if exists "det compos modif" on public.be_det_compos;
create policy "det compos modif" on public.be_det_compos for update to authenticated using (public.be_det_staff_de(event_id)) with check (public.be_det_staff_de(event_id));
drop policy if exists "det compos suppression" on public.be_det_compos;
create policy "det compos suppression" on public.be_det_compos for delete to authenticated using (auteur_id = auth.uid() or public.be_det_organise(event_id));
grant select, insert, update, delete on public.be_det_compos to authenticated;

-- Notes et évaluations : privées (auteur + admin), partagées = staff de l'événement ; JAMAIS le joueur
drop policy if exists "det notes lecture" on public.be_det_notes;
create policy "det notes lecture" on public.be_det_notes for select to authenticated using (auteur_id = auth.uid() or public.est_admin() or (partage and public.be_det_staff_de(event_id)));
drop policy if exists "det notes ajout" on public.be_det_notes;
create policy "det notes ajout" on public.be_det_notes for insert to authenticated with check (public.be_det_staff_de(event_id));
drop policy if exists "det notes modif" on public.be_det_notes;
create policy "det notes modif" on public.be_det_notes for update to authenticated using (auteur_id = auth.uid()) with check (auteur_id = auth.uid());
drop policy if exists "det notes suppression" on public.be_det_notes;
create policy "det notes suppression" on public.be_det_notes for delete to authenticated using (auteur_id = auth.uid() or public.est_admin());
grant select, insert, update, delete on public.be_det_notes to authenticated;

-- Listes privées
drop policy if exists "det listes" on public.be_det_listes;
create policy "det listes" on public.be_det_listes for all to authenticated using (recruteur_id = auth.uid()) with check (recruteur_id = auth.uid() and public.be_det_recruteur());
grant select, insert, update, delete on public.be_det_listes to authenticated;

-- Demandes
drop policy if exists "det demandes lecture" on public.be_det_demandes;
create policy "det demandes lecture" on public.be_det_demandes for select to authenticated using (recruteur_id = auth.uid() or joueur_id = auth.uid() or tuteur_user_id = auth.uid() or public.est_admin());
drop policy if exists "det demandes ajout" on public.be_det_demandes;
create policy "det demandes ajout" on public.be_det_demandes for insert to authenticated with check (public.be_det_recruteur());
drop policy if exists "det demandes modif" on public.be_det_demandes;
create policy "det demandes modif" on public.be_det_demandes for update to authenticated using (recruteur_id = auth.uid() or joueur_id = auth.uid() or tuteur_user_id = auth.uid() or public.est_admin()) with check (true);
grant select, insert, update on public.be_det_demandes to authenticated;

-- Blocages : le joueur gère les siens
drop policy if exists "det blocages" on public.be_det_blocages;
create policy "det blocages" on public.be_det_blocages for all to authenticated using (joueur_id = auth.uid() or public.est_admin()) with check (joueur_id = auth.uid());
grant select, insert, delete on public.be_det_blocages to authenticated;

-- Rapports : auteur seul (+ admin en lecture)
drop policy if exists "det rapports lecture" on public.be_det_rapports;
create policy "det rapports lecture" on public.be_det_rapports for select to authenticated using (auteur_id = auth.uid() or public.est_admin());
drop policy if exists "det rapports ecriture" on public.be_det_rapports;
create policy "det rapports ecriture" on public.be_det_rapports for all to authenticated using (auteur_id = auth.uid()) with check (auteur_id = auth.uid() and public.be_det_recruteur());
grant select, insert, update, delete on public.be_det_rapports to authenticated;

-- Avis : chacun lit les siens et les marque lus
drop policy if exists "det avis lecture" on public.be_det_avis;
create policy "det avis lecture" on public.be_det_avis for select to authenticated using (user_id = auth.uid());
drop policy if exists "det avis lu" on public.be_det_avis;
create policy "det avis lu" on public.be_det_avis for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "det avis suppression" on public.be_det_avis;
create policy "det avis suppression" on public.be_det_avis for delete to authenticated using (user_id = auth.uid());
grant select, update (lu), delete on public.be_det_avis to authenticated;

-- ========== 5. Fonctions appelées par le site ==========
-- Dossiers des inscrits pour le staff : inscription + profil POTENTIEL (partagé par le consentement donné à l'inscription)
create or replace function public.be_det_profils(e uuid)
returns table (inscription_id uuid, joueur_id uuid, nom text, poste text, categorie text, niveau text, club text, mineur boolean, accord_parental boolean,
  consentement_image boolean, video_url text, motivation text, disponibilites text, statut text, numero text, groupe_id uuid,
  presel text, decision text, note_tri text, potentiel jsonb, verifie jsonb, cree_le timestamptz)
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.be_det_staff_de(e) then raise exception 'Réservé au staff de l''événement'; end if;
  return query select i.id, i.joueur_id, i.nom, i.poste, i.categorie, i.niveau, i.club, i.mineur, i.accord_parental, i.consentement_image,
      i.video_url, i.motivation, i.disponibilites, i.statut, i.numero, i.groupe_id, t.presel, t.decision, t.note,
      case when i.mineur and not i.accord_parental then '{}'::jsonb else coalesce(c.potentiel, '{}'::jsonb) end,
      case when i.mineur and not i.accord_parental then '{}'::jsonb else coalesce(c.verifie, '{}'::jsonb) end, i.cree_le
    from public.be_det_inscriptions i left join public.be_det_tri t on t.inscription_id = i.id left join public.be_carriere c on c.user_id = i.joueur_id
    where i.event_id = e order by i.cree_le;
  -- statistiques de visibilité du joueur (sans identité du visiteur)
  insert into public.be_potentiel_vues (joueur_id, role)
    select i.joueur_id, 'detection' from public.be_det_inscriptions i where i.event_id = e and i.joueur_id <> auth.uid() and (not i.mineur or i.accord_parental)
    on conflict on constraint be_potentiel_vues_pkey do update set vues = public.be_potentiel_vues.vues + 1;
end $$;

-- Comparaison des observations : moyennes par critère (évaluations partagées + les miennes), sans le nom des auteurs
create or replace function public.be_det_comparaison(e uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.be_det_staff_de(e) then raise exception 'Réservé au staff de l''événement'; end if;
  return coalesce((
    with ev as (
      select n.inscription_id, n.auteur_id, n.contenu from public.be_det_notes n
      where n.event_id = e and n.type = 'evaluation' and n.inscription_id is not null and (n.partage or n.auteur_id = auth.uid())),
    crit as (
      select ev.inscription_id, kv.key k, round(avg((kv.value)::text::numeric), 2) m from ev, jsonb_each(coalesce(ev.contenu -> 'criteres', '{}'::jsonb)) kv
      where jsonb_typeof(kv.value) = 'number' group by ev.inscription_id, kv.key),
    tot as (select ev.inscription_id, count(*) n, count(distinct ev.auteur_id) a from ev group by ev.inscription_id)
    select jsonb_object_agg(tot.inscription_id::text, jsonb_build_object('n', tot.n, 'auteurs', tot.a,
      'criteres', coalesce((select jsonb_object_agg(c.k, c.m) from crit c where c.inscription_id = tot.inscription_id), '{}'::jsonb)))
    from tot), '{}'::jsonb);
end $$;

-- Convoquer des inscrits (les mineurs sans accord parental sont ignorés et comptés à part)
create or replace function public.be_det_convoquer(e uuid, p_ids uuid[], p_message text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v public.be_det_evenements; ok int := 0; bloques int := 0; i record;
begin
  if not public.be_det_organise(e) then raise exception 'Réservé à l''organisateur'; end if;
  select * into v from public.be_det_evenements where id = e;
  for i in select * from public.be_det_inscriptions where event_id = e and id = any (p_ids) and statut in ('inscrit', 'liste_attente', 'convoque') loop
    if i.mineur and not i.accord_parental then bloques := bloques + 1; continue; end if;
    update public.be_det_inscriptions set statut = 'convoque', message = coalesce(nullif(trim(p_message), ''), message) where id = i.id;
    insert into public.be_det_avis (user_id, event_id, titre, texte, image, par) values (i.joueur_id, e, left('Convocation · ' || v.titre, 120),
      coalesce(nullif(trim(p_message), ''), 'Vous êtes convoqué. Horaires, groupe et causerie dans BE+ Détection.'), v.image, auth.uid());
    if i.mineur and i.tuteur_user_id is not null then
      insert into public.be_det_avis (user_id, event_id, titre, texte, image, par) values (i.tuteur_user_id, e, left('Convocation de votre enfant · ' || v.titre, 120),
        'Horaires, lieu et consignes dans BE+ Détection.', v.image, auth.uid());
    end if;
    ok := ok + 1;
  end loop;
  return jsonb_build_object('convoques', ok, 'sans_accord', bloques);
end $$;

-- Publier les décisions : le joueur voit « retenu », « liste d'attente » ou « non retenu », avec un message respectueux.
-- Les notes et évaluations ne lui sont jamais transmises.
create or replace function public.be_det_publier(e uuid, p_retenu text default null, p_attente text default null, p_non text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v public.be_det_evenements; r record; n jsonb := '{"retenu":0,"liste_attente":0,"non_retenu":0,"sans_accord":0}'::jsonb; m text; t text;
begin
  if not public.be_det_organise(e) then raise exception 'Réservé à l''organisateur'; end if;
  select * into v from public.be_det_evenements where id = e;
  for r in select i.*, t2.decision from public.be_det_inscriptions i join public.be_det_tri t2 on t2.inscription_id = i.id
           where i.event_id = e and t2.decision <> '' and i.statut <> 'retire' and i.statut is distinct from t2.decision loop
    if r.decision <> 'non_retenu' and r.mineur and not r.accord_parental then n := jsonb_set(n, '{sans_accord}', to_jsonb((n ->> 'sans_accord')::int + 1)); continue; end if;
    m := case r.decision
      when 'retenu' then coalesce(nullif(trim(p_retenu), ''), 'Félicitations : vous êtes retenu. Le staff vous contactera via BE+ pour la suite.')
      when 'liste_attente' then coalesce(nullif(trim(p_attente), ''), 'Vous êtes sur liste d''attente. Nous revenons vers vous dès qu''une place se libère.')
      else coalesce(nullif(trim(p_non), ''), 'Merci pour votre engagement. Vous n''êtes pas retenu cette fois. Continuez à faire vivre votre profil POTENTIEL : d''autres détections arrivent.') end;
    t := case r.decision when 'retenu' then 'Résultat · Retenu' when 'liste_attente' then 'Résultat · Liste d''attente' else 'Résultat de la détection' end;
    update public.be_det_inscriptions set statut = r.decision, message = m, publie_le = now() where id = r.id;
    insert into public.be_det_avis (user_id, event_id, titre, texte, image, par) values (r.joueur_id, e, left(t || ' · ' || v.titre, 120), m, v.image, auth.uid());
    if r.mineur and r.tuteur_user_id is not null then
      insert into public.be_det_avis (user_id, event_id, titre, texte, par) values (r.tuteur_user_id, e, left(t || ' (votre enfant) · ' || v.titre, 120), m, auth.uid());
    end if;
    n := jsonb_set(n, array[r.decision], to_jsonb((n ->> r.decision)::int + 1));
  end loop;
  perform public.be_det_journal('detection.decisions.publiees', e::text, n);
  return n;
end $$;

-- Ce que voit un convoqué (ou son parent) : horaires, groupe, numéro, causerie
create or replace function public.be_det_ma_convocation(e uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare i public.be_det_inscriptions; c public.be_det_coulisses; g public.be_det_groupes;
begin
  select * into i from public.be_det_inscriptions where event_id = e and (joueur_id = auth.uid() or tuteur_user_id = auth.uid()) order by (joueur_id = auth.uid()) desc limit 1;
  if i.id is null or i.statut not in ('convoque', 'retenu') then return null; end if;
  select * into c from public.be_det_coulisses where event_id = e;
  select * into g from public.be_det_groupes where id = i.groupe_id;
  return jsonb_build_object('numero', i.numero, 'poste', i.poste, 'groupe', g.nom, 'creneau', g.creneau, 'terrain', g.terrain,
    'causerie', coalesce(c.causerie, '{}'::jsonb),
    'horaires', coalesce((select jsonb_agg(h) from jsonb_array_elements(coalesce(c.horaires, '[]'::jsonb)) h where coalesce(h ->> 'groupe', '') in ('', coalesce(g.nom, ''))), '[]'::jsonb));
end $$;

-- Ouvrir la discussion privée après une invitation acceptée (Discussions du Club House, huis clos).
-- Mineur : le parent est TOUJOURS membre de la discussion.
create or replace function public.be_det_ouvrir_discussion(d uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare q public.be_det_demandes; g uuid;
begin
  select * into q from public.be_det_demandes where id = d;
  if q.id is null or auth.uid() not in (q.recruteur_id, q.joueur_id, coalesce(q.tuteur_user_id, q.recruteur_id)) then raise exception 'Demande introuvable'; end if;
  if q.type <> 'discussion' or q.statut <> 'acceptee' then raise exception 'La discussion s''ouvre quand l''invitation est acceptée'; end if;
  if q.groupe_id is not null then return q.groupe_id; end if;
  if to_regclass('public.discussions_groupes') is null then raise exception 'Les Discussions du Club House ne sont pas encore installées (supabase/discussions.sql)'; end if;
  if q.mineur and q.tuteur_user_id is null then raise exception 'Le parent doit avoir un compte BE+'; end if;
  insert into public.discussions_groupes (nom, description, type, createur) values (left('Détection · ' || coalesce(q.recruteur_nom, 'Recruteur'), 60),
    'Échange privé ouvert depuis BE+ Détection' || case when q.mineur then ', en présence du parent' else '' end, 'huis_clos', q.recruteur_id) returning id into g;
  insert into public.discussions_membres (groupe_id, user_id, role) values (g, q.recruteur_id, 'animateur'), (g, q.joueur_id, 'membre') on conflict do nothing;
  if q.tuteur_user_id is not null then insert into public.discussions_membres (groupe_id, user_id, role) values (g, q.tuteur_user_id, 'animateur') on conflict do nothing; end if;
  update public.be_det_demandes set groupe_id = g where id = d;
  perform public.be_det_journal('detection.discussion.ouverte', d::text, jsonb_build_object('groupe', g, 'mineur', q.mineur));
  return g;
end $$;

-- Staff d'un événement avec un nom lisible (l'e-mail n'est montré qu'à l'organisateur)
create or replace function public.be_det_staff_liste(e uuid)
returns table (user_id uuid, nom text, email text, role text, acces_distance boolean, structure text, verifie boolean)
language plpgsql stable security definer set search_path = public, auth as $$
declare org boolean;
begin
  if not public.be_det_staff_de(e) then raise exception 'Réservé au staff de l''événement'; end if;
  org := public.be_det_organise(e);
  return query select s.user_id, coalesce(u.raw_user_meta_data ->> 'name', u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1))::text,
    case when org then lower(u.email)::text end, s.role, s.acces_distance, s.structure,
    public.be_det_role_de(s.user_id, array['recruteur', 'scout', 'agent'])
  from public.be_det_staff s join auth.users u on u.id = s.user_id where s.event_id = e order by s.ajoute_le;
end $$;

-- Ajouter un membre du staff par son adresse e-mail (compte BE+ existant, rôle vérifié : voir be_det_staff_garde)
create or replace function public.be_det_ajouter_staff(e uuid, p_email text, p_role text default 'scout', p_distance boolean default true, p_structure text default null) returns text
language plpgsql security definer set search_path = public, auth as $$
declare u uuid; r text;
begin
  if not public.be_det_organise(e) then raise exception 'Réservé à l''organisateur'; end if;
  select id into u from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if u is null then raise exception 'Aucun compte BE+ avec cette adresse. La personne doit d''abord créer son compte.'; end if;
  insert into public.be_det_staff (event_id, user_id, role, acces_distance, structure) values (e, u, coalesce(p_role, 'scout'), coalesce(p_distance, true), nullif(trim(p_structure), ''))
    on conflict (event_id, user_id) do update set role = excluded.role, acces_distance = excluded.acces_distance, structure = coalesce(excluded.structure, public.be_det_staff.structure)
    returning role into r;
  return r;
end $$;

-- Mes rôles pour BE+ Détection (lu à l'ouverture de l'espace). Relie au passage le compte du parent
-- aux inscriptions de son enfant qui donnent son adresse e-mail (le parent a pu créer son compte après l'inscription).
create or replace function public.be_det_moi() returns jsonb
language plpgsql volatile security definer set search_path = public, auth as $$
declare m text;
begin
  if auth.uid() is null then return jsonb_build_object('ouvert', false); end if;
  select lower(email) into m from auth.users where id = auth.uid();
  if m is not null then
    perform set_config('be_det.interne', '1', true);
    update public.be_det_inscriptions i set tuteur_user_id = auth.uid() from public.be_det_tuteurs t
      where t.inscription_id = i.id and t.email = m and i.tuteur_user_id is null and i.joueur_id <> auth.uid();
    perform set_config('be_det.interne', '', true);
  end if;
  return jsonb_build_object('ouvert', public.be_det_ouvert(), 'admin', public.est_admin(), 'creer', public.be_det_peut_creer(), 'recruteur', public.be_det_recruteur(),
    'parent', exists (select 1 from public.be_det_inscriptions i where i.tuteur_user_id = auth.uid()),
    'avis', (select count(*) from public.be_det_avis a where a.user_id = auth.uid() and not a.lu),
    'demandes', (select count(*) from public.be_det_demandes q where (q.joueur_id = auth.uid() or q.tuteur_user_id = auth.uid()) and q.statut = 'envoyee'));
end $$;

-- Supervision de l'administrateur : demandes à des mineurs, signalements, accords parentaux en attente
create or replace function public.be_det_supervision() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return jsonb_build_object(
    'chiffres', jsonb_build_object(
      'evenements', (select coalesce(jsonb_object_agg(statut, n), '{}'::jsonb) from (select statut, count(*) n from public.be_det_evenements group by statut) x),
      'inscriptions', (select count(*) from public.be_det_inscriptions where statut <> 'retire'),
      'mineurs', (select count(*) from public.be_det_inscriptions where mineur and statut <> 'retire'),
      'accords_attente', (select count(*) from public.be_det_inscriptions where mineur and not accord_parental and statut <> 'retire'),
      'retenus', (select count(*) from public.be_det_inscriptions where statut = 'retenu'),
      'demandes', (select count(*) from public.be_det_demandes),
      'demandes_mineurs', (select count(*) from public.be_det_demandes where mineur),
      'signalements', (select count(*) from public.be_det_demandes where statut = 'signalee'),
      'blocages', (select count(*) from public.be_det_blocages)),
    'demandes', (select coalesce(jsonb_agg(x order by x.cree_le desc), '[]'::jsonb) from (
      select q.id, q.type, q.statut, q.mineur, q.message, q.reponse, q.cree_le, q.recruteur_nom, lower(r.email) recruteur_email, lower(j.email) joueur_email
      from public.be_det_demandes q join auth.users r on r.id = q.recruteur_id join auth.users j on j.id = q.joueur_id
      where q.mineur or q.statut = 'signalee' order by q.cree_le desc limit 300) x));
end $$;

-- Conservation limitée : efface les événements terminés ou archivés depuis plus de p_mois mois (24 par défaut)
create or replace function public.be_det_purger(p_mois int default 24) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  delete from public.be_det_evenements where statut in ('termine', 'archive') and coalesce(fin, debut, cree_le) < now() - make_interval(months => greatest(p_mois, 6));
  get diagnostics n = row_count;
  delete from public.be_det_avis where cree_le < now() - interval '12 months';
  perform public.be_det_journal('detection.purge', null, jsonb_build_object('evenements', n, 'mois', p_mois));
  return n;
end $$;

-- ========== 6. Droits d'exécution ==========
do $$ declare f text; begin
  foreach f in array array['be_det_role_de(uuid, text[])', 'be_det_ouvert()', 'be_det_staff_de(uuid)', 'be_det_organise(uuid)', 'be_det_peut_creer()', 'be_det_recruteur()',
    'be_det_protection(uuid)', 'be_det_suivi_possible(uuid)', 'be_det_profils(uuid)', 'be_det_comparaison(uuid)', 'be_det_convoquer(uuid, uuid[], text)',
    'be_det_publier(uuid, text, text, text)', 'be_det_ma_convocation(uuid)', 'be_det_staff_liste(uuid)', 'be_det_ajouter_staff(uuid, text, text, boolean, text)', 'be_det_ouvrir_discussion(uuid)', 'be_det_moi()', 'be_det_supervision()', 'be_det_purger(int)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
-- be_det_role_de et be_det_protection révèlent des informations sur un autre compte : usage interne seulement
revoke execute on function public.be_det_role_de(uuid, text[]) from authenticated;
revoke execute on function public.be_det_protection(uuid) from authenticated;
