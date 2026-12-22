-- ================================================================
-- BE+ NETWORK : le réseau d'échanges productifs (décembre 2026)
--   1. Fiche réseau (annuaire) : ce que je propose, ce que je recherche, disciplines, territoire, mobilité
--   2. Opportunités : un club cherche un joueur, un photographe cherche des missions, appels à projets, sponsoring…
--   3. Réponses aux opportunités, avec suivi (envoyée, vue, retenue, entretien, non retenue)
--   4. Mises en relation suivies (demande, accord, résultat obtenu, valeur déclarée) et lien vers le registre
--   5. Espaces collaboratifs privés et messagerie professionnelle
--   6. Recommandations entre professionnels (seulement après une vraie mise en relation, validées par la personne)
--   7. Alertes personnalisées dans l'application, statistiques de visibilité sans identité, signalements
--   8. Tableau de bord de l'administrateur, journal des actions sensibles, ménage des données anciennes
--
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller tout ce fichier › Run.
-- À lancer APRÈS supabase/ecosysteme.sql (il utilise be_modules, be_roles, be_carriere, be_intermediations, be_journal).
-- Le script peut être relancé sans risque. Guide : docs/NETWORK.md
--
-- Règles tenues par la base (pas seulement par le site) :
--   • tout passe par le module « network » : tant que l'admin ne l'ouvre pas, personne d'autre ne lit rien ;
--   • une fiche n'apparaît dans l'annuaire que si la personne l'a choisi ; jamais d'e-mail ni de téléphone affichés ;
--   • un mineur sans accord parental validé par BE+ n'est ni visible, ni joignable, et ne peut ni publier ni répondre ;
--     tout espace d'échange où se trouve un mineur est « supervisé » (lisible par l'administrateur) ;
--   • les coordonnées ne circulent pas : on échange dans un espace privé, ouvert seulement après accord des deux côtés ;
--   • l'administrateur ne lit un espace privé d'adultes que si un message y a été signalé ;
--   • une réponse non retenue est prévenue par un message neutre ; les notes de l'auteur restent privées ;
--   • « Vérifié BE+ » et « Sponsorisé » ne sont posés que par l'administrateur ;
--   • aucune commission n'est calculée ici : le passage au registre des intermédiations garde ses propres garde-fous
--     (opération réglementée = aucune rémunération sans validation juridique).
-- ================================================================

do $$ begin
  if to_regclass('public.be_modules') is null or to_regclass('public.be_intermediations') is null then
    raise exception 'Lancez d''abord supabase/ecosysteme.sql (socle de l''écosystème BE+ absent).';
  end if;
end $$;

-- Réglages par défaut du module (modifiables dans Espace admin › Écosystème BE+ › BE+ Network › Réglages)
--   moderation : les opportunités passent par l'administrateur avant publication
--   demandes_jour : nombre maximum de demandes de mise en relation par compte et par 24 h
--   opportunites_mois : nombre maximum d'opportunités publiées par compte et par 30 jours
update public.be_modules set reglages = jsonb_build_object('moderation', true, 'demandes_jour', 15, 'opportunites_mois', 10) || reglages
  where id = 'network';

-- ========== 0. Outils ==========
create or replace function public.be_net_reglage(k text, defaut int) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select case when jsonb_typeof(reglages -> k) = 'number' then (reglages ->> k)::int
                               when jsonb_typeof(reglages -> k) = 'boolean' then case when (reglages ->> k)::boolean then 1 else 0 end end
                   from public.be_modules where id = 'network'), defaut);
$$;
-- Mots-clés propres : minuscules, sans espaces en trop, 40 caractères, 20 au plus, sans doublon
create or replace function public.be_net_tags(a text[]) returns text[]
language sql immutable as $$
  select coalesce(array(select t from (select distinct lower(regexp_replace(trim(x), '\s+', ' ', 'g')) t from unnest(coalesce(a, '{}'::text[])) x) y
    where length(t) between 1 and 40 order by t limit 20), '{}'::text[]);
