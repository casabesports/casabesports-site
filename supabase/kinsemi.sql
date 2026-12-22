-- ================================================================
-- BE+ × KINSEMI : RSE et financement du sport (décembre 2026)
--   Un espace où les entreprises financent le développement des clubs et des sportifs.
--
--   1. Projets à financer : les clubs publient leurs besoins (équipements, formation, jeunes, inclusion, vidéo,
--      accès BE+…), l'administrateur relit puis publie au catalogue.
--   2. Engagements : sponsoring, mécénat (seulement si le porteur est vérifié éligible), don en nature,
--      accès BE+ financés. Chaque soutien crée une ligne dans le registre des intermédiations (ecosysteme.sql).
--   3. Accès financés : une entreprise offre BE+ Carrière, POTENTIEL ou l'analyse vidéo pro à un club entier
--      ou à une sélection de sportifs. L'activation réutilise le système existant des offres
--      (admin_offrir / admin_retirer_offre de postes-notifications.sql) : aucun nouveau type d'abonnement.
--   4. Justificatifs et livrables, mesure de la visibilité (compteurs anonymes), rapport d'impact RSE,
--      tableau de bord de l'entreprise.
--
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller tout ce fichier › Run.
-- À lancer APRÈS supabase/ecosysteme.sql (et donc administration.sql) et postes-notifications.sql.
-- Le script peut être relancé sans risque. Le module « kinsemi » reste à l'état choisi dans Écosystème BE+
-- (« Projet » au départ : vous seul voyez l'espace).
--
-- Règles tenues par la base (pas seulement par le site) :
--   • tant que le module n'est pas ouvert, seul l'administrateur lit ou écrit quoi que ce soit ici ;
--   • un club ne publie jamais seul : il soumet, l'administrateur publie ;
--   • une entreprise ne voit que ses propres engagements, jamais ceux d'une autre ;
--   • mécénat : refusé tant que le porteur n'est pas marqué « éligible » par l'administrateur ; la ligne du
--     registre est marquée « réglementée » (aucune rémunération de BE+ sans validation juridique) ;
--     BE+ n'émet jamais de reçu fiscal : c'est le club bénéficiaire qui le fait ;
--   • un bénéficiaire d'accès financé doit accepter ; l'entreprise ne voit son nom que s'il l'accepte,
--     jamais celui d'un mineur ; un mineur n'est activé qu'avec l'accord parental validé (be_carriere) ;
--   • aucun paiement en ligne ici : les montants sont déclaratifs (conventions, factures hors site).
-- ================================================================

do $$ begin
  if to_regclass('public.be_modules') is null or to_regclass('public.be_intermediations') is null then
    raise exception 'Lancez d''abord supabase/ecosysteme.sql (tables be_modules et be_intermediations absentes).';
  end if;
end $$;

-- Le module existe déjà (ecosysteme.sql) ; on le recrée seulement s'il manque, sans toucher à son état.
insert into public.be_modules (id, nom, famille, description, partenaire, ordre) values
  ('kinsemi', 'RSE et financement sportif', 'partenaire', 'Projets de clubs à financer, sponsoring, mécénat si applicable, accès BE+ financés, rapport d''impact.', 'KINSEMI', 100)
on conflict (id) do nothing;

-- Accès autorisé à l'espace RSE pour la personne connectée (admin toujours ; sinon module ouvert)
create or replace function public.rse_ouvert() returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or public.be_module_ouvert('kinsemi');
$$;

-- ========== 1. Projets à financer ==========
create table if not exists public.rse_projets (
  id uuid primary key default gen_random_uuid(),
  ref text unique,
  org_id uuid references public.be_organisations (id) on delete set null,     -- organisation « club » porteuse (facultatif)
  porteur_id uuid default auth.uid() references auth.users (id) on delete set null,
  club_nom text not null check (length(club_nom) between 2 and 120),
  club_vestiaire text check (length(coalesce(club_vestiaire, '')) <= 60),     -- identifiant du club dans le Vestiaire (pour « club entier »)
  structure text not null default 'association' check (structure in ('association', 'societe', 'collectivite', 'autre')),
  titre text not null check (length(titre) between 3 and 140),
  resume text check (length(coalesce(resume, '')) <= 3000),
  categorie text not null default 'equipement' check (categorie in ('equipement', 'acces_be', 'audiovisuel', 'formation', 'inclusion', 'jeunes', 'evenement', 'autre')),
  acces_module text check (acces_module in ('carriere', 'potentiel', 'analyse-video')),   -- si categorie = acces_be
  discipline text check (length(coalesce(discipline, '')) <= 60),
  territoire text check (length(coalesce(territoire, '')) <= 120),
  public_jeunes boolean not null default false,
  public_inclusion boolean not null default false,
  beneficiaires_prevus int check (beneficiaires_prevus between 0 and 100000),
  montant_besoin numeric(12, 2) not null default 0 check (montant_besoin between 0 and 10000000),
  echeance date,
  contreparties text check (length(coalesce(contreparties, '')) <= 2000),     -- ce que le club propose (logo maillot, panneau, invitation…)
  impact jsonb not null default '{}'::jsonb check (octet_length(impact::text) <= 8000),   -- indicateurs DÉCLARÉS par le club
  impact_verifie boolean not null default false,                               -- l'administrateur a vu les justificatifs
  image text check (length(coalesce(image, '')) <= 500),
  mecenat_eligible text not null default 'non_verifie' check (mecenat_eligible in ('non_verifie', 'eligible', 'non_eligible')),
  statut text not null default 'brouillon' check (statut in ('brouillon', 'soumis', 'publie', 'finance', 'realise', 'refuse', 'archive')),
  note_admin text check (length(coalesce(note_admin, '')) <= 2000),           -- motif de refus, conseils (visible du porteur)
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
create index if not exists rse_projets_statut on public.rse_projets (statut);
create sequence if not exists public.rse_projets_seq;
alter table public.rse_projets enable row level security;

-- Peut gérer ce projet ? (admin, porteur, ou membre du club avec la permission « projets »)
create or replace function public.rse_projet_gere(p public.rse_projets) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or (public.rse_ouvert() and (p.porteur_id = auth.uid() or (p.org_id is not null and public.be_org_peut(p.org_id, 'projets'))));
$$;

create or replace function public.rse_projets_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.ref is null then new.ref := 'RSE-P-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.rse_projets_seq')::text, 4, '0'); end if;
  if new.categorie <> 'acces_be' then new.acces_module := null; end if;
  new.maj_le := now();
  if public.est_admin() then return new; end if;
  if not public.rse_ouvert() then raise exception 'L''espace RSE n''est pas encore ouvert'; end if;
  if tg_op = 'INSERT' then
    new.porteur_id := auth.uid();
    if new.org_id is not null and not public.be_org_peut(new.org_id, 'projets') then raise exception 'Vous ne gérez pas les projets de cette organisation'; end if;
    new.mecenat_eligible := 'non_verifie'; new.impact_verifie := false; new.note_admin := null;
  else
    if old.statut not in ('brouillon', 'soumis', 'refuse') then raise exception 'Projet déjà publié : écrivez à BE+ pour le modifier'; end if;
    new.porteur_id := old.porteur_id; new.org_id := old.org_id; new.ref := old.ref;
    new.mecenat_eligible := old.mecenat_eligible; new.impact_verifie := old.impact_verifie; new.note_admin := old.note_admin;
  end if;
  -- le club enregistre un brouillon ou soumet ; seul l'administrateur publie
  if new.statut not in ('brouillon', 'soumis') then new.statut := 'soumis'; end if;
  return new;
