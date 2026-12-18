-- ================================================================
-- BE+ CLOUD : l'espace de stockage personnel des abonnés (vidéos, photos, PDF, CV, statistiques…)
-- rattaché à « Ma trajectoire ».
--
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller tout ce fichier › Run.
-- À lancer APRÈS supabase/administration.sql et supabase/paiements.sql (déjà faits).
-- Le script peut être relancé sans risque. Guide pas à pas : docs/BE-PLUS-CLOUD.md
--
-- Où sont les fichiers ? PAS dans cette base : dans un espace de stockage objet Cloudflare R2.
-- Ici on garde seulement la fiche de chaque fichier (nom, taille, classement, partage) et les droits.
-- Seule la fonction serveur « cloud » (supabase/functions/cloud) parle à R2 : elle vérifie ici,
-- côté serveur, qui a le droit de déposer, d'ouvrir ou de télécharger, puis donne un lien signé
-- valable quelques minutes.
--
-- Protection (vérifiée par Supabase, pas seulement par le site) :
--   • Chacun ne voit que SES fichiers. Un fichier partagé n'est visible que par les personnes autorisées.
--   • L'administrateur voit les comptes, les quotas et les chiffres, PAS le contenu des fichiers privés
--     (sauf un fichier signalé, pour le modérer).
--   • Compte d'un mineur : pas de profil public, pas de lien temporaire, recruteurs seulement avec l'accord
--     parental validé par l'administrateur.
--   • Chaque ouverture, téléchargement, lien ou partage est noté dans le journal (visible par le propriétaire).
-- ================================================================

-- ========== 1. Réglages généraux (une seule ligne, modifiable dans Admin › BE+ Cloud) ==========
create table if not exists public.cloud_reglages (
  id int primary key default 1 check (id = 1),
  essai_go numeric not null default 5,          -- capacité de la période d'essai
  essai_jours int not null default 14,          -- durée de l'essai
  corbeille_jours int not null default 30,      -- un fichier mis à la corbeille est effacé après ce délai
  lien_heures_max int not null default 168,     -- durée maximale d'un lien temporaire (7 jours)
  cout_go_mois numeric not null default 0.0185, -- prix du stockage chez le fournisseur ($ par Go et par mois), pour le tableau des coûts
  cout_operations_mois numeric not null default 0,
  maj_le timestamptz not null default now()
);
insert into public.cloud_reglages (id) values (1) on conflict (id) do nothing;
alter table public.cloud_reglages enable row level security;

-- ========== 2. Les comptes BE+ Cloud ==========
create table if not exists public.cloud_comptes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  quota_perso bigint check (quota_perso is null or quota_perso >= 0),  -- capacité imposée par l'administrateur (remplace le calcul)
  suspendu boolean not null default false,
  motif text check (char_length(coalesce(motif, '')) <= 500),
  mineur boolean not null default false,             -- déclaré par l'abonné ou l'administrateur
  accord_parental boolean not null default false,    -- vérifié par l'administrateur
  tuteur_email text,
  recruteur_verifie boolean not null default false,  -- ce compte est un recruteur vérifié par l'administrateur
  recruteur_structure text,
  essai_le timestamptz,                              -- date de l'essai gratuit (une seule fois par compte)
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
alter table public.cloud_comptes enable row level security;

-- ========== 3. Les accès (une ligne par droit : abonnement, achat, admin, code promo, essai, club) ==========
create table if not exists public.cloud_acces (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null check (source in ('abonnement', 'achat', 'admin', 'promo', 'essai', 'club')),
  quota bigint not null check (quota >= 0),          -- capacité en octets
  offre text,                                        -- identifiant de l'offre (contenus/cloud.js)
  debut timestamptz not null default now(),
  fin timestamptz,                                   -- vide = sans date de fin (ex. abonnement suivi par Stripe)
  statut text not null default 'actif' check (statut in ('actif', 'suspendu', 'revoque')),
  stripe_subscription text,                          -- abonnement : actif tant que Stripe le dit actif
  stripe_session text unique,
  code text,                                         -- code promo ou code club utilisé
  club_id bigint,                                    -- pack club
  montant numeric(10, 2),                            -- achat : montant payé
  note text check (char_length(coalesce(note, '')) <= 500),
  cree_par uuid,
  cree_le timestamptz not null default now()
);
create index if not exists cloud_acces_user on public.cloud_acces (user_id);
create index if not exists cloud_acces_sub on public.cloud_acces (stripe_subscription);
alter table public.cloud_acces enable row level security;

-- ========== 4. Packs club (abonnement collectif) et codes (promo ou club) ==========
create table if not exists public.cloud_clubs (
  id bigint generated always as identity primary key,
  nom text not null check (char_length(trim(nom)) between 2 and 80),
  club text,                                   -- identifiant du club sur le site (contenus/clubs) si connu
  places int not null default 25 check (places between 1 and 5000),
  quota_membre bigint not null check (quota_membre > 0),
  fin timestamptz,
  statut text not null default 'actif' check (statut in ('actif', 'suspendu', 'termine')),
  contact_email text,
  montant numeric(10, 2),
  note text,
  cree_le timestamptz not null default now()
);
alter table public.cloud_clubs enable row level security;

create table if not exists public.cloud_codes (
  code text primary key check (code = upper(code) and code ~ '^[A-Z0-9-]{4,32}$'),
  type text not null default 'promo' check (type in ('promo', 'club')),
  quota bigint not null default 0 check (quota >= 0),  -- promo : capacité offerte (club : celle du pack)
  duree_jours int check (duree_jours is null or duree_jours between 1 and 3660),
  max_utilisations int not null default 100 check (max_utilisations >= 1),
  utilisations int not null default 0,
  fin timestamptz,                                     -- date limite pour utiliser le code
  actif boolean not null default true,
  club_id bigint references public.cloud_clubs (id) on delete cascade,
  note text,
  cree_le timestamptz not null default now()
);
alter table public.cloud_codes enable row level security;