$$;
create or replace function public.be_net_commun(a text[], b text[]) returns int
language sql immutable as $$ select count(*)::int from unnest(coalesce(a, '{}'::text[])) x where x = any (coalesce(b, '{}'::text[])); $$;
create or replace function public.be_net_ouvert() returns boolean
language sql stable security definer set search_path = public as $$ select auth.uid() is not null and public.be_module_ouvert('network'); $$;
-- Nom affiché d'un compte (fiche réseau, sinon pseudo des Discussions, sinon « Membre BE+ ») : jamais l'e-mail
create or replace function public.be_net_nom(u uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare n text;
begin
  select nom_affiche into n from public.be_net_profils where user_id = u;
  if n is null and to_regclass('public.discussions_profils') is not null then
    execute 'select pseudo from public.discussions_profils where user_id = $1' into n using u;
  end if;
  return coalesce(n, 'Membre BE+');
end $$;
-- Badges publics : rôles habilités actifs (vérifiés par BE+) d'un compte, jamais les rôles en demande
create or replace function public.be_net_badges(u uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(r.role order by r.role), '{}'::text[]) from public.be_roles r
  where r.user_id = u and r.statut = 'actif' and public.be_role_habilite(r.role) and r.role <> 'testeur' and (r.expire_le is null or r.expire_le > now());
$$;
-- Journal (réutilise be_journal de l'écosystème) : jamais le contenu des messages ni des fiches
create or replace function public.be_net_journal(action text, objet text, details jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.be_journal (user_id, action, objet, details) values (auth.uid(), action, objet, details);
$$;
-- Alerte dans l'application (notifications personnalisées)
create table if not exists public.be_net_alertes (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('relation', 'reponse', 'opportunite', 'message', 'recommandation', 'moderation', 'verification')),
  titre text not null check (length(titre) <= 200),
  cible text check (length(coalesce(cible, '')) <= 120),        -- vue à ouvrir dans BE+ Network (ex. relations, espace:<id>)
  lu boolean not null default false,
  cree_le timestamptz not null default now()
);
create index if not exists be_net_alertes_user on public.be_net_alertes (user_id, lu, cree_le desc);
alter table public.be_net_alertes enable row level security;
drop policy if exists "net alertes soi" on public.be_net_alertes;
create policy "net alertes soi" on public.be_net_alertes for select to authenticated using (user_id = auth.uid());
drop policy if exists "net alertes lues" on public.be_net_alertes;
create policy "net alertes lues" on public.be_net_alertes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "net alertes effacees" on public.be_net_alertes;
create policy "net alertes effacees" on public.be_net_alertes for delete to authenticated using (user_id = auth.uid());
revoke all on public.be_net_alertes from anon, authenticated;
grant select, delete on public.be_net_alertes to authenticated;
grant update (lu) on public.be_net_alertes to authenticated;
create or replace function public.be_net_alerter(u uuid, t text, titre text, cible text) returns void
language sql security definer set search_path = public as $$
  insert into public.be_net_alertes (user_id, type, titre, cible) select u, t, left(titre, 200), cible where u is not null and u is distinct from auth.uid();
$$;

-- ========== 1. Fiche réseau (annuaire) ==========
create table if not exists public.be_net_profils (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nom_affiche text not null check (length(trim(nom_affiche)) between 2 and 80),
  titre text check (length(coalesce(titre, '')) <= 120),                 -- « Photographe sportif », « Club de handball N2 »…
  type_profil text not null default 'personne' check (type_profil in ('personne', 'club', 'entreprise', 'institution', 'organisateur', 'agence', 'association')),
  structure text check (length(coalesce(structure, '')) <= 120),
  activites text[] not null default '{}' check (cardinality(activites) <= 8),
  propose text[] not null default '{}' check (cardinality(propose) <= 20),     -- compétences, services, ce que j'apporte
  recherche text[] not null default '{}' check (cardinality(recherche) <= 20), -- ce que je cherche
  disciplines text[] not null default '{}' check (cardinality(disciplines) <= 8),
  territoire text check (length(coalesce(territoire, '')) <= 120),
  mobilite text not null default 'locale' check (mobilite in ('locale', 'departement', 'region', 'national', 'international')),
  a_distance boolean not null default false,
  bio text check (length(coalesce(bio, '')) <= 1500),
  liens jsonb not null default '[]'::jsonb check (jsonb_typeof(liens) = 'array' and octet_length(liens::text) <= 4000),
  visible boolean not null default false,          -- présent dans l'annuaire : choix de la personne
  accepte_contacts boolean not null default true,  -- accepte de recevoir des demandes de mise en relation
  alertes boolean not null default true,           -- reçoit les opportunités qui lui correspondent
  mineur boolean not null default false,
  verifie boolean not null default false,          -- « Vérifié BE+ » : administrateur seul
  verifie_le timestamptz,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
alter table public.be_net_profils enable row level security;

-- Mineur (déclaré dans BE+ Network ou BE+ Carrière), avec ou sans accord
create or replace function public.be_net_mineur(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select p.mineur from public.be_net_profils p where p.user_id = u), false)
      or coalesce((select c.mineur from public.be_carriere c where c.user_id = u), false);
$$;
-- Mineur SANS accord parental validé par BE+ : ni visible, ni joignable
create or replace function public.be_net_protege(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.be_net_mineur(u) and not coalesce((select c.accord_parental from public.be_carriere c where c.user_id = u), false);
$$;

create or replace function public.be_net_profils_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare protege boolean;
begin
  new.activites := public.be_net_tags(new.activites); new.propose := public.be_net_tags(new.propose);
  new.recherche := public.be_net_tags(new.recherche); new.disciplines := public.be_net_tags(new.disciplines);
  new.nom_affiche := trim(new.nom_affiche); new.maj_le := now();
  if public.est_admin() then
    if new.verifie and (tg_op = 'INSERT' or not old.verifie) then new.verifie_le := now();
      perform public.be_net_journal('be_net_profils.verifie', new.user_id::text, jsonb_build_object('verifie', true));
      perform public.be_net_alerter(new.user_id, 'verification', 'Votre fiche BE+ Network porte désormais la mention « Vérifié BE+ ».', 'fiche');
    elsif not new.verifie and tg_op = 'UPDATE' and old.verifie then new.verifie_le := null;
      perform public.be_net_journal('be_net_profils.verifie', new.user_id::text, jsonb_build_object('verifie', false));
    end if;
    return new;
  end if;
  if new.user_id is distinct from auth.uid() then raise exception 'Fiche d''un autre compte'; end if;
  if tg_op = 'INSERT' then new.verifie := false; new.verifie_le := null;
  else
    new.verifie := old.verifie; new.verifie_le := old.verifie_le;
    if old.mineur and not new.mineur then new.mineur := true; end if;   -- seul BE+ retire la mention mineur
  end if;
  protege := (new.mineur or coalesce((select c.mineur from public.be_carriere c where c.user_id = new.user_id), false))
    and not coalesce((select c.accord_parental from public.be_carriere c where c.user_id = new.user_id), false);
  if protege then new.visible := false; new.accepte_contacts := false; end if;
  return new;
end $$;
drop trigger if exists be_net_profils_garde on public.be_net_profils;
create trigger be_net_profils_garde before insert or update on public.be_net_profils for each row execute function public.be_net_profils_garde();

drop policy if exists "net profils lecture" on public.be_net_profils;
create policy "net profils lecture" on public.be_net_profils for select to authenticated
  using (user_id = auth.uid() or public.est_admin() or (visible and public.be_net_ouvert() and not public.be_net_protege(user_id)));
drop policy if exists "net profils ecriture" on public.be_net_profils;
create policy "net profils ecriture" on public.be_net_profils for insert to authenticated with check ((user_id = auth.uid() and public.be_net_ouvert()) or public.est_admin());
drop policy if exists "net profils modif" on public.be_net_profils;
create policy "net profils modif" on public.be_net_profils for update to authenticated using (user_id = auth.uid() or public.est_admin()) with check (user_id = auth.uid() or public.est_admin());
drop policy if exists "net profils suppression" on public.be_net_profils;
create policy "net profils suppression" on public.be_net_profils for delete to authenticated using (user_id = auth.uid() or public.est_admin());
grant select, insert, update, delete on public.be_net_profils to authenticated;
revoke all on public.be_net_profils from anon;

-- Statistiques de visibilité : un compteur par jour, sans l'identité du visiteur (pas de surveillance)
create table if not exists public.be_net_vues (
  user_id uuid not null references auth.users (id) on delete cascade,
  jour date not null default current_date,
  vues int not null default 1,
  primary key (user_id, jour)
);
alter table public.be_net_vues enable row level security;
drop policy if exists "net vues soi" on public.be_net_vues;
create policy "net vues soi" on public.be_net_vues for select to authenticated using (user_id = auth.uid() or public.est_admin());
revoke all on public.be_net_vues from anon, authenticated;
grant select on public.be_net_vues to authenticated;
create or replace function public.be_net_vue(u uuid) returns void
language sql security definer set search_path = public as $$
  insert into public.be_net_vues (user_id) select u where public.be_net_ouvert() and u is distinct from auth.uid()
    and exists (select 1 from public.be_net_profils p where p.user_id = u and p.visible)
  on conflict (user_id, jour) do update set vues = public.be_net_vues.vues + 1;
$$;

-- Annuaire intelligent : recherche multicritère + score de correspondance avec MA fiche
--   +3 par élément que je recherche et que l'autre propose, +3 par élément que je propose et que l'autre recherche,
--   +2 par discipline commune, +1 même territoire, +1 travail à distance possible des deux côtés, +1 vérifié BE+
create or replace function public.be_net_annuaire(p_q text default null, p_type text default null, p_discipline text default null,
  p_territoire text default null, p_tag text default null, p_verifie boolean default null, p_limite int default 60)
returns table (user_id uuid, nom_affiche text, titre text, type_profil text, structure text, activites text[], propose text[], recherche text[],
  disciplines text[], territoire text, mobilite text, a_distance boolean, bio text, liens jsonb, verifie boolean, badges text[],
  accepte_contacts boolean, score int, relation text)
language plpgsql stable security definer set search_path = public as $$
declare moi public.be_net_profils; q text := nullif(lower(trim(coalesce(p_q, ''))), '');
begin
  if not public.be_net_ouvert() then raise exception 'BE+ Network n''est pas encore ouvert'; end if;
  select * into moi from public.be_net_profils where be_net_profils.user_id = auth.uid();
  return query
  select p.user_id, p.nom_affiche, p.titre, p.type_profil, p.structure, p.activites, p.propose, p.recherche, p.disciplines, p.territoire, p.mobilite,
    p.a_distance, p.bio, p.liens, p.verifie, public.be_net_badges(p.user_id), p.accepte_contacts,
    (3 * public.be_net_commun(moi.recherche, p.propose) + 3 * public.be_net_commun(moi.propose, p.recherche) + 2 * public.be_net_commun(moi.disciplines, p.disciplines)
      + case when moi.territoire is not null and lower(moi.territoire) = lower(coalesce(p.territoire, '')) then 1 else 0 end
      + case when moi.a_distance and p.a_distance then 1 else 0 end + case when p.verifie then 1 else 0 end)::int,
    (select r.statut from public.be_net_relations r where (r.demandeur_id = auth.uid() and r.destinataire_id = p.user_id) or (r.destinataire_id = auth.uid() and r.demandeur_id = p.user_id)
      order by r.cree_le desc limit 1)
  from public.be_net_profils p
  where p.visible and p.user_id <> auth.uid() and not public.be_net_protege(p.user_id)
    and (p_type is null or p.type_profil = p_type)
    and (p_discipline is null or lower(p_discipline) = any (p.disciplines))
    and (p_territoire is null or p.territoire ilike '%' || p_territoire || '%' or p.mobilite in ('national', 'international'))
    and (p_tag is null or lower(p_tag) = any (p.propose) or lower(p_tag) = any (p.activites))
    and (p_verifie is null or p.verifie = p_verifie)
    and (q is null or lower(p.nom_affiche || ' ' || coalesce(p.titre, '') || ' ' || coalesce(p.structure, '') || ' ' || coalesce(p.bio, '') || ' '
         || array_to_string(p.propose, ' ') || ' ' || array_to_string(p.activites, ' ')) like '%' || q || '%')
  order by 18 desc, p.verifie desc, p.maj_le desc
  limit least(greatest(coalesce(p_limite, 60), 1), 200);
end $$;

-- ========== 2. Opportunités ==========
create table if not exists public.be_net_opportunites (
  id uuid primary key default gen_random_uuid(),
  ref text unique,
  auteur_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  org_id uuid references public.be_organisations (id) on delete set null,     -- publiée au nom d'une organisation partenaire
  type text not null check (type in ('club_cherche_joueur', 'joueur_cherche_club', 'profil_recherche', 'mission', 'emploi', 'appel_projets', 'sponsoring',
    'partenaire', 'intervenant', 'associe', 'collaboration', 'sujet', 'autre')),
  titre text not null check (length(trim(titre)) between 4 and 120),
  description text not null check (length(trim(description)) between 10 and 4000),
  disciplines text[] not null default '{}' check (cardinality(disciplines) <= 8),
  competences text[] not null default '{}' check (cardinality(competences) <= 20),
  public_cible text[] not null default '{}' check (cardinality(public_cible) <= 8),   -- activités visées (photographe, sportif…)
  territoire text check (length(coalesce(territoire, '')) <= 120),
  a_distance boolean not null default false,
  remuneration text check (length(coalesce(remuneration, '')) <= 200),              -- « Bénévole », « 250 € la journée », « À discuter »
  date_limite date,
  mineurs_admis boolean not null default false,
  statut text not null default 'a_valider' check (statut in ('brouillon', 'a_valider', 'publiee', 'pourvue', 'close', 'refusee')),
  motif_refus text check (length(coalesce(motif_refus, '')) <= 500),
  sponsorise boolean not null default false,      -- affiché « Sponsorisé » : administrateur seul (transparence)
  cree_le timestamptz not null default now(),
  publie_le timestamptz,
  maj_le timestamptz not null default now()
);
create index if not exists be_net_opp_statut on public.be_net_opportunites (statut, publie_le desc);
create sequence if not exists public.be_net_opp_seq;
alter table public.be_net_opportunites enable row level security;

create or replace function public.be_net_opp_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if new.ref is null then new.ref := 'BE-O-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.be_net_opp_seq')::text, 4, '0'); end if;
  new.disciplines := public.be_net_tags(new.disciplines); new.competences := public.be_net_tags(new.competences); new.public_cible := public.be_net_tags(new.public_cible);
  new.maj_le := now();
  if public.est_admin() then
    if new.statut = 'publiee' and new.publie_le is null then new.publie_le := now(); end if;
    if tg_op = 'UPDATE' and new.statut is distinct from old.statut and new.auteur_id <> auth.uid() then
      perform public.be_net_journal('be_net_opportunites.statut', new.id::text, jsonb_build_object('avant', old.statut, 'apres', new.statut));
    end if;
    return new;
  end if;
  if new.auteur_id is distinct from auth.uid() then raise exception 'Opportunité d''un autre compte'; end if;
  if public.be_net_protege(auth.uid()) then raise exception 'Un mineur ne publie pas d''opportunité sans accord parental validé par BE+'; end if;
  if new.org_id is not null and not public.be_org_peut(new.org_id, 'projets') then raise exception 'Vous ne pouvez pas publier au nom de cette organisation'; end if;
  if tg_op = 'INSERT' then
    new.sponsorise := false; new.motif_refus := null; new.publie_le := null;
    if new.statut not in ('brouillon', 'a_valider') then new.statut := 'a_valider'; end if;
  else
    new.sponsorise := old.sponsorise; new.ref := old.ref; new.publie_le := old.publie_le;
    if new.statut in ('publiee', 'refusee') and new.statut is distinct from old.statut then new.statut := 'a_valider'; end if;
    -- texte modifié après publication : il repasse par la validation (si la modération est active)
    if old.statut = 'publiee' and new.statut = 'publiee' and (new.titre, new.description, new.type) is distinct from (old.titre, old.description, old.type) then new.statut := 'a_valider'; end if;
    if old.statut = 'refusee' and new.statut = 'refusee' then new.motif_refus := old.motif_refus; end if;
  end if;
  -- Sans modération (réglage admin), une opportunité soumise est publiée tout de suite
  if new.statut = 'a_valider' and public.be_net_reglage('moderation', 1) = 0 then new.statut := 'publiee'; new.publie_le := coalesce(new.publie_le, now()); end if;
  if new.statut = 'publiee' and (tg_op = 'INSERT' or old.statut <> 'publiee') then
    select count(*) into n from public.be_net_opportunites o where o.auteur_id = auth.uid() and o.publie_le > now() - interval '30 days' and o.id <> new.id;
    if n >= public.be_net_reglage('opportunites_mois', 10) then raise exception 'Limite atteinte : % opportunités publiées en 30 jours.', n; end if;
  end if;
  return new;
end $$;
drop trigger if exists be_net_opp_garde on public.be_net_opportunites;
create trigger be_net_opp_garde before insert or update on public.be_net_opportunites for each row execute function public.be_net_opp_garde();

-- Alertes : soumission (admin), décision (auteur), publication (comptes dont la fiche correspond, alertes activées)
create or replace function public.be_net_opp_apres() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.statut is distinct from old.statut then
    if new.statut = 'refusee' then
      perform public.be_net_alerter(new.auteur_id, 'moderation', 'Votre opportunité « ' || left(new.titre, 80) || ' » n''a pas été publiée' || coalesce(' : ' || new.motif_refus, '.'), 'mes-opps');
    elsif new.statut = 'publiee' and old.statut <> 'publiee' then
      perform public.be_net_alerter(new.auteur_id, 'moderation', 'Votre opportunité « ' || left(new.titre, 80) || ' » est publiée.', 'opp:' || new.id);
    end if;
  end if;
  if new.statut = 'publiee' and (tg_op = 'INSERT' or old.statut <> 'publiee') then
    insert into public.be_net_alertes (user_id, type, titre, cible)
      select p.user_id, 'opportunite', 'Nouvelle opportunité pour vous : ' || left(new.titre, 120), 'opp:' || new.id
      from public.be_net_profils p
      where p.alertes and p.user_id <> new.auteur_id and not public.be_net_protege(p.user_id)
        and (not public.be_net_mineur(p.user_id) or new.mineurs_admis)
        and (public.be_net_commun(p.propose, new.competences) > 0 or public.be_net_commun(p.activites, new.public_cible) > 0)
        and (cardinality(new.disciplines) = 0 or public.be_net_commun(p.disciplines, new.disciplines) > 0)
      limit 300;
  end if;
  return new;
end $$;
drop trigger if exists be_net_opp_apres on public.be_net_opportunites;
create trigger be_net_opp_apres after insert or update on public.be_net_opportunites for each row execute function public.be_net_opp_apres();

drop policy if exists "net opp lecture" on public.be_net_opportunites;
create policy "net opp lecture" on public.be_net_opportunites for select to authenticated using (
  public.est_admin() or auteur_id = auth.uid() or (org_id is not null and public.be_org_peut(org_id, 'projets'))
  or (statut = 'publiee' and public.be_net_ouvert() and (date_limite is null or date_limite >= current_date)
      and (not public.be_net_mineur(auth.uid()) or mineurs_admis)));
drop policy if exists "net opp ajout" on public.be_net_opportunites;
create policy "net opp ajout" on public.be_net_opportunites for insert to authenticated with check ((auteur_id = auth.uid() and public.be_net_ouvert()) or public.est_admin());
drop policy if exists "net opp modif" on public.be_net_opportunites;
create policy "net opp modif" on public.be_net_opportunites for update to authenticated using (auteur_id = auth.uid() or public.est_admin()) with check (auteur_id = auth.uid() or public.est_admin());
drop policy if exists "net opp suppression" on public.be_net_opportunites;
create policy "net opp suppression" on public.be_net_opportunites for delete to authenticated using (public.est_admin() or (auteur_id = auth.uid() and statut in ('brouillon', 'a_valider', 'refusee')));
grant select, insert, update, delete on public.be_net_opportunites to authenticated;
revoke all on public.be_net_opportunites from anon;

-- ========== 3. Réponses aux opportunités ==========
create table if not exists public.be_net_reponses (
  id uuid primary key default gen_random_uuid(),
  opportunite_id uuid not null references public.be_net_opportunites (id) on delete cascade,
  candidat_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  message text not null check (length(trim(message)) between 10 and 2000),
  lien text check (length(coalesce(lien, '')) <= 300),           -- portfolio, highlights, dossier BE+ Carrière
  statut text not null default 'envoyee' check (statut in ('envoyee', 'vue', 'retenue', 'entretien', 'declinee', 'retiree')),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now(),
  unique (opportunite_id, candidat_id)
);
alter table public.be_net_reponses enable row level security;
create or replace function public.be_net_auteur_opp(o uuid) returns uuid
language sql stable security definer set search_path = public as $$ select auteur_id from public.be_net_opportunites where id = o; $$;

create or replace function public.be_net_reponses_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare o public.be_net_opportunites;
begin
  select * into o from public.be_net_opportunites where id = new.opportunite_id;
  new.maj_le := now();
  if public.est_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if new.candidat_id is distinct from auth.uid() then raise exception 'Réponse d''un autre compte'; end if;
    if o.id is null or o.statut <> 'publiee' or (o.date_limite is not null and o.date_limite < current_date) then raise exception 'Cette opportunité n''est plus ouverte'; end if;
    if o.auteur_id = auth.uid() then raise exception 'C''est votre opportunité'; end if;
    if public.be_net_protege(auth.uid()) then raise exception 'Un mineur répond seulement après accord parental validé par BE+'; end if;
    if public.be_net_mineur(auth.uid()) and not o.mineurs_admis then raise exception 'Cette opportunité est réservée aux majeurs'; end if;
    new.statut := 'envoyee';
    return new;
  end if;
  -- Modification
  if auth.uid() = old.candidat_id then
    new.opportunite_id := old.opportunite_id; new.candidat_id := old.candidat_id;
    if new.statut <> old.statut and new.statut <> 'retiree' then new.statut := old.statut; end if;
    if old.statut <> 'envoyee' then new.message := old.message; new.lien := old.lien; end if;
  elsif auth.uid() = o.auteur_id then
    new.opportunite_id := old.opportunite_id; new.candidat_id := old.candidat_id; new.message := old.message; new.lien := old.lien;
    if old.statut = 'retiree' or new.statut not in ('vue', 'retenue', 'entretien', 'declinee') then new.statut := old.statut; end if;
  else raise exception 'Non autorisé';
  end if;
  return new;
end $$;
drop trigger if exists be_net_reponses_garde on public.be_net_reponses;
create trigger be_net_reponses_garde before insert or update on public.be_net_reponses for each row execute function public.be_net_reponses_garde();

create or replace function public.be_net_reponses_apres() returns trigger
language plpgsql security definer set search_path = public as $$
declare o public.be_net_opportunites;
begin
  select * into o from public.be_net_opportunites where id = new.opportunite_id;
  if tg_op = 'INSERT' then
    perform public.be_net_alerter(o.auteur_id, 'reponse', 'Nouvelle réponse à « ' || left(o.titre, 80) || ' »', 'opp:' || o.id);
  elsif new.statut is distinct from old.statut then
    -- Message neutre pour le candidat : jamais d'appréciation, jamais de note de l'auteur
    perform public.be_net_alerter(new.candidat_id, 'reponse', case new.statut
      when 'retenue' then 'Bonne nouvelle : votre réponse à « ' || left(o.titre, 80) || ' » est retenue.'
      when 'entretien' then 'On vous propose un échange pour « ' || left(o.titre, 80) || ' ».'
      when 'declinee' then 'Votre réponse à « ' || left(o.titre, 80) || ' » n''a pas été retenue cette fois. Merci pour votre intérêt.'
      else null end, 'mes-reponses')
    where new.statut in ('retenue', 'entretien', 'declinee');
  end if;
  return new;
end $$;
drop trigger if exists be_net_reponses_apres on public.be_net_reponses;
create trigger be_net_reponses_apres after insert or update on public.be_net_reponses for each row execute function public.be_net_reponses_apres();

drop policy if exists "net reponses lecture" on public.be_net_reponses;
create policy "net reponses lecture" on public.be_net_reponses for select to authenticated
  using (candidat_id = auth.uid() or public.be_net_auteur_opp(opportunite_id) = auth.uid() or public.est_admin());
drop policy if exists "net reponses ajout" on public.be_net_reponses;
create policy "net reponses ajout" on public.be_net_reponses for insert to authenticated with check ((candidat_id = auth.uid() and public.be_net_ouvert()) or public.est_admin());
drop policy if exists "net reponses modif" on public.be_net_reponses;
create policy "net reponses modif" on public.be_net_reponses for update to authenticated
  using (candidat_id = auth.uid() or public.be_net_auteur_opp(opportunite_id) = auth.uid() or public.est_admin())
  with check (candidat_id = auth.uid() or public.be_net_auteur_opp(opportunite_id) = auth.uid() or public.est_admin());
drop policy if exists "net reponses suppression" on public.be_net_reponses;
create policy "net reponses suppression" on public.be_net_reponses for delete to authenticated using (public.est_admin());
grant select, insert, update on public.be_net_reponses to authenticated;
grant delete on public.be_net_reponses to authenticated;
revoke all on public.be_net_reponses from anon;

-- Réponses à une de mes opportunités, avec le nom et la fiche résumée du candidat (jamais son e-mail)
create or replace function public.be_net_reponses_opp(p_opp uuid)
returns table (id uuid, candidat_id uuid, nom text, titre text, badges text[], verifie boolean, message text, lien text, statut text, cree_le timestamptz, espace_id uuid)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.est_admin() or public.be_net_auteur_opp(p_opp) = auth.uid()) then raise exception 'Réservé à l''auteur de l''opportunité'; end if;
  return query select r.id, r.candidat_id, public.be_net_nom(r.candidat_id), p.titre, public.be_net_badges(r.candidat_id), coalesce(p.verifie, false),
    r.message, r.lien, r.statut, r.cree_le, (select x.espace_id from public.be_net_relations x where x.reponse_id = r.id and x.espace_id is not null limit 1)
  from public.be_net_reponses r left join public.be_net_profils p on p.user_id = r.candidat_id
  where r.opportunite_id = p_opp and r.statut <> 'retiree' order by r.cree_le;