end $$;
drop trigger if exists rse_projets_garde on public.rse_projets;
create trigger rse_projets_garde before insert or update on public.rse_projets for each row execute function public.rse_projets_garde();

drop policy if exists "rse projets lecture" on public.rse_projets;
create policy "rse projets lecture" on public.rse_projets for select to authenticated using (public.rse_projet_gere(rse_projets));
drop policy if exists "rse projets ajout" on public.rse_projets;
create policy "rse projets ajout" on public.rse_projets for insert to authenticated with check (public.est_admin() or public.rse_ouvert());
drop policy if exists "rse projets modif" on public.rse_projets;
create policy "rse projets modif" on public.rse_projets for update to authenticated using (public.rse_projet_gere(rse_projets)) with check (public.rse_projet_gere(rse_projets));
drop policy if exists "rse projets suppression" on public.rse_projets;
create policy "rse projets suppression" on public.rse_projets for delete to authenticated
  using (public.est_admin() or (public.rse_projet_gere(rse_projets) and statut in ('brouillon', 'refuse')));
grant select, insert, update, delete on public.rse_projets to authenticated;
revoke all on public.rse_projets from anon;

-- ========== 2. Engagements des entreprises ==========
create table if not exists public.rse_engagements (
  id uuid primary key default gen_random_uuid(),
  ref text unique,
  projet_id uuid references public.rse_projets (id) on delete restrict,
  financeur_org uuid not null references public.be_organisations (id) on delete restrict,
  type text not null default 'sponsoring' check (type in ('sponsoring', 'mecenat', 'nature', 'acces')),
  montant numeric(12, 2) not null default 0 check (montant between 0 and 10000000),
  montant_verse numeric(12, 2) not null default 0 check (montant_verse >= 0),
  statut text not null default 'intention' check (statut in ('intention', 'proposition', 'convention', 'verse', 'livre', 'clos', 'annule')),
  message text check (length(coalesce(message, '')) <= 2000),                  -- mot de l'entreprise au club
  contreparties text check (length(coalesce(contreparties, '')) <= 2000),     -- sponsoring : visibilité négociée
  mention text check (length(coalesce(mention, '')) <= 120),                   -- « Avec le soutien de … » affiché si autorisé
  afficher_soutien boolean not null default false,
  justificatifs text check (length(coalesce(justificatifs, '')) <= 4000),     -- n° de convention, facture, reçu fiscal émis par le club
  livrables jsonb not null default '[]'::jsonb check (jsonb_typeof(livrables) = 'array' and octet_length(livrables::text) <= 40000),
  date_convention date,
  date_versement date,
  intermediation_id uuid references public.be_intermediations (id) on delete set null,
  cree_par uuid default auth.uid() references auth.users (id) on delete set null,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
create index if not exists rse_engagements_projet on public.rse_engagements (projet_id);
create index if not exists rse_engagements_org on public.rse_engagements (financeur_org);
create sequence if not exists public.rse_engagements_seq;
alter table public.rse_engagements enable row level security;

create or replace function public.rse_engagements_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare p public.rse_projets;
begin
  if new.ref is null then new.ref := 'RSE-E-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.rse_engagements_seq')::text, 4, '0'); end if;
  if new.projet_id is null and new.type <> 'acces' then raise exception 'Un soutien porte sur un projet (sauf un accès BE+ financé)'; end if;
  if new.projet_id is not null then select * into p from public.rse_projets where id = new.projet_id; end if;
  if new.type = 'mecenat' and new.statut <> 'annule' and coalesce(p.mecenat_eligible, 'non_verifie') <> 'eligible' then
    raise exception 'Mécénat impossible : le porteur n''est pas vérifié éligible (association d''intérêt général, rescrit…). Choisissez « sponsoring » ou faites vérifier l''éligibilité.';
  end if;
  if new.montant_verse > new.montant and new.montant > 0 then raise exception 'Le montant versé dépasse le montant engagé'; end if;
  new.maj_le := now();
  return new;