create table if not exists public.cloud_codes_utilises (
  code text not null references public.cloud_codes (code) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  le timestamptz not null default now(),
  primary key (code, user_id)
);
alter table public.cloud_codes_utilises enable row level security;

-- ========== 5. Les fichiers (la fiche ; le contenu est dans R2) ==========
create table if not exists public.cloud_fichiers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  cle text not null unique,                      -- chemin dans R2 : u/<user_id>/<id>/<nom>
  nom text not null check (char_length(nom) between 1 and 200),
  mime text not null default 'application/octet-stream',
  taille bigint not null check (taille >= 0),
  categorie text not null default 'autre' check (categorie in ('match', 'entrainement', 'compilation', 'photo', 'analyse', 'sequence', 'stats', 'pdf', 'cv', 'programme', 'rapport', 'article', 'lien', 'autre')),
  dossier text check (char_length(coalesce(dossier, '')) <= 120),
  saison text check (char_length(coalesce(saison, '')) <= 12),
  discipline text check (char_length(coalesce(discipline, '')) <= 40),
  club text check (char_length(coalesce(club, '')) <= 80),
  competition text check (char_length(coalesce(competition, '')) <= 80),
  rencontre text check (char_length(coalesce(rencontre, '')) <= 120),   -- le match (adversaire, score)
  joueur text check (char_length(coalesce(joueur, '')) <= 80),
  type_perf text check (char_length(coalesce(type_perf, '')) <= 60),
  date_evt date,
  description text check (char_length(coalesce(description, '')) <= 2000),
  tags text[] not null default '{}',             -- étiquettes ajoutées par l'abonné
  tags_auto text[] not null default '{}',        -- étiquettes automatiques (type, saison, durée, format…)
  favori boolean not null default false,
  visibilite text not null default 'prive' check (visibilite in ('prive', 'entraineur', 'club', 'recruteur', 'lien', 'public')),
  club_partage text check (char_length(coalesce(club_partage, '')) <= 60),  -- club du Vestiaire qui voit le fichier
  etape text check (char_length(coalesce(etape, '')) <= 40),               -- étape de Ma trajectoire (match, perf, carrière)
  etape_type text check (etape_type is null or etape_type in ('match', 'perf', 'carriere', 'objectif')),
  duree_s numeric, largeur int, hauteur int,
  miniature text,                                -- chemin de la miniature dans R2
  miniature_taille bigint not null default 0,
  source text not null default 'depot' check (source in ('depot', 'camera', 'analyse', 'trajectoire', 'lien', 'article')),
  statut text not null default 'en_cours' check (statut in ('en_cours', 'pret', 'erreur')),
  upload_id text,                                -- transfert en plusieurs morceaux en cours (reprise possible)
  partie_taille int,
  signalements int not null default 0,
  supprime_le timestamptz,                       -- dans la corbeille depuis…
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
-- Liens et articles enregistrés (aucun fichier dans R2 : juste l'adresse, le titre et une image)
alter table public.cloud_fichiers add column if not exists url text check (url is null or (url ~* '^https?://' and char_length(url) <= 2000));
alter table public.cloud_fichiers add column if not exists image text check (image is null or (image ~* '^https://' and char_length(image) <= 2000));
alter table public.cloud_fichiers drop constraint if exists cloud_fichiers_categorie_check;
alter table public.cloud_fichiers add constraint cloud_fichiers_categorie_check check (categorie in ('match', 'entrainement', 'compilation', 'photo', 'analyse', 'sequence', 'stats', 'pdf', 'cv', 'programme', 'rapport', 'article', 'lien', 'autre'));
alter table public.cloud_fichiers drop constraint if exists cloud_fichiers_source_check;
alter table public.cloud_fichiers add constraint cloud_fichiers_source_check check (source in ('depot', 'camera', 'analyse', 'trajectoire', 'lien', 'article'));
create index if not exists cloud_fichiers_user on public.cloud_fichiers (user_id, cree_le desc);
create index if not exists cloud_fichiers_vis on public.cloud_fichiers (visibilite) where visibilite <> 'prive';
alter table public.cloud_fichiers enable row level security;

-- Partage nominatif (entraîneur, recruteur vérifié)
create table if not exists public.cloud_partages (
  id bigint generated always as identity primary key,
  fichier_id uuid not null references public.cloud_fichiers (id) on delete cascade,
  pour uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('entraineur', 'recruteur')),
  fin timestamptz,
  cree_le timestamptz not null default now(),
  unique (fichier_id, pour)
);
alter table public.cloud_partages enable row level security;

-- Liens temporaires (ouverture sans compte, durée limitée)
create table if not exists public.cloud_liens (
  token text primary key check (char_length(token) >= 32),
  fichier_id uuid not null references public.cloud_fichiers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  fin timestamptz not null,
  max_vues int check (max_vues is null or max_vues between 1 and 10000),
  vues int not null default 0,
  revoque boolean not null default false,
  cree_le timestamptz not null default now()
);
alter table public.cloud_liens enable row level security;

-- Journal des accès
create table if not exists public.cloud_journal (
  id bigint generated always as identity primary key,
  le timestamptz not null default now(),
  fichier_id uuid,
  proprietaire uuid,
  par uuid,                   -- qui (vide = lien temporaire, sans compte)
  action text not null,       -- depot, ouverture, telechargement, lien, lien-ouvert, partage, suppression, export, admin, essai, code
  octets bigint not null default 0,
  detail text
);
create index if not exists cloud_journal_prop on public.cloud_journal (proprietaire, le desc);
create index if not exists cloud_journal_le on public.cloud_journal (le desc);
alter table public.cloud_journal enable row level security;