end $$;
-- ========== 4. Mises en relation suivies ==========
create table if not exists public.be_net_relations (
  id uuid primary key default gen_random_uuid(),
  ref text unique,
  demandeur_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  destinataire_id uuid not null references auth.users (id) on delete cascade,
  opportunite_id uuid references public.be_net_opportunites (id) on delete set null,
  reponse_id uuid references public.be_net_reponses (id) on delete set null,
  motif text not null default 'collaboration' check (motif in ('recrutement', 'mission', 'sponsoring', 'partenariat', 'collaboration', 'projet', 'associe', 'intervention', 'autre')),
  message text not null check (length(trim(message)) between 10 and 1500),
  statut text not null default 'envoyee' check (statut in ('envoyee', 'acceptee', 'declinee', 'close')),
  espace_id uuid,
  resultat text not null default 'en_cours' check (resultat in ('en_cours', 'collaboration', 'mission', 'contrat', 'financement', 'recrutement', 'sans_suite')),
  valeur numeric(12, 2) not null default 0 check (valeur >= 0 and valeur <= 10000000),   -- valeur déclarée par les parties (facultatif)
  resultat_note text check (length(coalesce(resultat_note, '')) <= 1000),
  intermediation_id uuid references public.be_intermediations (id) on delete set null,   -- administrateur seul
  cree_le timestamptz not null default now(),
  repondu_le timestamptz,
  maj_le timestamptz not null default now()
);
create index if not exists be_net_rel_dest on public.be_net_relations (destinataire_id, statut);
create index if not exists be_net_rel_dem on public.be_net_relations (demandeur_id, cree_le desc);
create sequence if not exists public.be_net_rel_seq;
alter table public.be_net_relations enable row level security;