end $$;
drop trigger if exists rse_engagements_garde on public.rse_engagements;
create trigger rse_engagements_garde before insert or update on public.rse_engagements for each row execute function public.rse_engagements_garde();

-- Lecture : admin, l'entreprise financeuse (ses collaborateurs autorisés), le club du projet
create or replace function public.rse_engagement_visible(e public.rse_engagements) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or (public.rse_ouvert() and (
    public.be_org_peut(e.financeur_org, 'projets') or public.be_org_peut(e.financeur_org, 'tableau')
    or exists (select 1 from public.rse_projets p where p.id = e.projet_id and (p.porteur_id = auth.uid() or (p.org_id is not null and public.be_org_peut(p.org_id, 'projets'))))));
$$;
drop policy if exists "rse engagements lecture" on public.rse_engagements;
create policy "rse engagements lecture" on public.rse_engagements for select to authenticated using (public.rse_engagement_visible(rse_engagements));
drop policy if exists "rse engagements admin" on public.rse_engagements;
create policy "rse engagements admin" on public.rse_engagements for all to authenticated using (public.est_admin()) with check (public.est_admin());
grant select, insert, update, delete on public.rse_engagements to authenticated;
revoke all on public.rse_engagements from anon;

-- Une entreprise propose son soutien à un projet publié (ou un accès financé) :
-- crée l'engagement « intention » + la ligne du registre des intermédiations (mise en relation BE+).
create or replace function public.rse_soutenir(p_projet uuid, p_org uuid, p_type text, p_montant numeric, p_message text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare p public.rse_projets; g public.be_organisations; k uuid; eid uuid; iid uuid;
begin
  if not public.rse_ouvert() then raise exception 'L''espace RSE n''est pas encore ouvert'; end if;
  if not (public.est_admin() or public.be_org_peut(p_org, 'projets')) then raise exception 'Vous ne pouvez pas engager cette entreprise'; end if;
  select * into g from public.be_organisations where id = p_org;
  if g.id is null or g.statut not in ('pilote', 'actif') then raise exception 'Organisation inconnue ou suspendue'; end if;
  if p_type not in ('sponsoring', 'mecenat', 'nature', 'acces') then raise exception 'Type de soutien inconnu'; end if;
  if p_projet is not null then
    select * into p from public.rse_projets where id = p_projet;
    if p.id is null or p.statut not in ('publie', 'finance') then raise exception 'Ce projet n''est pas ouvert au financement'; end if;
  end if;
  insert into public.rse_engagements (projet_id, financeur_org, type, montant, message, statut)
    values (p_projet, p_org, p_type, greatest(coalesce(p_montant, 0), 0), nullif(left(trim(coalesce(p_message, '')), 2000), ''), 'intention')
    returning id into eid;
  -- partenaire concerné dans le registre : l'organisation reliée au module KINSEMI, s'il y en a une
  select o.id into k from public.be_organisations o where 'kinsemi' = any (o.modules) and o.statut in ('pilote', 'actif') order by o.cree_le limit 1;
  insert into public.be_intermediations (origine, module_id, org_id, partie_a, partie_b, etat, prestation, montant_genere, reglementee, notes)
    values ('partenaire', 'kinsemi', k, left(g.nom, 200), left(coalesce(p.club_nom, 'Accès BE+ financé'), 200), 'ouverte',
      left(coalesce(p.titre, 'Accès BE+ financé') || ' (' || p_type || ')', 1000), 0,
      p_type = 'mecenat',     -- mécénat : aucune rémunération de BE+ sans validation juridique (trigger du registre)
      'Créé automatiquement par l''espace RSE (engagement ' || eid || '). Montant annoncé : ' || coalesce(p_montant, 0) || ' €.')
    returning id into iid;
  update public.rse_engagements set intermediation_id = iid where id = eid;
  return eid;
end $$;
grant execute on function public.rse_soutenir(uuid, uuid, text, numeric, text) to authenticated;

-- L'entreprise retire son intention (tant que rien n'est signé)
create or replace function public.rse_annuler_intention(p_engagement uuid) returns void
language plpgsql security definer set search_path = public as $$
declare e public.rse_engagements;
begin
  select * into e from public.rse_engagements where id = p_engagement;
  if e.id is null then raise exception 'Engagement introuvable'; end if;
  if not (public.est_admin() or (public.rse_ouvert() and public.be_org_peut(e.financeur_org, 'projets'))) then raise exception 'Accès refusé'; end if;
  if e.statut not in ('intention', 'proposition') then raise exception 'Engagement déjà signé : écrivez à BE+'; end if;
  update public.rse_engagements set statut = 'annule' where id = p_engagement;
  if e.intermediation_id is not null then update public.be_intermediations set etat = 'perdue' where id = e.intermediation_id and etat in ('ouverte', 'negociation'); end if;