-- Contenus signalés
create table if not exists public.cloud_signalements (
  id bigint generated always as identity primary key,
  fichier_id uuid not null references public.cloud_fichiers (id) on delete cascade,
  par uuid default auth.uid(),
  motif text not null check (char_length(motif) between 3 and 1000),
  statut text not null default 'ouvert' check (statut in ('ouvert', 'traite', 'rejete')),
  cree_le timestamptz not null default now()
);
alter table public.cloud_signalements enable row level security;

-- Incidents techniques (écrits par la fonction serveur)
create table if not exists public.cloud_incidents (
  id bigint generated always as identity primary key,
  le timestamptz not null default now(),
  user_id uuid,
  action text,
  message text,
  statut text not null default 'ouvert' check (statut in ('ouvert', 'resolu'))
);
alter table public.cloud_incidents enable row level security;

-- ========== 6. Calculs : capacité, espace utilisé, droit d'ouvrir un fichier ==========
-- Un accès compte s'il est actif, commencé, pas terminé ; un abonnement compte tant que Stripe le dit actif.
create or replace function public.cloud_acces_valide(a public.cloud_acces) returns boolean
language sql stable security definer set search_path = public as $$
  select a.statut = 'actif' and a.debut <= now() and (a.fin is null or a.fin > now())
    and (a.source <> 'abonnement' or a.stripe_subscription is null or exists (
      select 1 from public.abonnements s where s.stripe_subscription = a.stripe_subscription and s.statut in ('active', 'trialing', 'past_due')))
    and (a.club_id is null or exists (select 1 from public.cloud_clubs c where c.id = a.club_id and c.statut = 'actif' and (c.fin is null or c.fin > now())));
$$;