-- ========== 5. Espaces collaboratifs privés et messagerie professionnelle ==========
create table if not exists public.be_net_espaces (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (length(trim(titre)) between 2 and 100),
  cree_par uuid default auth.uid() references auth.users (id) on delete set null,
  relation_id uuid references public.be_net_relations (id) on delete set null,
  supervise boolean not null default false,       -- un mineur est membre : lisible par l'administrateur
  archive boolean not null default false,
  cree_le timestamptz not null default now(),
  dernier_message timestamptz not null default now()
);
create table if not exists public.be_net_espace_membres (
  espace_id uuid not null references public.be_net_espaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'membre' check (role in ('animateur', 'membre')),
  lu_le timestamptz not null default now(),
  primary key (espace_id, user_id)
);
create index if not exists be_net_em_user on public.be_net_espace_membres (user_id);
create table if not exists public.be_net_messages (
  id uuid primary key default gen_random_uuid(),
  espace_id uuid not null references public.be_net_espaces (id) on delete cascade,
  auteur_id uuid default auth.uid() references auth.users (id) on delete set null,
  texte text not null check (length(trim(texte)) between 1 and 2000),
  lien text check (length(coalesce(lien, '')) <= 500),       -- document partagé (lien BE+ Cloud, dossier, vidéo)
  cree_le timestamptz not null default now()
);
create index if not exists be_net_msg_espace on public.be_net_messages (espace_id, cree_le desc);
create table if not exists public.be_net_signalements (
  id uuid primary key default gen_random_uuid(),
  cible_type text not null check (cible_type in ('message', 'opportunite', 'profil', 'relation')),
  cible_id uuid not null,
  espace_id uuid references public.be_net_espaces (id) on delete cascade,
  auteur_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  motif text not null check (length(trim(motif)) between 3 and 500),
  traite boolean not null default false,
  decision text check (length(coalesce(decision, '')) <= 500),
  cree_le timestamptz not null default now(),
  unique (cible_type, cible_id, auteur_id)
);
alter table public.be_net_espaces enable row level security;
alter table public.be_net_espace_membres enable row level security;
alter table public.be_net_messages enable row level security;
alter table public.be_net_signalements enable row level security;