end $$;
grant execute on function public.rse_annuler_intention(uuid) to authenticated;

-- Le club dépose un livrable ou un justificatif (photo de l'équipement, facture, attestation, reçu fiscal émis par le club…)
create or replace function public.rse_ajouter_livrable(p_engagement uuid, p_titre text, p_lien text default null, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare e public.rse_engagements; ok boolean;
begin
  select * into e from public.rse_engagements where id = p_engagement;
  if e.id is null then raise exception 'Engagement introuvable'; end if;
  ok := public.est_admin() or (public.rse_ouvert() and exists (select 1 from public.rse_projets p where p.id = e.projet_id
    and (p.porteur_id = auth.uid() or (p.org_id is not null and public.be_org_peut(p.org_id, 'projets')))));
  if not ok then raise exception 'Seul le club bénéficiaire dépose les livrables'; end if;
  if coalesce(trim(p_titre), '') = '' then raise exception 'Donnez un titre au livrable'; end if;
  if p_lien is not null and p_lien <> '' and p_lien !~ '^https://' then raise exception 'Le lien doit commencer par https://'; end if;
  if jsonb_array_length(e.livrables) >= 50 then raise exception '50 livrables maximum'; end if;
  update public.rse_engagements set livrables = livrables || jsonb_build_array(jsonb_build_object(
    'titre', left(trim(p_titre), 160), 'lien', nullif(left(trim(coalesce(p_lien, '')), 500), ''), 'note', nullif(left(trim(coalesce(p_note, '')), 600), ''),
    'date', to_char(now(), 'YYYY-MM-DD'), 'valide', false)) where id = p_engagement;
end $$;
grant execute on function public.rse_ajouter_livrable(uuid, text, text, text) to authenticated;

-- ========== 3. Accès BE+ financés (club entier ou sélection de sportifs) ==========
create table if not exists public.rse_acces (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references public.rse_engagements (id) on delete cascade,
  module text not null check (module in ('carriere', 'potentiel', 'analyse-video')),
  formule text not null check (formule ~ '^[a-z0-9-]{2,30}$'),   -- formule donnée par admin_offrir (carriere-premium, potentiel-pro, ar-pro, club-pro-video…)
  portee text not null default 'selection' check (portee in ('club', 'selection')),
  club_vestiaire text check (length(coalesce(club_vestiaire, '')) <= 60),
  places int not null default 10 check (places between 1 and 5000),
  debut date not null default current_date,
  fin date not null default (current_date + 365),
  statut text not null default 'prevu' check (statut in ('prevu', 'actif', 'termine', 'annule')),
  cree_le timestamptz not null default now(),
  check (fin > debut)
);
create table if not exists public.rse_beneficiaires (
  id uuid primary key default gen_random_uuid(),
  acces_id uuid not null references public.rse_acces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  statut text not null default 'invite' check (statut in ('invite', 'accepte', 'actif', 'refuse', 'retire')),
  partage_financeur boolean not null default false,     -- accepte que l'entreprise voie son nom
  mineur boolean not null default false,
  abonnement_id bigint,                                 -- ligne d'abonnements créée par admin_offrir
  invite_le timestamptz not null default now(),
  repondu_le timestamptz,
  active_le timestamptz,
  unique (acces_id, user_id)
);
alter table public.rse_acces enable row level security;
alter table public.rse_beneficiaires enable row level security;

drop policy if exists "rse acces lecture" on public.rse_acces;
create policy "rse acces lecture" on public.rse_acces for select to authenticated
  using (exists (select 1 from public.rse_engagements e where e.id = engagement_id and public.rse_engagement_visible(e)));
drop policy if exists "rse acces admin" on public.rse_acces;
create policy "rse acces admin" on public.rse_acces for all to authenticated using (public.est_admin()) with check (public.est_admin());
-- Bénéficiaires : la personne elle-même et l'admin seulement (l'entreprise passe par rse_tableau, anonymisé)
drop policy if exists "rse benef lecture" on public.rse_beneficiaires;
create policy "rse benef lecture" on public.rse_beneficiaires for select to authenticated using (public.est_admin() or user_id = auth.uid());
drop policy if exists "rse benef admin" on public.rse_beneficiaires;
create policy "rse benef admin" on public.rse_beneficiaires for all to authenticated using (public.est_admin()) with check (public.est_admin());
grant select, insert, update, delete on public.rse_acces, public.rse_beneficiaires to authenticated;
revoke all on public.rse_acces, public.rse_beneficiaires from anon;

create or replace function public.rse_places_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare a public.rse_acces; n int;
begin
  select * into a from public.rse_acces where id = new.acces_id;
  select count(*) into n from public.rse_beneficiaires b where b.acces_id = new.acces_id and b.statut in ('invite', 'accepte', 'actif') and b.id <> new.id;
  if new.statut in ('invite', 'accepte', 'actif') and n >= a.places then raise exception 'Toutes les places financées sont prises (%).', a.places; end if;
  return new;
end $$;
drop trigger if exists rse_places_garde on public.rse_beneficiaires;
create trigger rse_places_garde before insert or update of statut on public.rse_beneficiaires for each row execute function public.rse_places_garde();

-- Admin : inviter une personne par son e-mail (compte BE+ existant)
create or replace function public.rse_inviter(p_acces uuid, p_email text) returns text
language plpgsql security definer set search_path = public, auth as $$
declare u uuid; m boolean;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  select id into u from auth.users where lower(email) = lower(trim(p_email)) and deleted_at is null limit 1;
  if u is null then return 'Aucun compte BE+ avec l''adresse ' || trim(p_email); end if;
  select coalesce((select c.mineur from public.be_carriere c where c.user_id = u), false) into m;
  insert into public.rse_beneficiaires (acces_id, user_id, mineur) values (p_acces, u, m) on conflict (acces_id, user_id) do nothing;
  return 'Invité';
end $$;
grant execute on function public.rse_inviter(uuid, text) to authenticated;

-- Admin : inviter tout le club (membres validés du Vestiaire : joueurs et encadrants ; section jeunes = mineurs)
create or replace function public.rse_inviter_club(p_acces uuid) returns int
language plpgsql security definer set search_path = public as $$
declare a public.rse_acces; n int := 0; r record;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  select * into a from public.rse_acces where id = p_acces;
  if a.id is null or coalesce(a.club_vestiaire, '') = '' then raise exception 'Indiquez le club du Vestiaire pour cet accès'; end if;
  if to_regclass('public.vestiaire_membres') is null then raise exception 'Le Vestiaire n''est pas installé (supabase/vestiaire.sql)'; end if;
  for r in execute 'select distinct user_id, bool_or(section = ''jeunes'') as jeune from public.vestiaire_membres
      where club = $1 and statut = ''valide'' and qualite in (''joueur'', ''encadrant'') group by user_id' using a.club_vestiaire loop
    begin
      insert into public.rse_beneficiaires (acces_id, user_id, mineur) values (p_acces, r.user_id, r.jeune or coalesce((select c.mineur from public.be_carriere c where c.user_id = r.user_id), false))
        on conflict (acces_id, user_id) do nothing;
      if found then n := n + 1; end if;
    exception when raise_exception then exit;   -- plus de places : on s'arrête
    end;
  end loop;
  return n;
end $$;
grant execute on function public.rse_inviter_club(uuid) to authenticated;

-- Le bénéficiaire répond à l'invitation
create or replace function public.rse_repondre_invitation(p_id uuid, p_accepte boolean, p_partage boolean default false) returns text
language plpgsql security definer set search_path = public as $$
declare b public.rse_beneficiaires;
begin
  select * into b from public.rse_beneficiaires where id = p_id and user_id = auth.uid();
  if b.id is null then raise exception 'Invitation introuvable'; end if;
  if b.statut not in ('invite', 'accepte', 'refuse') then return b.statut; end if;
  update public.rse_beneficiaires set statut = case when p_accepte then 'accepte' else 'refuse' end,
    partage_financeur = coalesce(p_accepte and p_partage and not b.mineur, false), repondu_le = now() where id = p_id;
  return case when p_accepte then 'accepte' else 'refuse' end;
end $$;
grant execute on function public.rse_repondre_invitation(uuid, boolean, boolean) to authenticated;

-- Mes invitations (bénéficiaire)
create or replace function public.rse_mes_invitations()
returns table (id uuid, statut text, module text, debut date, fin date, financeur text, projet text, partage_financeur boolean, mineur boolean)
language sql stable security definer set search_path = public as $$
  select b.id, b.statut, a.module, a.debut, a.fin, g.nom, p.titre, b.partage_financeur, b.mineur
  from public.rse_beneficiaires b join public.rse_acces a on a.id = b.acces_id join public.rse_engagements e on e.id = a.engagement_id
    join public.be_organisations g on g.id = e.financeur_org left join public.rse_projets p on p.id = e.projet_id
  where b.user_id = auth.uid() and a.statut <> 'annule' order by b.invite_le desc;
$$;
grant execute on function public.rse_mes_invitations() to authenticated;

-- Admin : activer les accès acceptés (réutilise admin_offrir : l'accès apparaît dans Mon espace › Abonnement, « offert »)
create or replace function public.rse_activer(p_acces uuid) returns int
language plpgsql security definer set search_path = public as $$
declare a public.rse_acces; b record; n int := 0; abo bigint;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  if not exists (select 1 from pg_proc where proname = 'admin_offrir' and pronamespace = 'public'::regnamespace) then
    raise exception 'Lancez d''abord supabase/postes-notifications.sql (fonction admin_offrir absente)';
  end if;
  select * into a from public.rse_acces where id = p_acces;
  if a.id is null or a.statut = 'annule' then raise exception 'Accès introuvable ou annulé'; end if;
  if a.fin <= current_date then raise exception 'La période de cet accès est terminée'; end if;
  for b in select x.* from public.rse_beneficiaires x where x.acces_id = p_acces and x.statut = 'accepte' loop
    -- mineur : seulement avec l'accord parental validé par BE+
    if b.mineur and not coalesce((select c.accord_parental from public.be_carriere c where c.user_id = b.user_id), false) then continue; end if;
    abo := public.admin_offrir(b.user_id, a.formule, (a.fin::timestamp + interval '23 hours 59 minutes') at time zone 'Europe/Paris');
    update public.rse_beneficiaires set statut = 'actif', abonnement_id = abo, active_le = now() where id = b.id;
    n := n + 1;
  end loop;
  update public.rse_acces set statut = 'actif' where id = p_acces and statut = 'prevu' and n > 0;
  return n;
end $$;
grant execute on function public.rse_activer(uuid) to authenticated;

-- Admin : retirer un bénéficiaire (réutilise admin_retirer_offre)
create or replace function public.rse_retirer(p_benef uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b public.rse_beneficiaires;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  select * into b from public.rse_beneficiaires where id = p_benef;
  if b.id is null then raise exception 'Bénéficiaire introuvable'; end if;
  if b.abonnement_id is not null and exists (select 1 from public.abonnements where id = b.abonnement_id and offert_admin and statut <> 'canceled') then
    perform public.admin_retirer_offre(b.abonnement_id);
  end if;
  update public.rse_beneficiaires set statut = 'retire' where id = p_benef;
end $$;
grant execute on function public.rse_retirer(uuid) to authenticated;

-- Admin : bénéficiaires avec e-mail (pour la gestion)
create or replace function public.rse_admin_beneficiaires(p_acces uuid)
returns table (id uuid, user_id uuid, email text, nom text, statut text, partage_financeur boolean, mineur boolean, accord_parental boolean, invite_le timestamptz, active_le timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return query select b.id, b.user_id, lower(u.email)::text, coalesce(u.raw_user_meta_data ->> 'name', u.raw_user_meta_data ->> 'full_name')::text, b.statut, b.partage_financeur, b.mineur,
    coalesce((select c.accord_parental from public.be_carriere c where c.user_id = b.user_id), false), b.invite_le, b.active_le
  from public.rse_beneficiaires b join auth.users u on u.id = b.user_id where b.acces_id = p_acces order by b.invite_le;
end $$;
grant execute on function public.rse_admin_beneficiaires(uuid) to authenticated;

-- ========== 4. Visibilité obtenue (compteurs anonymes, sans identité) ==========
create table if not exists public.rse_visibilite (
  engagement_id uuid not null references public.rse_engagements (id) on delete cascade,
  jour date not null default current_date,
  canal text not null check (canal in ('page', 'article', 'direct', 'gazette', 'reseaux', 'evenement', 'autre')),
  vues int not null default 0 check (vues >= 0),
  clics int not null default 0 check (clics >= 0),
  saisie_admin boolean not null default false,          -- chiffre saisi à la main (Gazette papier, réseaux sociaux…) = déclaré
  primary key (engagement_id, jour, canal, saisie_admin)
);
alter table public.rse_visibilite enable row level security;
drop policy if exists "rse visibilite lecture" on public.rse_visibilite;
create policy "rse visibilite lecture" on public.rse_visibilite for select to authenticated
  using (exists (select 1 from public.rse_engagements e where e.id = engagement_id and public.rse_engagement_visible(e)));
drop policy if exists "rse visibilite admin" on public.rse_visibilite;
create policy "rse visibilite admin" on public.rse_visibilite for all to authenticated using (public.est_admin()) with check (public.est_admin());
grant select, insert, update, delete on public.rse_visibilite to authenticated;
revoke all on public.rse_visibilite from anon;

-- Le site compte un affichage ou un clic sur la mention « Avec le soutien de » (aucune donnée personnelle)
create or replace function public.rse_compter(p_engagement uuid, p_canal text, p_clic boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_canal not in ('page', 'article', 'direct', 'evenement', 'autre') then return; end if;
  if not exists (select 1 from public.rse_engagements e where e.id = p_engagement and e.afficher_soutien and e.statut in ('convention', 'verse', 'livre', 'clos')) then return; end if;
  insert into public.rse_visibilite (engagement_id, canal, vues, clics) values (p_engagement, p_canal, case when p_clic then 0 else 1 end, case when p_clic then 1 else 0 end)
    on conflict (engagement_id, jour, canal, saisie_admin) do update set vues = public.rse_visibilite.vues + excluded.vues, clics = public.rse_visibilite.clics + excluded.clics;
end $$;
grant execute on function public.rse_compter(uuid, text, boolean) to anon, authenticated;

-- ========== 5. Catalogue, tableau de bord entreprise, rapport d'impact ==========
-- Catalogue des projets publiés (sans porteur ni note interne), avec le total déjà engagé
drop function if exists public.rse_catalogue();
create or replace function public.rse_catalogue()
returns table (id uuid, ref text, club_nom text, structure text, titre text, resume text, categorie text, acces_module text, discipline text, territoire text,
  public_jeunes boolean, public_inclusion boolean, beneficiaires_prevus int, montant_besoin numeric, montant_engage numeric, echeance date, contreparties text,
  impact jsonb, impact_verifie boolean, image text, mecenat_eligible boolean, statut text, soutiens jsonb)
language sql stable security definer set search_path = public as $$
  select p.id, p.ref, p.club_nom, p.structure, p.titre, p.resume, p.categorie, p.acces_module, p.discipline, p.territoire, p.public_jeunes, p.public_inclusion,
    p.beneficiaires_prevus, p.montant_besoin,
    coalesce((select sum(e.montant) from public.rse_engagements e where e.projet_id = p.id and e.statut in ('convention', 'verse', 'livre', 'clos')), 0),
    p.echeance, p.contreparties, p.impact, p.impact_verifie, p.image, p.mecenat_eligible = 'eligible', p.statut,
    coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'nom', coalesce(e.mention, g.nom))) from public.rse_engagements e join public.be_organisations g on g.id = e.financeur_org
      where e.projet_id = p.id and e.afficher_soutien and e.statut in ('convention', 'verse', 'livre', 'clos')), '[]'::jsonb)
  from public.rse_projets p
  where p.statut in ('publie', 'finance', 'realise') and public.rse_ouvert()
  order by (p.statut = 'publie') desc, p.echeance nulls last, p.cree_le desc limit 300;
$$;
grant execute on function public.rse_catalogue() to anon, authenticated;

-- Organisations que la personne peut engager (entreprise, sponsor, institution) ou dont elle gère les projets (club)
create or replace function public.rse_mes_structures()
returns table (id uuid, nom text, type text, financeur boolean, club boolean, rapports boolean)
language sql stable security definer set search_path = public as $$
  select g.id, g.nom, g.type,
    g.type in ('entreprise', 'sponsor', 'institution', 'partenaire') and public.be_org_peut(g.id, 'projets'),
    g.type = 'club' and public.be_org_peut(g.id, 'projets'),
    public.be_org_peut(g.id, 'rapports') or public.be_org_peut(g.id, 'tableau')
  from public.be_organisations g
  where public.rse_ouvert() and g.statut in ('pilote', 'actif') and (public.est_admin() or public.be_org_membre(g.id)) order by g.nom;
$$;
grant execute on function public.rse_mes_structures() to authenticated;

-- Tableau de bord / rapport d'impact RSE d'une entreprise sur une période (admin ou collaborateur « tableau » / « rapports »)
-- Les bénéficiaires sont comptés ; un nom n'apparaît que si la personne l'a accepté (jamais un mineur).
create or replace function public.rse_rapport(p_org uuid, p_debut date default null, p_fin date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d date := coalesce(p_debut, date_trunc('year', now())::date); f date := coalesce(p_fin, current_date); g public.be_organisations; r jsonb;
begin
  if not (public.est_admin() or (public.rse_ouvert() and (public.be_org_peut(p_org, 'tableau') or public.be_org_peut(p_org, 'rapports')))) then raise exception 'Accès refusé'; end if;
  select * into g from public.be_organisations where id = p_org;
  with e as (
    select x.*, p.titre, p.club_nom, p.categorie, p.public_jeunes, p.public_inclusion, p.impact, p.impact_verifie, p.territoire, p.discipline
    from public.rse_engagements x left join public.rse_projets p on p.id = x.projet_id
    where x.financeur_org = p_org and x.statut <> 'annule' and x.cree_le::date <= f and coalesce(x.date_versement, x.date_convention, x.cree_le::date) >= d
  ), b as (
    select bb.*, a.module from public.rse_beneficiaires bb join public.rse_acces a on a.id = bb.acces_id join e on e.id = a.engagement_id
  ), v as (
    select vv.canal, sum(vv.vues) vues, sum(vv.clics) clics, bool_or(vv.saisie_admin) declare
    from public.rse_visibilite vv join e on e.id = vv.engagement_id where vv.jour between d and f group by vv.canal
  )
  select jsonb_build_object(
    'organisation', g.nom, 'debut', d, 'fin', f,
    'engage', coalesce((select sum(montant) from e where statut in ('convention', 'verse', 'livre', 'clos')), 0),
    'verse', coalesce((select sum(montant_verse) from e), 0),
    'intentions', (select count(*) from e where statut in ('intention', 'proposition')),
    'par_type', coalesce((select jsonb_object_agg(type, s) from (select type, sum(montant) s from e where statut in ('convention', 'verse', 'livre', 'clos') group by type) t), '{}'::jsonb),
    'clubs', (select count(distinct club_nom) from e where club_nom is not null),
    'projets', (select count(distinct projet_id) from e where projet_id is not null),
    'projets_jeunes', (select count(distinct projet_id) from e where public_jeunes),
    'projets_inclusion', (select count(distinct projet_id) from e where public_inclusion),
    'territoires', coalesce((select jsonb_agg(distinct territoire) from e where territoire is not null), '[]'::jsonb),
    'beneficiaires_actifs', (select count(*) from b where statut = 'actif'),
    'beneficiaires_invites', (select count(*) from b where statut in ('invite', 'accepte')),
    'beneficiaires_mineurs', (select count(*) from b where statut = 'actif' and mineur),
    'beneficiaires_par_module', coalesce((select jsonb_object_agg(module, n) from (select module, count(*) n from b where statut = 'actif' group by module) t), '{}'::jsonb),
    'beneficiaires_nommes', coalesce((select jsonb_agg(coalesce(u.raw_user_meta_data ->> 'name', 'Sportif BE+')) from b join auth.users u on u.id = b.user_id
      where b.statut = 'actif' and b.partage_financeur and not b.mineur), '[]'::jsonb),
    'livrables', coalesce((select sum(jsonb_array_length(livrables)) from e), 0),
    'livrables_valides', coalesce((select count(*) from e, jsonb_array_elements(e.livrables) l where (l ->> 'valide')::boolean), 0),
    'visibilite', coalesce((select jsonb_agg(jsonb_build_object('canal', canal, 'vues', vues, 'clics', clics, 'declare', declare)) from v), '[]'::jsonb),
    'engagements', coalesce((select jsonb_agg(jsonb_build_object('ref', ref, 'projet', coalesce(titre, 'Accès BE+ financé'), 'club', club_nom, 'type', type, 'montant', montant,
      'verse', montant_verse, 'statut', statut, 'categorie', categorie, 'impact', impact, 'impact_verifie', impact_verifie,
      'livrables', (select coalesce(jsonb_agg(jsonb_build_object('titre', l ->> 'titre', 'date', l ->> 'date', 'valide', l ->> 'valide', 'lien', l ->> 'lien')), '[]'::jsonb) from jsonb_array_elements(livrables) l))
      order by cree_le desc) from e), '[]'::jsonb)
  ) into r;
  return r;
end $$;
grant execute on function public.rse_rapport(uuid, date, date) to authenticated;

-- Chiffres de l'administrateur
create or replace function public.rse_chiffres() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return jsonb_build_object(
    'projets_soumis', (select count(*) from public.rse_projets where statut = 'soumis'),
    'projets_publies', (select count(*) from public.rse_projets where statut in ('publie', 'finance')),
    'besoin_total', (select coalesce(sum(montant_besoin), 0) from public.rse_projets where statut in ('publie', 'finance')),
    'intentions', (select count(*) from public.rse_engagements where statut in ('intention', 'proposition')),
    'engage', (select coalesce(sum(montant), 0) from public.rse_engagements where statut in ('convention', 'verse', 'livre', 'clos')),
    'verse', (select coalesce(sum(montant_verse), 0) from public.rse_engagements where statut <> 'annule'),
    'financeurs', (select count(distinct financeur_org) from public.rse_engagements where statut <> 'annule'),
    'beneficiaires_actifs', (select count(*) from public.rse_beneficiaires where statut = 'actif'),
    'invitations', (select count(*) from public.rse_beneficiaires where statut in ('invite', 'accepte'))
  );
end $$;
grant execute on function public.rse_chiffres() to authenticated;

-- ========== 6. Journal des actions sensibles (réutilise be_journaliser de ecosysteme.sql) ==========
drop trigger if exists be_journal_rse_projets on public.rse_projets;
create trigger be_journal_rse_projets after insert or update of statut, mecenat_eligible, impact_verifie or delete on public.rse_projets for each row execute function public.be_journaliser();
drop trigger if exists be_journal_rse_eng on public.rse_engagements;
create trigger be_journal_rse_eng after insert or update or delete on public.rse_engagements for each row execute function public.be_journaliser();
drop trigger if exists be_journal_rse_acces on public.rse_acces;
create trigger be_journal_rse_acces after insert or update or delete on public.rse_acces for each row execute function public.be_journaliser();
drop trigger if exists be_journal_rse_benef on public.rse_beneficiaires;
create trigger be_journal_rse_benef after insert or update or delete on public.rse_beneficiaires for each row execute function public.be_journaliser();

-- Fonctions internes : pas d'appel direct depuis le navigateur
revoke all on function public.rse_projet_gere(public.rse_projets) from public, anon;
revoke all on function public.rse_engagement_visible(public.rse_engagements) from public, anon;
grant execute on function public.rse_projet_gere(public.rse_projets), public.rse_engagement_visible(public.rse_engagements) to authenticated;
grant execute on function public.rse_ouvert() to anon, authenticated;
