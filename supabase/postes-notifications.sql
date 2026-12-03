-- ================================================================
-- Casa Besports : donner tous les postes et toutes les offres BE+ depuis Admin › Abonnés,
-- et envoyer une notification à une personne ou à un groupe choisi (Admin › Notifications).
-- Guide pas à pas : docs/POSTES-ET-NOTIFICATIONS.md
--
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller tout ce fichier › Run.
-- À lancer APRÈS abonnes.sql, paiements.sql, vestiaire.sql, offres.sql et notifications.sql (déjà faits).
-- Le script peut être relancé sans risque.
--
-- Ce que ça ajoute (tout est vérifié par Supabase, réservé à l'administrateur) :
--   1. Offrir une formule (BE+, BE+ Famille, BE+ Jeunes, BE+ Papier, La Gazette, Club PRO, Analyse vidéo Pro…)
--      à un abonné, pour une durée choisie ou sans date de fin, et la lui retirer.
--      Les abonnements payés par carte (Stripe) ne sont jamais modifiés ici.
--   2. Placer un abonné dans le Vestiaire d'un club : joueur, parent, encadrant ou staff (coach),
--      section seniors ou jeunes, directement validé. Le retirer.
--   3. La liste des abonnés montre maintenant toutes ses offres, ses vestiaires et s'il reçoit les notifications.
--   4. L'historique des notifications garde à qui chacune a été envoyée.
-- ================================================================

-- ========== 1. Les offres données par l'administrateur ==========
alter table public.abonnements add column if not exists offert_admin boolean not null default false;

-- Une offre donnée par l'administrateur s'arrête à sa date de fin (si elle en a une)
create or replace function public.abo_en_cours(statut text, fin timestamptz, offert boolean) returns boolean
language sql stable as $$
  select statut in ('active', 'trialing', 'past_due') and (not coalesce(offert, false) or fin is null or fin > now());
$$;

-- Club PRO : compte aussi les offres données par l'administrateur (même règle que offres.sql, sinon)
create or replace function public.cp_abonne(u uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.abonnements b join auth.users x on x.id = u
    where (b.user_id = u or b.email = lower(x.email)) and b.formule in ('club-pro', 'club-pro-video')
      and (not b.cadeau or b.offert_admin) and public.abo_en_cours(b.statut, b.fin, b.offert_admin));
$$;
revoke all on function public.cp_abonne(uuid) from public, anon, authenticated;
grant execute on function public.cp_abonne(uuid) to service_role;

-- Offrir une formule (fin = null : sans date de fin). Si la personne l'a déjà en offert, la date est mise à jour.
create or replace function public.admin_offrir(u uuid, formule text, fin timestamptz default null) returns bigint
language plpgsql security definer set search_path = public, auth as $$
declare x record; r bigint;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  if formule is null or formule !~ '^[a-z0-9-]{2,30}$' then raise exception 'Formule inconnue'; end if;
  if fin is not null and fin <= now() then raise exception 'La date de fin doit être dans le futur'; end if;
  select id, lower(email) as email, coalesce(raw_user_meta_data ->> 'name', raw_user_meta_data ->> 'full_name') as nom
    into x from auth.users where id = u and deleted_at is null;
  if x.id is null then raise exception 'Compte introuvable'; end if;
  select b.id into r from public.abonnements b
    where b.user_id = u and b.formule = admin_offrir.formule and b.offert_admin and public.abo_en_cours(b.statut, b.fin, true)
    order by b.id desc limit 1;
  if r is not null then
    update public.abonnements set fin = admin_offrir.fin, maj_le = now() where id = r;
    return r;
  end if;
  insert into public.abonnements (user_id, email, nom, formule, periode, cadeau, statut, fin, montant, offert_admin)
  values (u, coalesce(x.email, ''), x.nom, admin_offrir.formule, 'mois', false, 'active', admin_offrir.fin, 0, true)
  returning id into r;
  return r;
end $$;
revoke all on function public.admin_offrir(uuid, text, timestamptz) from public, anon;
grant execute on function public.admin_offrir(uuid, text, timestamptz) to authenticated;

-- Retirer une offre donnée par l'administrateur (un abonnement payé se résilie dans Stripe, pas ici)
create or replace function public.admin_retirer_offre(a bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  if not exists (select 1 from public.abonnements where id = a and offert_admin) then
    raise exception 'Seules les offres données depuis l''espace admin se retirent ici. Un abonnement payé se résilie dans Stripe.';
  end if;
  update public.abonnements set statut = 'canceled', fin = now(), maj_le = now() where id = a and offert_admin;
end $$;
revoke all on function public.admin_retirer_offre(bigint) from public, anon;
grant execute on function public.admin_retirer_offre(bigint) to authenticated;

-- ========== 2. Placer un abonné dans le Vestiaire d'un club ==========
-- qualite : joueur, parent ou encadrant · staff = true : coach / staff (gère planning, causeries, membres)
-- Section jeunes : seul le prénom et l'initiale du nom sont gardés (protection des mineurs, comme vestiaire.sql)
create or replace function public.admin_vestiaire(u uuid, club text, section text, qualite text, staff boolean, nom text) returns uuid
language plpgsql security definer set search_path = public, auth as $$
#variable_conflict use_column
declare n text := trim(coalesce(admin_vestiaire.nom, '')); r uuid;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  if not exists (select 1 from auth.users where id = u and deleted_at is null) then raise exception 'Compte introuvable'; end if;
  if coalesce(trim(admin_vestiaire.club), '') = '' or char_length(admin_vestiaire.club) > 60 then raise exception 'Choisissez un club'; end if;
  if admin_vestiaire.section not in ('seniors', 'jeunes') then raise exception 'Section inconnue'; end if;
  if admin_vestiaire.qualite not in ('joueur', 'parent', 'encadrant') then raise exception 'Qualité inconnue'; end if;
  if admin_vestiaire.section = 'jeunes' and admin_vestiaire.qualite = 'joueur' and position(' ' in n) > 0 then
    n := split_part(n, ' ', 1) || ' ' || upper(left(split_part(n, ' ', 2), 1)) || '.';
  end if;
  n := left(n, 40);
  if char_length(n) < 2 then raise exception 'Écrivez le nom (2 lettres au moins)'; end if;
  select id into r from public.vestiaire_membres m where m.club = admin_vestiaire.club and m.user_id = u and m.section = admin_vestiaire.section limit 1;
  if r is not null then
    update public.vestiaire_membres set qualite = admin_vestiaire.qualite, staff = coalesce(admin_vestiaire.staff, false), statut = 'valide', nom = n where id = r;
    return r;
  end if;
  insert into public.vestiaire_membres (club, user_id, nom, section, qualite, statut, staff)
  values (admin_vestiaire.club, u, n, admin_vestiaire.section, admin_vestiaire.qualite, 'valide', coalesce(admin_vestiaire.staff, false))
  on conflict (club, user_id, nom) do update set section = excluded.section, qualite = excluded.qualite, statut = 'valide', staff = excluded.staff
  returning id into r;
  return r;
end $$;
revoke all on function public.admin_vestiaire(uuid, text, text, text, boolean, text) from public, anon;
grant execute on function public.admin_vestiaire(uuid, text, text, text, boolean, text) to authenticated;
-- (Retirer quelqu'un d'un vestiaire : l'administrateur le peut déjà, règle « vs membres retrait » de vestiaire.sql)

-- ========== 3. Liste des abonnés : toutes les offres, les vestiaires, les notifications ==========
create or replace function public.cba_offres(u uuid, mail text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if to_regclass('public.abonnements') is null then return '[]'::jsonb; end if;
  execute 'select coalesce(jsonb_agg(jsonb_build_object(''id'', a.id, ''formule'', a.formule, ''periode'', a.periode, ''statut'', a.statut,
             ''fin'', a.fin, ''cadeau'', a.cadeau, ''offert_admin'', a.offert_admin,
             ''actif'', case when a.cadeau and not a.offert_admin then a.fin is not null and a.fin > now() else public.abo_en_cours(a.statut, a.fin, a.offert_admin) end)
             order by a.cree_le desc), ''[]''::jsonb)
           from public.abonnements a where a.user_id = $1 or (a.email = $2 and $2 is not null and $2 <> '''')' into r using u, mail;
  return r;
end $$;
create or replace function public.cba_vestiaires(u uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if to_regclass('public.vestiaire_membres') is null then return '[]'::jsonb; end if;
  execute 'select coalesce(jsonb_agg(jsonb_build_object(''id'', m.id, ''club'', m.club, ''section'', m.section, ''qualite'', m.qualite,
             ''staff'', m.staff, ''statut'', m.statut, ''nom'', m.nom) order by m.cree_le), ''[]''::jsonb)
           from public.vestiaire_membres m where m.user_id = $1' into r using u;
  return r;
end $$;
create or replace function public.cba_appareils(u uuid) returns int
language plpgsql stable security definer set search_path = public as $$
declare r int;
begin
  if to_regclass('public.push_abonnements') is null then return 0; end if;
  execute 'select count(*)::int from public.push_abonnements where user_id = $1' into r using u;
  return r;
end $$;
revoke all on function public.cba_offres(uuid, text) from public;
revoke all on function public.cba_vestiaires(uuid) from public;
revoke all on function public.cba_appareils(uuid) from public;

drop function if exists public.liste_abonnes();
create function public.liste_abonnes()
returns table (
  id uuid, email text, telephone text, nom text, email_confirme boolean,
  inscrit_le timestamptz, derniere_connexion timestamptz,
  numero_membre text, formule text, periode text, statut_abonnement text, fin_abonnement timestamptz,
  etiquette text, club text, demande text,
  offres jsonb, vestiaires jsonb, appareils int
)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return query
  select u.id, lower(u.email)::text, u.phone::text,
         coalesce(e.nom, u.raw_user_meta_data ->> 'name', u.raw_user_meta_data ->> 'full_name')::text,
         (u.email_confirmed_at is not null),
         u.created_at, u.last_sign_in_at,
         public.cba_numero_membre(u.id),
         ab.formule, ab.periode, ab.statut, ab.fin,
         e.role, e.club,
         public.cba_demande(u.id),
         public.cba_offres(u.id, lower(u.email)),
         public.cba_vestiaires(u.id),
         public.cba_appareils(u.id)
  from auth.users u
  left join public.equipe e on e.email = lower(u.email)
  left join lateral public.cba_abonnement(u.id, lower(u.email)) ab on true
  where u.deleted_at is null
  order by u.created_at desc;
end $$;
revoke all on function public.liste_abonnes() from public;
grant execute on function public.liste_abonnes() to authenticated;

-- ========== 4. Historique : à qui la notification a été envoyée ==========
alter table public.notifications_envoyees add column if not exists cible text;