create or replace function public.be_net_membre(e uuid) returns boolean
language sql stable security definer set search_path = public as $$ select exists (select 1 from public.be_net_espace_membres m where m.espace_id = e and m.user_id = auth.uid()); $$;
create or replace function public.be_net_animateur(e uuid) returns boolean
language sql stable security definer set search_path = public as $$ select exists (select 1 from public.be_net_espace_membres m where m.espace_id = e and m.user_id = auth.uid() and m.role = 'animateur'); $$;
-- L'administrateur lit un espace seulement s'il est supervisé (mineur) ou si un message y a été signalé
create or replace function public.be_net_admin_lit(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() and (exists (select 1 from public.be_net_espaces x where x.id = e and x.supervise)
    or exists (select 1 from public.be_net_signalements s where s.espace_id = e));
$$;
-- Deux comptes sont-ils reliés par une mise en relation acceptée ? (condition pour inviter dans un espace ou recommander)
create or replace function public.be_net_relies(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.be_net_relations r where r.statut in ('acceptee', 'close') and r.repondu_le is not null
    and ((r.demandeur_id = a and r.destinataire_id = b) or (r.demandeur_id = b and r.destinataire_id = a)));
$$;
-- Création d'un espace (fonction interne) : membres, supervision automatique si un mineur en fait partie
create or replace function public.be_net_espace_ouvrir(p_titre text, p_membres uuid[], p_relation uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare e uuid; u uuid; sup boolean := false;
begin
  foreach u in array p_membres loop if public.be_net_mineur(u) then sup := true; end if; end loop;
  insert into public.be_net_espaces (titre, cree_par, relation_id, supervise) values (left(coalesce(nullif(trim(p_titre), ''), 'Espace BE+ Network'), 100), auth.uid(), p_relation, sup) returning id into e;
  insert into public.be_net_espace_membres (espace_id, user_id, role)
    select e, x, case when x = auth.uid() then 'animateur' else 'membre' end from (select distinct unnest(p_membres) x) y where x is not null;
  return e;
end $$;
revoke all on function public.be_net_espace_ouvrir(text, uuid[], uuid) from public, anon, authenticated;

create or replace function public.be_net_relations_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; d public.be_net_profils; interne boolean := coalesce(current_setting('be_net.interne', true), '') = '1';
begin
  new.maj_le := now();
  if tg_op = 'INSERT' then
    if new.ref is null then new.ref := 'BE-N-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.be_net_rel_seq')::text, 4, '0'); end if;
    new.statut := 'envoyee'; new.espace_id := null; new.intermediation_id := null; new.repondu_le := null; new.resultat := 'en_cours'; new.valeur := 0;
    if public.est_admin() or interne then return new; end if;
    if new.demandeur_id is distinct from auth.uid() then raise exception 'Demande d''un autre compte'; end if;
    if new.destinataire_id = auth.uid() then raise exception 'Vous ne pouvez pas vous contacter vous-même'; end if;
    if public.be_net_protege(auth.uid()) then raise exception 'Un mineur fait ses demandes avec l''accord parental validé par BE+'; end if;
    select * into d from public.be_net_profils where user_id = new.destinataire_id;
    if d.user_id is null or not d.visible or not d.accepte_contacts or public.be_net_protege(new.destinataire_id) then
      raise exception 'Cette personne ne reçoit pas de demandes pour le moment';
    end if;
    if public.be_net_mineur(new.destinataire_id) and not (public.be_a_role('recruteur') or public.be_a_role('scout') or public.be_a_role('entraineur') or public.be_a_role('institution')) then
      raise exception 'Un mineur ne peut être contacté que par un professionnel habilité par BE+';
    end if;
    if exists (select 1 from public.be_net_relations r where r.statut = 'envoyee'
      and ((r.demandeur_id = auth.uid() and r.destinataire_id = new.destinataire_id) or (r.demandeur_id = new.destinataire_id and r.destinataire_id = auth.uid()))) then
      raise exception 'Une demande est déjà en attente entre vous deux';
    end if;
    if exists (select 1 from public.be_net_relations r where r.demandeur_id = auth.uid() and r.destinataire_id = new.destinataire_id and r.statut = 'declinee' and r.repondu_le > now() - interval '30 days') then
      raise exception 'Cette personne a décliné votre dernière demande : attendez 30 jours avant d''en refaire une';
    end if;
    select count(*) into n from public.be_net_relations r where r.demandeur_id = auth.uid() and r.cree_le > now() - interval '24 hours';
    if n >= public.be_net_reglage('demandes_jour', 15) then raise exception 'Limite de % demandes par 24 heures atteinte', n; end if;
    return new;
  end if;
  -- Modification
  new.id := old.id; new.ref := old.ref; new.demandeur_id := old.demandeur_id; new.destinataire_id := old.destinataire_id; new.cree_le := old.cree_le;
  new.opportunite_id := old.opportunite_id; new.reponse_id := old.reponse_id; new.message := old.message;
  if not (public.est_admin() or interne) then
    new.intermediation_id := old.intermediation_id; new.espace_id := old.espace_id;
    if auth.uid() not in (old.demandeur_id, old.destinataire_id) then raise exception 'Non autorisé'; end if;
    if new.statut <> old.statut then
      if old.statut = 'envoyee' and new.statut in ('acceptee', 'declinee') and auth.uid() = old.destinataire_id then null;
      elsif old.statut = 'envoyee' and new.statut = 'close' and auth.uid() = old.demandeur_id then null;     -- le demandeur retire sa demande
      elsif old.statut = 'acceptee' and new.statut = 'close' then null;
      else new.statut := old.statut; end if;
    end if;
    if old.statut not in ('acceptee', 'close') or old.repondu_le is null then new.resultat := old.resultat; new.valeur := old.valeur; new.resultat_note := old.resultat_note; end if;
  end if;
  if new.statut in ('acceptee', 'declinee') and old.statut = 'envoyee' then new.repondu_le := now(); end if;
  -- Accord des deux côtés : ouverture de l'espace d'échange privé
  if new.statut = 'acceptee' and old.statut = 'envoyee' and new.espace_id is null then
    new.espace_id := public.be_net_espace_ouvrir(public.be_net_nom(old.demandeur_id) || ' · ' || public.be_net_nom(old.destinataire_id), array[old.demandeur_id, old.destinataire_id], old.id);
  end if;
  if (new.statut, new.resultat, new.intermediation_id) is distinct from (old.statut, old.resultat, old.intermediation_id) then
    perform public.be_net_journal('be_net_relations.maj', old.ref, jsonb_build_object('statut', new.statut, 'resultat', new.resultat, 'registre', new.intermediation_id));
  end if;
  return new;
end $$;
drop trigger if exists be_net_relations_garde on public.be_net_relations;
create trigger be_net_relations_garde before insert or update on public.be_net_relations for each row execute function public.be_net_relations_garde();