-- Capacité en octets (0 = pas d'accès)
create or replace function public.cloud_quota(u uuid) returns bigint
language sql stable security definer set search_path = public as $$
  select case
    when coalesce((select c.suspendu from public.cloud_comptes c where c.user_id = u), false) then 0
    when (select c.quota_perso from public.cloud_comptes c where c.user_id = u) is not null then (select c.quota_perso from public.cloud_comptes c where c.user_id = u)
    else coalesce((select max(a.quota) from public.cloud_acces a where a.user_id = u and public.cloud_acces_valide(a)), 0)
  end;
$$;

-- Espace occupé (fichiers + miniatures, corbeille comprise, transferts en cours compris)
create or replace function public.cloud_utilise(u uuid) returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce(sum(f.taille + f.miniature_taille), 0)::bigint from public.cloud_fichiers f where f.user_id = u;
$$;

-- Le Vestiaire (supabase/vestiaire.sql) : encadrant ou correspondant du club / membre validé du club
create or replace function public.cloud_staff_club(c text, u uuid) returns boolean
language plpgsql stable security definer set search_path = public, auth as $$
declare r boolean := false;
begin
  if to_regclass('public.vestiaire_membres') is null then return false; end if;
  execute 'select exists (select 1 from public.vestiaire_membres m where m.club = $1 and m.user_id = $2 and m.statut = ''valide'' and (m.staff or m.qualite = ''encadrant''))' into r using c, u;
  if not r then
    select exists (select 1 from public.equipe e join auth.users x on lower(x.email) = e.email where x.id = u and e.role = 'correspondant' and e.club = c) into r;
  end if;
  return coalesce(r, false);
end $$;
create or replace function public.cloud_membre_club(c text, u uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare r boolean := false;
begin
  if to_regclass('public.vestiaire_membres') is null then return false; end if;
  execute 'select exists (select 1 from public.vestiaire_membres m where m.club = $1 and m.user_id = $2 and m.statut = ''valide'')' into r using c, u;
  return coalesce(r, false);
end $$;

-- Qui peut ouvrir un fichier (propriétaire, ou personne autorisée selon la visibilité)
-- (depuis le site, u est toujours la personne connectée : on ne peut pas tester les droits d'un autre compte)
create or replace function public.cloud_peut_voir(fid uuid, p_u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  with moi as (select coalesce(auth.uid(), p_u) as u)
  select exists (
    select 1 from public.cloud_fichiers f
    cross join moi
    left join public.cloud_comptes p on p.user_id = f.user_id
    where f.id = fid and (
      f.user_id = u
      or (
        u is not null and f.statut = 'pret' and f.supprime_le is null and not coalesce(p.suspendu, false)
        and f.visibilite <> 'prive'
        and (
          (f.visibilite = 'public' and not coalesce(p.mineur, false))
          or exists (select 1 from public.cloud_partages s where s.fichier_id = f.id and s.pour = u and (s.fin is null or s.fin > now())
                     and (s.role = 'entraineur'
                          or (s.role = 'recruteur' and f.visibilite = 'recruteur'
                              and exists (select 1 from public.cloud_comptes r where r.user_id = u and r.recruteur_verifie)
                              and (not coalesce(p.mineur, false) or coalesce(p.accord_parental, false)))))
          or (f.visibilite = 'club' and f.club_partage is not null and to_regclass('public.vestiaire_membres') is not null
              and public.cloud_staff_club(f.club_partage, u) and public.cloud_membre_club(f.club_partage, f.user_id))
        )
      )
    )
  );
$$;

-- ========== 7. Qui voit et modifie quoi (RLS) ==========
drop policy if exists "cloud reglages lecture" on public.cloud_reglages;
create policy "cloud reglages lecture" on public.cloud_reglages for select to authenticated using (true);
drop policy if exists "cloud reglages admin" on public.cloud_reglages;
create policy "cloud reglages admin" on public.cloud_reglages for update to authenticated using (public.est_admin()) with check (public.est_admin());

drop policy if exists "cloud compte lecture" on public.cloud_comptes;
create policy "cloud compte lecture" on public.cloud_comptes for select to authenticated using (user_id = auth.uid() or public.est_admin());
drop policy if exists "cloud compte admin" on public.cloud_comptes;
create policy "cloud compte admin" on public.cloud_comptes for all to authenticated using (public.est_admin()) with check (public.est_admin());

drop policy if exists "cloud acces lecture" on public.cloud_acces;
create policy "cloud acces lecture" on public.cloud_acces for select to authenticated using (user_id = auth.uid() or public.est_admin());
drop policy if exists "cloud acces admin" on public.cloud_acces;
create policy "cloud acces admin" on public.cloud_acces for all to authenticated using (public.est_admin()) with check (public.est_admin());

drop policy if exists "cloud clubs admin" on public.cloud_clubs;
create policy "cloud clubs admin" on public.cloud_clubs for all to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "cloud codes admin" on public.cloud_codes;
create policy "cloud codes admin" on public.cloud_codes for all to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "cloud codes utilises" on public.cloud_codes_utilises;
create policy "cloud codes utilises" on public.cloud_codes_utilises for select to authenticated using (user_id = auth.uid() or public.est_admin());

-- Fichiers : le propriétaire voit les siens ; les personnes autorisées voient les fichiers partagés ;
-- l'administrateur ne voit que les fichiers signalés.
drop policy if exists "cloud fichiers lecture" on public.cloud_fichiers;
create policy "cloud fichiers lecture" on public.cloud_fichiers for select to authenticated
  using (user_id = auth.uid() or public.cloud_peut_voir(id, auth.uid()) or (signalements > 0 and public.est_admin()));
-- Le propriétaire classe, renomme, met en favori, partage, met à la corbeille (les colonnes techniques sont figées plus bas)
drop policy if exists "cloud fichiers classement" on public.cloud_fichiers;
create policy "cloud fichiers classement" on public.cloud_fichiers for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Aucun ajout ni effacement direct : seule la fonction serveur « cloud » crée et efface (elle efface aussi dans R2).

drop policy if exists "cloud partages lecture" on public.cloud_partages;
create policy "cloud partages lecture" on public.cloud_partages for select to authenticated
  using (pour = auth.uid() or exists (select 1 from public.cloud_fichiers f where f.id = fichier_id and f.user_id = auth.uid()));
drop policy if exists "cloud partages retrait" on public.cloud_partages;
create policy "cloud partages retrait" on public.cloud_partages for delete to authenticated
  using (exists (select 1 from public.cloud_fichiers f where f.id = fichier_id and f.user_id = auth.uid()));
-- (ajout d'un partage : fonction cloud_partager ci-dessous, qui vérifie la personne)

drop policy if exists "cloud liens lecture" on public.cloud_liens;
create policy "cloud liens lecture" on public.cloud_liens for select to authenticated using (user_id = auth.uid());
drop policy if exists "cloud liens revoquer" on public.cloud_liens;
create policy "cloud liens revoquer" on public.cloud_liens for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "cloud journal lecture" on public.cloud_journal;
create policy "cloud journal lecture" on public.cloud_journal for select to authenticated using (proprietaire = auth.uid() or public.est_admin());

drop policy if exists "cloud signaler" on public.cloud_signalements;
create policy "cloud signaler" on public.cloud_signalements for insert to authenticated
  with check (par = auth.uid() and statut = 'ouvert' and public.cloud_peut_voir(fichier_id, auth.uid())
    and not exists (select 1 from public.cloud_fichiers f where f.id = fichier_id and f.user_id = auth.uid()));
drop policy if exists "cloud signalements admin" on public.cloud_signalements;
create policy "cloud signalements admin" on public.cloud_signalements for select to authenticated using (public.est_admin() or par = auth.uid());
drop policy if exists "cloud signalements traiter" on public.cloud_signalements;
create policy "cloud signalements traiter" on public.cloud_signalements for update to authenticated using (public.est_admin()) with check (public.est_admin());

drop policy if exists "cloud incidents admin" on public.cloud_incidents;
create policy "cloud incidents admin" on public.cloud_incidents for all to authenticated using (public.est_admin()) with check (public.est_admin());

grant select, update on public.cloud_reglages to authenticated;
grant select, insert, update, delete on public.cloud_comptes, public.cloud_acces, public.cloud_clubs, public.cloud_codes to authenticated;
grant select on public.cloud_codes_utilises, public.cloud_journal to authenticated;
grant select, update on public.cloud_fichiers, public.cloud_liens to authenticated;
grant select, delete on public.cloud_partages to authenticated;
grant select, insert, update on public.cloud_signalements, public.cloud_incidents to authenticated;
revoke all on public.cloud_reglages, public.cloud_comptes, public.cloud_acces, public.cloud_clubs, public.cloud_codes, public.cloud_codes_utilises,
  public.cloud_fichiers, public.cloud_partages, public.cloud_liens, public.cloud_journal, public.cloud_signalements, public.cloud_incidents from anon;

-- ========== 8. Garde-fous sur les fichiers ==========
-- Le propriétaire ne peut pas changer la taille, le chemin, le statut… ; règles des mineurs.
create or replace function public.cloud_fichier_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare p public.cloud_comptes;
begin
  -- la fonction serveur (clé service) peut tout faire
  if coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' or auth.uid() is null
     or coalesce(current_setting('cloud.systeme', true), '') = '1' then
    new.maj_le := now(); return new;
  end if;
  if new.user_id <> old.user_id or new.cle <> old.cle or new.taille <> old.taille or new.statut <> old.statut
     or coalesce(new.upload_id, '') <> coalesce(old.upload_id, '') or coalesce(new.miniature, '') <> coalesce(old.miniature, '')
     or new.miniature_taille <> old.miniature_taille or new.signalements <> old.signalements or new.source <> old.source
     or new.tags_auto <> old.tags_auto or new.mime <> old.mime then
    raise exception 'Ce champ ne se modifie pas';
  end if;
  select * into p from public.cloud_comptes where user_id = new.user_id;
  if coalesce(p.mineur, false) and new.visibilite in ('public', 'lien') then
    raise exception 'Compte d''un mineur : pas de profil public ni de lien temporaire';
  end if;
  if new.visibilite = 'club' and coalesce(new.club_partage, '') = '' then raise exception 'Choisissez le club'; end if;
  if new.visibilite = 'club' and not public.cloud_membre_club(new.club_partage, new.user_id) then
    raise exception 'Vous devez être membre validé du Vestiaire de ce club';
  end if;
  new.tags := (select coalesce(array_agg(distinct left(lower(trim(t)), 30)), '{}') from unnest(new.tags) t where trim(t) <> '');
  if array_length(new.tags, 1) > 30 then raise exception '30 étiquettes au plus'; end if;
  new.maj_le := now();
  return new;
end $$;
drop trigger if exists cloud_fichier_garde on public.cloud_fichiers;
create trigger cloud_fichier_garde before update on public.cloud_fichiers for each row execute function public.cloud_fichier_garde();

-- Passer en privé retire aussi les liens temporaires
create or replace function public.cloud_fichier_apres() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.visibilite <> old.visibilite then
    if new.visibilite <> 'lien' then update public.cloud_liens set revoque = true where fichier_id = new.id and not revoque; end if;
    if new.visibilite = 'prive' then delete from public.cloud_partages where fichier_id = new.id; end if;
    insert into public.cloud_journal (fichier_id, proprietaire, par, action, detail) values (new.id, new.user_id, auth.uid(), 'partage', old.visibilite || ' → ' || new.visibilite);
  end if;
  if new.supprime_le is not null and old.supprime_le is null then
    update public.cloud_liens set revoque = true where fichier_id = new.id and not revoque;
  end if;
  return new;
end $$;
drop trigger if exists cloud_fichier_apres on public.cloud_fichiers;
create trigger cloud_fichier_apres after update on public.cloud_fichiers for each row execute function public.cloud_fichier_apres();

-- Un signalement compte sur la fiche du fichier (l'administrateur peut alors le voir pour le modérer)
create or replace function public.cloud_signalement_compte() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('cloud.systeme', '1', true);
  update public.cloud_fichiers set signalements = (select count(*) from public.cloud_signalements s where s.fichier_id = new.fichier_id and s.statut = 'ouvert')
  where id = new.fichier_id;
  perform set_config('cloud.systeme', '', true);
  return new;
end $$;
drop trigger if exists cloud_signalement_compte on public.cloud_signalements;
create trigger cloud_signalement_compte after insert or update on public.cloud_signalements for each row execute function public.cloud_signalement_compte();

-- ========== 9. Actions de l'abonné ==========
-- État de mon espace
create or replace function public.cloud_etat() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare u uuid := auth.uid(); c public.cloud_comptes; r public.cloud_reglages;
begin
  if u is null then return jsonb_build_object('connecte', false); end if;
  select * into c from public.cloud_comptes where user_id = u;
  select * into r from public.cloud_reglages where id = 1;
  return jsonb_build_object(
    'connecte', true,
    'quota', public.cloud_quota(u),
    'utilise', public.cloud_utilise(u),
    'suspendu', coalesce(c.suspendu, false), 'motif', c.motif,
    'mineur', coalesce(c.mineur, false), 'accord_parental', coalesce(c.accord_parental, false),
    'recruteur', coalesce(c.recruteur_verifie, false),
    'essai_possible', c.essai_le is null and not exists (select 1 from public.cloud_acces a where a.user_id = u),
    'essai_go', r.essai_go, 'essai_jours', r.essai_jours, 'corbeille_jours', r.corbeille_jours, 'lien_heures_max', r.lien_heures_max,
    'acces', coalesce((select jsonb_agg(jsonb_build_object('source', a.source, 'quota', a.quota, 'fin', a.fin, 'offre', a.offre, 'statut', a.statut, 'valide', public.cloud_acces_valide(a)) order by a.cree_le desc)
                       from public.cloud_acces a where a.user_id = u), '[]'::jsonb),
    'nb', (select count(*) from public.cloud_fichiers f where f.user_id = u and f.statut = 'pret' and f.supprime_le is null),
    'corbeille', (select count(*) from public.cloud_fichiers f where f.user_id = u and f.supprime_le is not null)
  );
end $$;

-- Essai gratuit : une seule fois par compte, si aucun autre accès n'a jamais existé
create or replace function public.cloud_essai() returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); r public.cloud_reglages;
begin
  if u is null then raise exception 'Connectez-vous'; end if;
  select * into r from public.cloud_reglages where id = 1;
  insert into public.cloud_comptes (user_id) values (u) on conflict (user_id) do nothing;
  perform 1 from public.cloud_comptes where user_id = u for update;
  if exists (select 1 from public.cloud_comptes where user_id = u and essai_le is not null) or exists (select 1 from public.cloud_acces a where a.user_id = u) then
    raise exception 'L''essai gratuit a déjà été utilisé sur ce compte';
  end if;
  update public.cloud_comptes set essai_le = now(), maj_le = now() where user_id = u;
  insert into public.cloud_acces (user_id, source, quota, fin, offre, cree_par)
  values (u, 'essai', (r.essai_go * 1073741824)::bigint, now() + make_interval(days => r.essai_jours), 'essai', u);
  insert into public.cloud_journal (proprietaire, par, action, detail) values (u, u, 'essai', r.essai_go || ' Go pendant ' || r.essai_jours || ' jours');
  return public.cloud_etat();
end $$;

-- Code promotionnel ou code club
create or replace function public.cloud_utiliser_code(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); k public.cloud_codes; cl public.cloud_clubs; q bigint; f timestamptz; pris int;
begin
  if u is null then raise exception 'Connectez-vous'; end if;
  select * into k from public.cloud_codes where code = upper(trim(coalesce(p_code, ''))) for update;
  if not found or not k.actif or (k.fin is not null and k.fin <= now()) then raise exception 'Code inconnu ou expiré'; end if;
  if k.utilisations >= k.max_utilisations then raise exception 'Ce code a atteint son nombre d''utilisations'; end if;
  if exists (select 1 from public.cloud_codes_utilises where code = k.code and user_id = u) then raise exception 'Vous avez déjà utilisé ce code'; end if;
  q := k.quota; f := case when k.duree_jours is null then null else now() + make_interval(days => k.duree_jours) end;
  if k.type = 'club' then
    select * into cl from public.cloud_clubs where id = k.club_id for update;
    if not found or cl.statut <> 'actif' or (cl.fin is not null and cl.fin <= now()) then raise exception 'Le pack de ce club n''est pas actif'; end if;
    select count(distinct a.user_id) into pris from public.cloud_acces a where a.club_id = cl.id and a.statut = 'actif';
    if pris >= cl.places then raise exception 'Toutes les places du pack club sont prises : contactez votre club'; end if;
    q := cl.quota_membre; f := cl.fin;
  end if;
  insert into public.cloud_comptes (user_id) values (u) on conflict (user_id) do nothing;
  insert into public.cloud_acces (user_id, source, quota, fin, code, club_id, offre, cree_par)
  values (u, case when k.type = 'club' then 'club' else 'promo' end, q, f, k.code, k.club_id, k.type, u);
  insert into public.cloud_codes_utilises (code, user_id) values (k.code, u);
  update public.cloud_codes set utilisations = utilisations + 1 where code = k.code;
  insert into public.cloud_journal (proprietaire, par, action, detail) values (u, u, 'code', k.code);
  return public.cloud_etat();
end $$;

-- Je déclare être mineur (ou mon tuteur) : protections automatiques
create or replace function public.cloud_profil(p_mineur boolean, p_tuteur text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); c public.cloud_comptes;
begin
  if u is null then raise exception 'Connectez-vous'; end if;
  insert into public.cloud_comptes (user_id) values (u) on conflict (user_id) do nothing;
  select * into c from public.cloud_comptes where user_id = u;
  -- un compte déclaré mineur ne redevient majeur que par l'administrateur
  if c.mineur and not p_mineur then raise exception 'Seul l''administrateur peut lever la protection des mineurs'; end if;
  update public.cloud_comptes set mineur = p_mineur or c.mineur, tuteur_email = coalesce(nullif(lower(trim(p_tuteur)), ''), tuteur_email), maj_le = now() where user_id = u;
  if p_mineur then
    update public.cloud_fichiers set visibilite = 'prive' where user_id = u and visibilite in ('public', 'lien');
  end if;
  return public.cloud_etat();
end $$;

-- Partager un fichier avec une personne (entraîneur) ou un recruteur vérifié
create or replace function public.cloud_partager(p_fichier uuid, p_pour uuid, p_role text, p_jours int default null) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); f public.cloud_fichiers; c public.cloud_comptes;
begin
  select * into f from public.cloud_fichiers where id = p_fichier and user_id = u;
  if not found then raise exception 'Fichier introuvable'; end if;
  if p_pour is null or p_pour = u then raise exception 'Choisissez une autre personne'; end if;
  if p_role not in ('entraineur', 'recruteur') then raise exception 'Rôle inconnu'; end if;
  if p_role = 'recruteur' then
    if not exists (select 1 from public.cloud_comptes r where r.user_id = p_pour and r.recruteur_verifie) then raise exception 'Cette personne n''est pas un recruteur vérifié par BE+'; end if;
    select * into c from public.cloud_comptes where user_id = u;
    if coalesce(c.mineur, false) and not coalesce(c.accord_parental, false) then raise exception 'Compte d''un mineur : le partage avec un recruteur demande l''accord parental validé par BE+'; end if;
  end if;
  if (select count(*) from public.cloud_partages s where s.fichier_id = p_fichier) >= 50 then raise exception '50 personnes au plus par fichier'; end if;
  insert into public.cloud_partages (fichier_id, pour, role, fin)
  values (p_fichier, p_pour, p_role, case when p_jours is null then null else now() + make_interval(days => least(greatest(p_jours, 1), 3650)) end)
  on conflict (fichier_id, pour) do update set role = excluded.role, fin = excluded.fin;
  insert into public.cloud_journal (fichier_id, proprietaire, par, action, detail) values (p_fichier, u, u, 'partage', p_role);
end $$;

-- Liste des recruteurs vérifiés (nom seulement)
create or replace function public.cloud_recruteurs() returns table (user_id uuid, nom text, structure text)
language sql stable security definer set search_path = public, auth as $$
  select c.user_id, coalesce(x.raw_user_meta_data ->> 'name', x.raw_user_meta_data ->> 'full_name', 'Recruteur')::text, c.recruteur_structure
  from public.cloud_comptes c join auth.users x on x.id = c.user_id
  where c.recruteur_verifie and auth.uid() is not null order by 2;
$$;

-- Noms des personnes avec qui je partage (pour l'affichage)
create or replace function public.cloud_noms(ids uuid[]) returns table (user_id uuid, nom text)
language sql stable security definer set search_path = public, auth as $$
  select x.id, coalesce(x.raw_user_meta_data ->> 'name', x.raw_user_meta_data ->> 'full_name', split_part(x.email, '@', 1), 'Membre')::text
  from auth.users x where x.id = any(ids) and auth.uid() is not null
    and (exists (select 1 from public.cloud_partages s join public.cloud_fichiers f on f.id = s.fichier_id where s.pour = x.id and f.user_id = auth.uid())
         or exists (select 1 from public.cloud_partages s join public.cloud_fichiers f on f.id = s.fichier_id where s.pour = auth.uid() and f.user_id = x.id));
$$;

-- ========== 10. Administration ==========
create or replace function public.cloud_admin_comptes() returns table (
  user_id uuid, email text, nom text, quota bigint, utilise bigint, nb bigint, sources text,
  suspendu boolean, motif text, quota_perso bigint, mineur boolean, accord_parental boolean, recruteur boolean, recruteur_structure text, dernier_depot timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return query
  with ids as (select a.user_id from public.cloud_acces a union select c.user_id from public.cloud_comptes c union select f.user_id from public.cloud_fichiers f)
  select i.user_id, lower(x.email)::text, coalesce(x.raw_user_meta_data ->> 'name', x.raw_user_meta_data ->> 'full_name')::text,
    public.cloud_quota(i.user_id), public.cloud_utilise(i.user_id),
    (select count(*) from public.cloud_fichiers f where f.user_id = i.user_id),
    (select string_agg(distinct a.source, ', ') from public.cloud_acces a where a.user_id = i.user_id and public.cloud_acces_valide(a)),
    coalesce(c.suspendu, false), c.motif, c.quota_perso, coalesce(c.mineur, false), coalesce(c.accord_parental, false), coalesce(c.recruteur_verifie, false), c.recruteur_structure,
    (select max(f.cree_le) from public.cloud_fichiers f where f.user_id = i.user_id)
  from ids i join auth.users x on x.id = i.user_id left join public.cloud_comptes c on c.user_id = i.user_id
  order by 5 desc;
end $$;

-- Régler un compte (capacité imposée, suspension, mineur, recruteur)
create or replace function public.cloud_admin_regler(p_user uuid, p_reglages jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  insert into public.cloud_comptes (user_id) values (p_user) on conflict (user_id) do nothing;
  update public.cloud_comptes set
    quota_perso = case when p_reglages ? 'quota_perso' then nullif(p_reglages ->> 'quota_perso', '')::bigint else quota_perso end,
    suspendu = coalesce((p_reglages ->> 'suspendu')::boolean, suspendu),
    motif = case when p_reglages ? 'motif' then p_reglages ->> 'motif' else motif end,
    mineur = coalesce((p_reglages ->> 'mineur')::boolean, mineur),
    accord_parental = coalesce((p_reglages ->> 'accord_parental')::boolean, accord_parental),
    recruteur_verifie = coalesce((p_reglages ->> 'recruteur')::boolean, recruteur_verifie),
    recruteur_structure = case when p_reglages ? 'recruteur_structure' then p_reglages ->> 'recruteur_structure' else recruteur_structure end,
    maj_le = now()
  where user_id = p_user;
  if coalesce((p_reglages ->> 'mineur')::boolean, false) then
    update public.cloud_fichiers set visibilite = 'prive' where user_id = p_user and visibilite in ('public', 'lien');
  end if;
  insert into public.cloud_journal (proprietaire, par, action, detail) values (p_user, auth.uid(), 'admin', left(p_reglages::text, 300));
end $$;

-- Donner un accès à une adresse e-mail (le compte doit exister)
create or replace function public.cloud_admin_donner(p_email text, p_go numeric, p_jours int default null, p_note text default null) returns void
language plpgsql security definer set search_path = public, auth as $$
declare u uuid;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  select id into u from auth.users where lower(email) = lower(trim(p_email)) and deleted_at is null limit 1;
  if u is null then raise exception 'Aucun compte avec cette adresse : la personne doit d''abord créer son compte'; end if;
  if p_go is null or p_go <= 0 then raise exception 'Indiquez une capacité en Go'; end if;
  insert into public.cloud_comptes (user_id) values (u) on conflict (user_id) do nothing;
  insert into public.cloud_acces (user_id, source, quota, fin, note, offre, cree_par)
  values (u, 'admin', (p_go * 1073741824)::bigint, case when p_jours is null then null else now() + make_interval(days => p_jours) end, p_note, 'admin', auth.uid());
  insert into public.cloud_journal (proprietaire, par, action, detail) values (u, auth.uid(), 'admin', 'Accès donné : ' || p_go || ' Go');
end $$;

-- Chiffres du tableau de bord
create or replace function public.cloud_admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.cloud_reglages; total bigint; res jsonb;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  select * into r from public.cloud_reglages where id = 1;
  select coalesce(sum(taille + miniature_taille), 0) into total from public.cloud_fichiers;
  select jsonb_build_object(
    'stockage', total,
    'fichiers', (select count(*) from public.cloud_fichiers where statut = 'pret'),
    'corbeille', (select coalesce(sum(taille + miniature_taille), 0) from public.cloud_fichiers where supprime_le is not null),
    'comptes_actifs', (select count(distinct a.user_id) from public.cloud_acces a where public.cloud_acces_valide(a)),
    'par_source', coalesce((select jsonb_object_agg(s, n) from (select a.source s, count(distinct a.user_id) n from public.cloud_acces a where public.cloud_acces_valide(a) group by a.source) t), '{}'::jsonb),
    'abonnements_actifs', (select count(*) from public.cloud_acces a where a.source = 'abonnement' and public.cloud_acces_valide(a)),
    'depose_30j', (select coalesce(sum(octets), 0) from public.cloud_journal where action = 'depot' and le > now() - interval '30 days'),
    'transfert_30j', (select coalesce(sum(octets), 0) from public.cloud_journal where action in ('ouverture', 'telechargement', 'lien-ouvert', 'export') and le > now() - interval '30 days'),
    'ouvertures_30j', (select count(*) from public.cloud_journal where action in ('ouverture', 'telechargement', 'lien-ouvert') and le > now() - interval '30 days'),
    'cout_mois', round((greatest(total / 1073741824.0 - 10, 0) * r.cout_go_mois + r.cout_operations_mois)::numeric, 2),
    'cout_go_mois', r.cout_go_mois,
    'revenus_achats', (select coalesce(sum(montant), 0) from public.cloud_acces where source = 'achat'),
    'revenus_abonnements_mois', (select coalesce(sum(case when s.periode = 'an' then s.montant / 12 else s.montant end), 0)
        from public.abonnements s where s.formule like 'cloud-%' and s.statut in ('active', 'trialing', 'past_due') and not s.cadeau),
    'revenus_clubs', (select coalesce(sum(montant), 0) from public.cloud_clubs),
    'signalements', (select count(*) from public.cloud_signalements where statut = 'ouvert'),
    'incidents', (select count(*) from public.cloud_incidents where statut = 'ouvert'),
    'reglages', to_jsonb(r)
  ) into res;
  return res;
end $$;

-- Les plus gros fichiers d'un compte (taille, type, date : sans le nom ni le contenu)
create or replace function public.cloud_admin_gros(p_user uuid) returns table (categorie text, mime text, taille bigint, cree_le timestamptz, corbeille boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return query select f.categorie, f.mime, f.taille + f.miniature_taille, f.cree_le, f.supprime_le is not null
    from public.cloud_fichiers f where f.user_id = p_user order by 3 desc limit 10;
end $$;

-- Droits d'exécution
do $$
declare f text;
begin
  foreach f in array array['cloud_etat()', 'cloud_essai()', 'cloud_utiliser_code(text)', 'cloud_profil(boolean, text)', 'cloud_partager(uuid, uuid, text, int)',
    'cloud_recruteurs()', 'cloud_noms(uuid[])', 'cloud_admin_comptes()', 'cloud_admin_regler(uuid, jsonb)', 'cloud_admin_donner(text, numeric, int, text)',
    'cloud_admin_stats()', 'cloud_admin_gros(uuid)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  foreach f in array array['cloud_acces_valide(public.cloud_acces)', 'cloud_quota(uuid)', 'cloud_utilise(uuid)', 'cloud_peut_voir(uuid, uuid)',
    'cloud_staff_club(text, uuid)', 'cloud_membre_club(text, uuid)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
    execute 'grant execute on function public.' || f || ' to service_role';
  end loop;
end $$;
-- cloud_peut_voir sert aux règles de lecture : appelable par les comptes connectés
grant execute on function public.cloud_peut_voir(uuid, uuid) to authenticated;

-- ========== Liens et articles enregistrés dans Ma trajectoire ==========
-- Un article de BE+ ou d'un journal, une page de club, une vidéo YouTube… : rien n'est copié, seule la fiche est gardée.
-- Ne compte pas dans la capacité. Mêmes règles de partage que les fichiers.
create or replace function public.cloud_ajouter_lien(p jsonb) returns public.cloud_fichiers
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); n public.cloud_fichiers; i uuid := gen_random_uuid();
        adr text := trim(coalesce(p->>'url', '')); img text := nullif(trim(coalesce(p->>'image', '')), '');
        cat text := coalesce(nullif(p->>'categorie', ''), 'lien'); titre text := left(trim(coalesce(p->>'nom', '')), 200);
begin
  if u is null then raise exception 'Connectez-vous'; end if;
  if public.cloud_quota(u) <= 0 then raise exception 'Ouvrez d''abord votre espace BE+ Cloud (essai gratuit possible)'; end if;
  if adr !~* '^https?://[^ ]+$' or char_length(adr) > 2000 then raise exception 'Adresse invalide : elle doit commencer par https://'; end if;
  if img is not null and (img !~* '^https://[^ ]+$' or char_length(img) > 2000) then img := null; end if;
  if cat not in ('article', 'lien', 'match', 'entrainement', 'compilation', 'photo', 'analyse', 'sequence', 'stats', 'pdf', 'cv', 'programme', 'rapport', 'autre') then cat := 'lien'; end if;
  if titre = '' then titre := left(regexp_replace(adr, '^https?://(www\.)?', ''), 200); end if;
  if (select count(*) from public.cloud_fichiers where user_id = u and url is not null) >= 5000 then raise exception '5 000 liens au plus'; end if;
  insert into public.cloud_fichiers (id, user_id, cle, nom, mime, taille, categorie, url, image, statut, source,
    dossier, saison, discipline, club, competition, rencontre, joueur, type_perf, date_evt, description, tags, etape, etape_type, tags_auto)
  values (i, u, 'lien/' || u || '/' || i, titre, 'text/uri-list', 0, cat, adr, img, 'pret',
    case when cat = 'article' then 'article' else 'lien' end,
    nullif(left(p->>'dossier', 120), ''), nullif(left(p->>'saison', 12), ''), nullif(left(p->>'discipline', 40), ''), nullif(left(p->>'club', 80), ''),
    nullif(left(p->>'competition', 80), ''), nullif(left(p->>'rencontre', 120), ''), nullif(left(p->>'joueur', 80), ''), nullif(left(p->>'type_perf', 60), ''),
    case when coalesce(p->>'date_evt', '') ~ '^\d{4}-\d{2}-\d{2}$' then (p->>'date_evt')::date else null end,
    nullif(left(p->>'description', 2000), ''),
    coalesce((select array_agg(distinct left(lower(trim(t)), 30)) from jsonb_array_elements_text(coalesce(p->'tags', '[]'::jsonb)) t where trim(t) <> ''), '{}'),
    nullif(left(p->>'etape', 40), ''), case when p->>'etape_type' in ('match', 'perf', 'carriere', 'objectif') then p->>'etape_type' else null end,
    array[case when cat = 'article' then 'article' else 'lien' end, lower(split_part(regexp_replace(adr, '^https?://(www\.)?', ''), '/', 1))])
  returning * into n;
  insert into public.cloud_journal (fichier_id, proprietaire, par, action) values (n.id, u, u, 'depot');
  return n;
end $$;
revoke all on function public.cloud_ajouter_lien(jsonb) from public, anon;
grant execute on function public.cloud_ajouter_lien(jsonb) to authenticated;