create or replace function public.be_net_relations_apres() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    -- (une relation ouverte depuis une réponse à une opportunité est déjà annoncée au candidat par l'alerte de sa réponse)
    if new.reponse_id is null then perform public.be_net_alerter(new.destinataire_id, 'relation', public.be_net_nom(new.demandeur_id) || ' souhaite entrer en relation avec vous.', 'relations'); end if;
  elsif new.statut is distinct from old.statut then
    if new.statut = 'acceptee' then perform public.be_net_alerter(new.demandeur_id, 'relation', public.be_net_nom(new.destinataire_id) || ' a accepté votre demande : votre espace d''échange est ouvert.', 'espace:' || new.espace_id);
    elsif new.statut = 'declinee' then perform public.be_net_alerter(new.demandeur_id, 'relation', 'Votre demande ' || new.ref || ' n''a pas donné suite pour le moment.', 'relations');
    end if;
  end if;
  return new;
end $$;
drop trigger if exists be_net_relations_apres on public.be_net_relations;
create trigger be_net_relations_apres after insert or update on public.be_net_relations for each row execute function public.be_net_relations_apres();

drop policy if exists "net relations lecture" on public.be_net_relations;
create policy "net relations lecture" on public.be_net_relations for select to authenticated using (demandeur_id = auth.uid() or destinataire_id = auth.uid() or public.est_admin());
drop policy if exists "net relations ajout" on public.be_net_relations;
create policy "net relations ajout" on public.be_net_relations for insert to authenticated with check ((demandeur_id = auth.uid() and public.be_net_ouvert()) or public.est_admin());
drop policy if exists "net relations modif" on public.be_net_relations;
create policy "net relations modif" on public.be_net_relations for update to authenticated
  using (demandeur_id = auth.uid() or destinataire_id = auth.uid() or public.est_admin()) with check (demandeur_id = auth.uid() or destinataire_id = auth.uid() or public.est_admin());
drop policy if exists "net relations suppression" on public.be_net_relations;
create policy "net relations suppression" on public.be_net_relations for delete to authenticated using (public.est_admin());
grant select, insert, update, delete on public.be_net_relations to authenticated;
revoke all on public.be_net_relations from anon;

-- Mes mises en relation, avec le nom de l'autre partie
create or replace function public.be_net_mes_relations()
returns table (id uuid, ref text, sens text, autre_id uuid, autre_nom text, autre_titre text, motif text, message text, statut text, espace_id uuid,
  resultat text, valeur numeric, resultat_note text, opportunite text, cree_le timestamptz, repondu_le timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.ref, case when r.demandeur_id = auth.uid() then 'envoyee' else 'recue' end,
    case when r.demandeur_id = auth.uid() then r.destinataire_id else r.demandeur_id end,
    public.be_net_nom(case when r.demandeur_id = auth.uid() then r.destinataire_id else r.demandeur_id end),
    (select p.titre from public.be_net_profils p where p.user_id = case when r.demandeur_id = auth.uid() then r.destinataire_id else r.demandeur_id end),
    r.motif, r.message, r.statut, r.espace_id, r.resultat, r.valeur, r.resultat_note, (select o.titre from public.be_net_opportunites o where o.id = r.opportunite_id), r.cree_le, r.repondu_le
  from public.be_net_relations r where r.demandeur_id = auth.uid() or r.destinataire_id = auth.uid() order by r.cree_le desc limit 500;
$$;

-- Mes réponses, avec le titre de l'opportunité (même si elle n'est plus publiée)
create or replace function public.be_net_mes_reponses()
returns table (id uuid, opportunite_id uuid, titre text, type text, auteur text, statut text, cree_le timestamptz, espace_id uuid)
language sql stable security definer set search_path = public as $$
  select r.id, r.opportunite_id, o.titre, o.type, public.be_net_nom(o.auteur_id), r.statut, r.cree_le,
    (select x.espace_id from public.be_net_relations x where x.reponse_id = r.id and x.espace_id is not null limit 1)
  from public.be_net_reponses r join public.be_net_opportunites o on o.id = r.opportunite_id
  where r.candidat_id = auth.uid() order by r.cree_le desc limit 300;
$$;

-- L'auteur d'une opportunité ouvre un espace avec un candidat (le candidat a donné son accord en répondant)
create or replace function public.be_net_espace_reponse(p_reponse uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare r public.be_net_reponses; o public.be_net_opportunites; rel uuid; e uuid;
begin
  select * into r from public.be_net_reponses where id = p_reponse;
  select * into o from public.be_net_opportunites where id = r.opportunite_id;
  if r.id is null or o.auteur_id is distinct from auth.uid() then raise exception 'Réservé à l''auteur de l''opportunité'; end if;
  if r.statut = 'retiree' then raise exception 'Le candidat a retiré sa réponse'; end if;
  select x.espace_id into e from public.be_net_relations x where x.reponse_id = r.id and x.espace_id is not null limit 1;
  if e is not null then return e; end if;
  perform set_config('be_net.interne', '1', true);
  insert into public.be_net_relations (ref, demandeur_id, destinataire_id, opportunite_id, reponse_id, motif, message, statut, repondu_le)
    values ('BE-N-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.be_net_rel_seq')::text, 4, '0'), auth.uid(), r.candidat_id, o.id, r.id,
      case when o.type in ('club_cherche_joueur', 'joueur_cherche_club', 'profil_recherche', 'emploi') then 'recrutement' when o.type in ('mission', 'sujet') then 'mission'
           when o.type = 'sponsoring' then 'sponsoring' when o.type in ('appel_projets') then 'projet' when o.type = 'associe' then 'associe' when o.type = 'intervenant' then 'intervention' else 'collaboration' end,
      left('Suite à votre réponse à « ' || o.titre || ' »', 1500), 'envoyee', null)
    returning id into rel;
  -- La réponse du candidat vaut accord : la relation est acceptée et l'espace ouvert (le trigger crée l'espace)
  update public.be_net_relations set statut = 'acceptee' where id = rel;
  if r.statut in ('envoyee', 'vue') then update public.be_net_reponses set statut = 'entretien' where id = r.id; end if;
  perform set_config('be_net.interne', '', true);
  select espace_id into e from public.be_net_relations where id = rel;
  return e;
end $$;

-- Espaces collaboratifs : un projet à plusieurs, avec des personnes déjà reliées à moi
create or replace function public.be_net_espace_creer(p_titre text, p_membres uuid[]) returns uuid
language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  if not public.be_net_ouvert() then raise exception 'BE+ Network n''est pas encore ouvert'; end if;
  if cardinality(coalesce(p_membres, '{}')) > 20 then raise exception '20 personnes au plus par espace'; end if;
  foreach u in array coalesce(p_membres, '{}') loop
    if u <> auth.uid() and not public.be_net_relies(auth.uid(), u) and not public.est_admin() then raise exception 'Invitez seulement des personnes avec qui une mise en relation est acceptée'; end if;
  end loop;
  return public.be_net_espace_ouvrir(p_titre, array_append(coalesce(p_membres, '{}'), auth.uid()), null);
end $$;
create or replace function public.be_net_espace_inviter(p_espace uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.be_net_animateur(p_espace) then raise exception 'Réservé à l''animateur de l''espace'; end if;
  if not public.be_net_relies(auth.uid(), p_user) then raise exception 'Invitez seulement des personnes avec qui une mise en relation est acceptée'; end if;
  if (select count(*) from public.be_net_espace_membres where espace_id = p_espace) >= 20 then raise exception '20 personnes au plus par espace'; end if;
  insert into public.be_net_espace_membres (espace_id, user_id) values (p_espace, p_user) on conflict do nothing;
  if public.be_net_mineur(p_user) then update public.be_net_espaces set supervise = true where id = p_espace; end if;
  perform public.be_net_alerter(p_user, 'message', 'Vous êtes invité dans l''espace « ' || (select titre from public.be_net_espaces where id = p_espace) || ' ».', 'espace:' || p_espace);
end $$;
-- Mes espaces, avec les membres et le nombre de messages non lus
create or replace function public.be_net_mes_espaces()
returns table (id uuid, titre text, supervise boolean, archive boolean, dernier_message timestamptz, non_lus int, membres jsonb, animateur boolean, relation_id uuid)
language sql stable security definer set search_path = public as $$
  select e.id, e.titre, e.supervise, e.archive, e.dernier_message,
    (select count(*)::int from public.be_net_messages g where g.espace_id = e.id and g.cree_le > m.lu_le and g.auteur_id is distinct from auth.uid()),
    (select coalesce(jsonb_agg(jsonb_build_object('id', x.user_id, 'nom', public.be_net_nom(x.user_id), 'role', x.role) order by x.role, x.user_id), '[]'::jsonb) from public.be_net_espace_membres x where x.espace_id = e.id),
    m.role = 'animateur', e.relation_id
  from public.be_net_espace_membres m join public.be_net_espaces e on e.id = m.espace_id
  where m.user_id = auth.uid() order by e.archive, e.dernier_message desc limit 200;
$$;

drop policy if exists "net espaces lecture" on public.be_net_espaces;
create policy "net espaces lecture" on public.be_net_espaces for select to authenticated using (public.be_net_membre(id) or public.be_net_admin_lit(id));
drop policy if exists "net espaces modif" on public.be_net_espaces;
create policy "net espaces modif" on public.be_net_espaces for update to authenticated
  using (public.be_net_animateur(id) or public.est_admin()) with check (public.be_net_animateur(id) or public.est_admin());
revoke all on public.be_net_espaces from anon, authenticated;
grant select on public.be_net_espaces to authenticated;
grant update (titre, archive) on public.be_net_espaces to authenticated;

drop policy if exists "net membres lecture" on public.be_net_espace_membres;
create policy "net membres lecture" on public.be_net_espace_membres for select to authenticated using (public.be_net_membre(espace_id) or public.be_net_admin_lit(espace_id));
drop policy if exists "net membres lu" on public.be_net_espace_membres;
create policy "net membres lu" on public.be_net_espace_membres for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "net membres retrait" on public.be_net_espace_membres;
create policy "net membres retrait" on public.be_net_espace_membres for delete to authenticated using (user_id = auth.uid() or public.est_admin() or public.be_net_animateur(espace_id));
revoke all on public.be_net_espace_membres from anon, authenticated;
grant select, delete on public.be_net_espace_membres to authenticated;
grant update (lu_le) on public.be_net_espace_membres to authenticated;

create or replace function public.be_net_messages_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  new.auteur_id := auth.uid(); new.cree_le := now();
  if not public.be_net_membre(new.espace_id) then raise exception 'Vous n''êtes pas membre de cet espace'; end if;
  if exists (select 1 from public.be_net_espaces e where e.id = new.espace_id and e.archive) then raise exception 'Espace archivé'; end if;
  select count(*) into n from public.be_net_messages where auteur_id = auth.uid() and cree_le > now() - interval '1 minute';
  if n >= 20 then raise exception 'Trop de messages en une minute : patientez un instant'; end if;
  if new.lien is not null and new.lien !~* '^https://' then raise exception 'Lien : seule une adresse https:// est acceptée'; end if;
  return new;
end $$;
drop trigger if exists be_net_messages_garde on public.be_net_messages;
create trigger be_net_messages_garde before insert on public.be_net_messages for each row execute function public.be_net_messages_garde();
create or replace function public.be_net_messages_apres() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.be_net_espaces set dernier_message = new.cree_le where id = new.espace_id;
  update public.be_net_espace_membres set lu_le = new.cree_le where espace_id = new.espace_id and user_id = auth.uid();
  -- une seule alerte non lue par espace et par personne (pas d'avalanche)
  insert into public.be_net_alertes (user_id, type, titre, cible)
    select m.user_id, 'message', 'Nouveau message dans « ' || (select left(titre, 80) from public.be_net_espaces where id = new.espace_id) || ' »', 'espace:' || new.espace_id
    from public.be_net_espace_membres m where m.espace_id = new.espace_id and m.user_id <> auth.uid()
      and not exists (select 1 from public.be_net_alertes a where a.user_id = m.user_id and a.cible = 'espace:' || new.espace_id and not a.lu);
  return new;
end $$;
drop trigger if exists be_net_messages_apres on public.be_net_messages;
create trigger be_net_messages_apres after insert on public.be_net_messages for each row execute function public.be_net_messages_apres();

drop policy if exists "net messages lecture" on public.be_net_messages;
create policy "net messages lecture" on public.be_net_messages for select to authenticated using (public.be_net_membre(espace_id) or public.be_net_admin_lit(espace_id));
drop policy if exists "net messages ajout" on public.be_net_messages;
create policy "net messages ajout" on public.be_net_messages for insert to authenticated with check (public.be_net_membre(espace_id));
drop policy if exists "net messages suppression" on public.be_net_messages;
create policy "net messages suppression" on public.be_net_messages for delete to authenticated using (auteur_id = auth.uid() or public.est_admin());
revoke all on public.be_net_messages from anon, authenticated;
grant select, insert, delete on public.be_net_messages to authenticated;
-- Noms des auteurs des messages d'un espace (sans e-mail)
create or replace function public.be_net_noms_espace(p_espace uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.be_net_membre(p_espace) or public.be_net_admin_lit(p_espace) then
    (select coalesce(jsonb_object_agg(m.user_id, public.be_net_nom(m.user_id)), '{}'::jsonb) from public.be_net_espace_membres m where m.espace_id = p_espace) else '{}'::jsonb end;
$$;

-- Signalements (protection des mineurs, sollicitations inappropriées, faux profils)
create or replace function public.be_net_signal_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.est_admin() then
    if tg_op = 'UPDATE' and new.traite and not old.traite then perform public.be_net_journal('be_net_signalements.traite', new.id::text, jsonb_build_object('decision', new.decision)); end if;
    return new;
  end if;
  if tg_op = 'UPDATE' then raise exception 'Non autorisé'; end if;
  new.auteur_id := auth.uid(); new.traite := false; new.decision := null;
  if new.cible_type = 'message' then
    select espace_id into new.espace_id from public.be_net_messages where id = new.cible_id;
    if new.espace_id is null or not public.be_net_membre(new.espace_id) then raise exception 'Message introuvable'; end if;
  else new.espace_id := null;
  end if;
  return new;
end $$;
drop trigger if exists be_net_signal_garde on public.be_net_signalements;
create trigger be_net_signal_garde before insert or update on public.be_net_signalements for each row execute function public.be_net_signal_garde();
drop policy if exists "net signal lecture" on public.be_net_signalements;
create policy "net signal lecture" on public.be_net_signalements for select to authenticated using (auteur_id = auth.uid() or public.est_admin());
drop policy if exists "net signal ajout" on public.be_net_signalements;
create policy "net signal ajout" on public.be_net_signalements for insert to authenticated with check (auteur_id = auth.uid());
drop policy if exists "net signal admin" on public.be_net_signalements;
create policy "net signal admin" on public.be_net_signalements for update to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "net signal suppression" on public.be_net_signalements;
create policy "net signal suppression" on public.be_net_signalements for delete to authenticated using (public.est_admin());
grant select, insert, update, delete on public.be_net_signalements to authenticated;
revoke all on public.be_net_signalements from anon;

-- ========== 6. Recommandations entre professionnels ==========
-- Seulement après une mise en relation acceptée (preuve d'un vrai échange) ; visible quand la personne recommandée l'accepte
create table if not exists public.be_net_recos (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cible_id uuid not null references auth.users (id) on delete cascade,
  texte text not null check (length(trim(texte)) between 20 and 1500),
  contexte text check (length(coalesce(contexte, '')) <= 160),     -- « Mission photo, tournoi U13 de Valognes, mai 2026 »
  statut text not null default 'proposee' check (statut in ('proposee', 'publiee', 'masquee')),
  cree_le timestamptz not null default now(),
  unique (auteur_id, cible_id)
);
alter table public.be_net_recos enable row level security;
create or replace function public.be_net_recos_garde() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.est_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.auteur_id := auth.uid(); new.statut := 'proposee';
    if new.cible_id = auth.uid() then raise exception 'On ne se recommande pas soi-même'; end if;
    if not public.be_net_relies(auth.uid(), new.cible_id) then raise exception 'Recommandez une personne avec qui vous avez réellement échangé via BE+ Network'; end if;
    return new;
  end if;
  new.auteur_id := old.auteur_id; new.cible_id := old.cible_id;
  if auth.uid() = old.cible_id then new.texte := old.texte; new.contexte := old.contexte;       -- la personne recommandée publie ou masque
  elsif auth.uid() = old.auteur_id then new.statut := 'proposee';                              -- l'auteur corrige : nouvelle validation
  else raise exception 'Non autorisé'; end if;
  return new;
end $$;
drop trigger if exists be_net_recos_garde on public.be_net_recos;
create trigger be_net_recos_garde before insert or update on public.be_net_recos for each row execute function public.be_net_recos_garde();
create or replace function public.be_net_recos_apres() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or (new.statut = 'proposee' and old.statut <> 'proposee') then
    perform public.be_net_alerter(new.cible_id, 'recommandation', public.be_net_nom(new.auteur_id) || ' vous a écrit une recommandation : publiez-la ou masquez-la.', 'fiche');
  end if;
  return new;
end $$;
drop trigger if exists be_net_recos_apres on public.be_net_recos;
create trigger be_net_recos_apres after insert or update on public.be_net_recos for each row execute function public.be_net_recos_apres();
drop policy if exists "net recos lecture" on public.be_net_recos;
create policy "net recos lecture" on public.be_net_recos for select to authenticated using (auteur_id = auth.uid() or cible_id = auth.uid() or public.est_admin()
  or (statut = 'publiee' and public.be_net_ouvert() and exists (select 1 from public.be_net_profils p where p.user_id = cible_id and p.visible)));
drop policy if exists "net recos ajout" on public.be_net_recos;
create policy "net recos ajout" on public.be_net_recos for insert to authenticated with check (auteur_id = auth.uid() and public.be_net_ouvert());
drop policy if exists "net recos modif" on public.be_net_recos;
create policy "net recos modif" on public.be_net_recos for update to authenticated using (auteur_id = auth.uid() or cible_id = auth.uid() or public.est_admin())
  with check (auteur_id = auth.uid() or cible_id = auth.uid() or public.est_admin());
drop policy if exists "net recos suppression" on public.be_net_recos;
create policy "net recos suppression" on public.be_net_recos for delete to authenticated using (auteur_id = auth.uid() or cible_id = auth.uid() or public.est_admin());
grant select, insert, update, delete on public.be_net_recos to authenticated;
revoke all on public.be_net_recos from anon;
-- Recommandations d'un compte, avec le nom de l'auteur
create or replace function public.be_net_recos_de(p_user uuid)
returns table (id uuid, auteur_id uuid, auteur text, texte text, contexte text, statut text, cree_le timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.auteur_id, public.be_net_nom(r.auteur_id), r.texte, r.contexte, r.statut, r.cree_le from public.be_net_recos r
  where r.cible_id = p_user and (r.statut = 'publiee' and public.be_net_ouvert() or p_user = auth.uid() or public.est_admin()) order by r.cree_le desc limit 50;
$$;

-- ========== 7. Administration ==========
-- Tableau de bord : profils, opportunités, réponses, mises en relation, résultats, valeur déclarée, registre, signalements
create or replace function public.be_net_chiffres() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return jsonb_build_object(
    'profils', (select count(*) from public.be_net_profils),
    'visibles', (select count(*) from public.be_net_profils where visible),
    'verifies', (select count(*) from public.be_net_profils where verifie),
    'mineurs', (select count(*) from public.be_net_profils p where public.be_net_mineur(p.user_id)),
    'par_type', (select coalesce(jsonb_object_agg(type_profil, n), '{}'::jsonb) from (select type_profil, count(*) n from public.be_net_profils group by 1) x),
    'opp', (select coalesce(jsonb_object_agg(statut, n), '{}'::jsonb) from (select statut, count(*) n from public.be_net_opportunites group by 1) x),
    'opp_par_type', (select coalesce(jsonb_object_agg(type, n), '{}'::jsonb) from (select type, count(*) n from public.be_net_opportunites where statut in ('publiee', 'pourvue', 'close') group by 1) x),
    'reponses', (select count(*) from public.be_net_reponses),
    'reponses_retenues', (select count(*) from public.be_net_reponses where statut in ('retenue', 'entretien')),
    'relations', (select coalesce(jsonb_object_agg(statut, n), '{}'::jsonb) from (select statut, count(*) n from public.be_net_relations group by 1) x),
    'resultats', (select coalesce(jsonb_object_agg(resultat, n), '{}'::jsonb) from (select resultat, count(*) n from public.be_net_relations where statut in ('acceptee', 'close') group by 1) x),
    'valeur_declaree', (select coalesce(sum(valeur), 0) from public.be_net_relations),
    'au_registre', (select count(*) from public.be_net_relations where intermediation_id is not null),
    'espaces', (select count(*) from public.be_net_espaces where not archive),
    'messages_30j', (select count(*) from public.be_net_messages where cree_le > now() - interval '30 days'),
    'signalements', (select count(*) from public.be_net_signalements where not traite),
    'territoires', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select coalesce(nullif(territoire, ''), 'Non précisé') territoire, count(*) n from public.be_net_profils where visible group by 1 order by 2 desc limit 12) x)
  );
end $$;
-- Mises en relation (admin) avec les noms des deux parties
create or replace function public.be_net_admin_relations()
returns table (id uuid, ref text, demandeur text, destinataire text, motif text, statut text, resultat text, valeur numeric, resultat_note text, opportunite text,
  intermediation_id uuid, cree_le timestamptz, repondu_le timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return query select r.id, r.ref, public.be_net_nom(r.demandeur_id), public.be_net_nom(r.destinataire_id), r.motif, r.statut, r.resultat, r.valeur, r.resultat_note,
    (select o.titre from public.be_net_opportunites o where o.id = r.opportunite_id), r.intermediation_id, r.cree_le, r.repondu_le
  from public.be_net_relations r order by r.cree_le desc limit 2000;
end $$;
-- Inscrire une mise en relation au registre des intermédiations (origine « network ») ; la rémunération se règle ensuite
-- dans l'onglet Registre, avec ses garde-fous (opération réglementée = validation juridique obligatoire)
create or replace function public.be_net_vers_registre(p_relation uuid, p_org uuid default null, p_reglementee boolean default false) returns uuid
language plpgsql security definer set search_path = public as $$
declare r public.be_net_relations; i uuid;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  select * into r from public.be_net_relations where id = p_relation;
  if r.id is null then raise exception 'Mise en relation introuvable'; end if;
  if r.intermediation_id is not null then return r.intermediation_id; end if;
  insert into public.be_intermediations (origine, module_id, org_id, partie_a, partie_b, date_mise_en_relation, etat, prestation, montant_genere, reglementee, territoire, notes)
  values ('network', 'network', p_org, public.be_net_nom(r.demandeur_id), public.be_net_nom(r.destinataire_id), coalesce(r.repondu_le, r.cree_le)::date,
    case r.resultat when 'en_cours' then 'ouverte' when 'sans_suite' then 'perdue' else 'conclue' end,
    left(r.motif || coalesce(' · ' || nullif(r.resultat, 'en_cours'), '') || coalesce(' · ' || r.resultat_note, ''), 1000), r.valeur, coalesce(p_reglementee, false),
    (select p.territoire from public.be_net_profils p where p.user_id = r.destinataire_id), 'BE+ Network, référence ' || r.ref)
  returning id into i;
  update public.be_net_relations set intermediation_id = i where id = r.id;
  return i;
end $$;
-- Valider l'accord parental d'un mineur (écrit dans be_carriere, comme pour POTENTIEL)
create or replace function public.be_net_accord_parental(p_user uuid, p_accord boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  insert into public.be_carriere (user_id, mineur, accord_parental) values (p_user, true, p_accord)
    on conflict (user_id) do update set accord_parental = excluded.accord_parental, mineur = true;
  perform public.be_net_journal('be_carriere.accord_parental', p_user::text, jsonb_build_object('accord', p_accord, 'depuis', 'network'));
end $$;
-- Ménage (RGPD, conservation limitée) : opportunités échues fermées, alertes lues de plus de 90 jours effacées,
-- demandes sans réponse depuis 60 jours closes, espaces sans message depuis 12 mois archivés
create or replace function public.be_net_menage() returns jsonb
language plpgsql security definer set search_path = public as $$
declare a int; b int; c int; d int;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  update public.be_net_opportunites set statut = 'close' where statut = 'publiee' and date_limite < current_date - 30; get diagnostics a = row_count;
  delete from public.be_net_alertes where lu and cree_le < now() - interval '90 days'; get diagnostics b = row_count;
  update public.be_net_relations set statut = 'close' where statut = 'envoyee' and cree_le < now() - interval '60 days'; get diagnostics c = row_count;
  update public.be_net_espaces set archive = true where not archive and dernier_message < now() - interval '12 months'; get diagnostics d = row_count;
  perform public.be_net_journal('be_net.menage', null, jsonb_build_object('opportunites', a, 'alertes', b, 'demandes', c, 'espaces', d));
  return jsonb_build_object('opportunites', a, 'alertes', b, 'demandes', c, 'espaces', d);
end $$;

-- ========== 8. Droits d'exécution ==========
do $$ declare f text; begin
  foreach f in array array['be_net_reglage(text, integer)', 'be_net_mineur(uuid)', 'be_net_protege(uuid)', 'be_net_ouvert()', 'be_net_nom(uuid)', 'be_net_badges(uuid)',
    'be_net_journal(text, text, jsonb)', 'be_net_alerter(uuid, text, text, text)', 'be_net_vue(uuid)',
    'be_net_annuaire(text, text, text, text, text, boolean, integer)', 'be_net_auteur_opp(uuid)', 'be_net_reponses_opp(uuid)', 'be_net_mes_reponses()',
    'be_net_membre(uuid)', 'be_net_animateur(uuid)', 'be_net_admin_lit(uuid)', 'be_net_relies(uuid, uuid)', 'be_net_mes_relations()', 'be_net_espace_reponse(uuid)',
    'be_net_espace_creer(text, uuid[])', 'be_net_espace_inviter(uuid, uuid)', 'be_net_mes_espaces()', 'be_net_noms_espace(uuid)', 'be_net_recos_de(uuid)',
    'be_net_chiffres()', 'be_net_admin_relations()', 'be_net_vers_registre(uuid, uuid, boolean)', 'be_net_accord_parental(uuid, boolean)', 'be_net_menage()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
-- Fonctions internes : jamais appelées directement depuis le site
revoke all on function public.be_net_journal(text, text, jsonb) from authenticated;
revoke all on function public.be_net_alerter(uuid, text, text, text) from authenticated;
