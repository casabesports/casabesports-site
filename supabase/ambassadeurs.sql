-- Casa Besports : programme Ambassadeur BE+ (js/ambassadeur.js, guide docs/AMBASSADEURS.md).
-- À coller une seule fois dans Supabase › SQL Editor › New query, puis « Run ».
-- À lancer APRÈS supabase/administration.sql (fonction est_admin()). paiements.sql et bibliotheque.sql sont facultatifs :
-- s'ils sont déjà lancés, les ventes des filleuls créent toutes seules une commission « à valider ».
-- Le script peut être relancé sans risque : il ne touche jamais aux réglages ni aux commissions déjà enregistrés.
--
-- Règles tenues par la base (pas seulement par le site) :
--  * chacun ne voit que SON statut, SES commissions et SES demandes ; un ambassadeur ne voit jamais le nom ni l'e-mail de ses filleuls ;
--  * une personne n'est rattachée qu'à un seul ambassadeur, une seule fois, jamais à elle-même ;
--  * une commission naît toujours « à valider » : seul l'administrateur la valide, la corrige, l'annule ou la marque « versée » ;
--  * les avantages (événements, invitations) ne sont visibles que des ambassadeurs actifs, selon leur ville et leur palier.

-- ========== 1. Réglages du programme (une seule ligne, modifiable dans Espace admin › Ambassadeurs) ==========
create table if not exists public.ambassadeur_reglages (
  id int primary key default 1 check (id = 1),
  ouvert boolean not null default true,                     -- le bouton « Devenir ambassadeur » est proposé à tous les membres
  taux_abonnement numeric(5, 2) not null default 15,        -- % du premier paiement d'un abonnement BE+
  taux_boutique numeric(5, 2) not null default 10,          -- % d'une commande de la boutique
  taux_livre numeric(5, 2) not null default 10,             -- % d'un livre numérique de la Bibliothèque
  duree_jours int not null default 90 check (duree_jours between 1 and 3650),   -- durée pendant laquelle les achats d'un filleul rapportent
  seuil_versement numeric(10, 2) not null default 30,       -- montant validé à atteindre avant un versement
  palier_confirme int not null default 5,                   -- ventes validées pour « Ambassadeur confirmé »
  palier_or int not null default 20,                        -- ventes validées pour « Ambassadeur Or »
  message text,                                             -- mot de l'équipe affiché en haut du tableau de bord
  maj_le timestamptz not null default now()
);
insert into public.ambassadeur_reglages (id) values (1) on conflict (id) do nothing;
alter table public.ambassadeur_reglages enable row level security;
drop policy if exists "tous lisent les reglages ambassadeur" on public.ambassadeur_reglages;
create policy "tous lisent les reglages ambassadeur" on public.ambassadeur_reglages for select to anon, authenticated using (true);
drop policy if exists "admin regle le programme ambassadeur" on public.ambassadeur_reglages;
create policy "admin regle le programme ambassadeur" on public.ambassadeur_reglages for update to authenticated using (public.est_admin()) with check (public.est_admin());
grant select on public.ambassadeur_reglages to anon, authenticated;
grant update on public.ambassadeur_reglages to authenticated;

-- ========== 2. Les ambassadeurs ==========
create table if not exists public.ambassadeurs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z0-9-]{4,24}$'),   -- code personnel : liens et QR code (?amb=CODE)
  nom text not null check (char_length(nom) between 2 and 80),     -- nom affiché
  ville text not null check (char_length(ville) between 2 and 60),
  reseaux text check (char_length(reseaux) <= 300),                -- comptes réseaux sociaux (facultatif)
  motivation text check (char_length(motivation) <= 1000),
  statut text not null default 'actif' check (statut in ('actif', 'pause', 'suspendu', 'retire')),
  palier_force text check (palier_force in ('ambassadeur', 'confirme', 'or')),   -- palier donné à la main par l'admin (sinon calculé)
  note_admin text,                                                 -- jamais montrée à l'ambassadeur (lue par l'admin seul, voir la vue plus bas)
  charte_le timestamptz not null default now(),                    -- date d'acceptation de la charte
  majeur boolean not null default false check (majeur),            -- la personne déclare avoir 18 ans ou plus
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
create index if not exists ambassadeurs_ville on public.ambassadeurs (lower(ville));
alter table public.ambassadeurs enable row level security;
drop policy if exists "ambassadeur lit sa fiche" on public.ambassadeurs;
create policy "ambassadeur lit sa fiche" on public.ambassadeurs for select to authenticated using (user_id = auth.uid() or public.est_admin());
drop policy if exists "admin gere les ambassadeurs" on public.ambassadeurs;
create policy "admin gere les ambassadeurs" on public.ambassadeurs for update to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "admin retire un ambassadeur" on public.ambassadeurs;
create policy "admin retire un ambassadeur" on public.ambassadeurs for delete to authenticated using (public.est_admin());
-- Écriture par l'ambassadeur : seulement via les fonctions plus bas (pas d'insert/update direct).
-- La note de l'admin ne remonte jamais chez l'ambassadeur : elle n'est lue que par amb_admin_liste().
revoke all on public.ambassadeurs from anon, authenticated;
grant select (user_id, code, nom, ville, reseaux, motivation, statut, palier_force, charte_le, majeur, cree_le, maj_le) on public.ambassadeurs to authenticated;
grant update (statut, palier_force, note_admin, nom, ville, maj_le) on public.ambassadeurs to authenticated;
grant delete on public.ambassadeurs to authenticated;

-- ========== 3. Filleuls (qui est venu par quel ambassadeur) ==========
create table if not exists public.ambassadeur_filleuls (
  filleul_id uuid primary key references auth.users (id) on delete cascade,   -- une personne = un seul ambassadeur
  ambassadeur_id uuid not null references public.ambassadeurs (user_id) on delete cascade,
  code text not null,
  source text check (source in ('lien', 'qr', 'produit', 'abonnement', 'manuel')),
  rattache_le timestamptz not null default now(),
  check (filleul_id <> ambassadeur_id)
);
create index if not exists ambassadeur_filleuls_amb on public.ambassadeur_filleuls (ambassadeur_id);
alter table public.ambassadeur_filleuls enable row level security;
drop policy if exists "admin lit les filleuls" on public.ambassadeur_filleuls;
create policy "admin lit les filleuls" on public.ambassadeur_filleuls for select to authenticated using (public.est_admin());
drop policy if exists "admin gere les filleuls" on public.ambassadeur_filleuls;
create policy "admin gere les filleuls" on public.ambassadeur_filleuls for delete to authenticated using (public.est_admin());
revoke all on public.ambassadeur_filleuls from anon, authenticated;
grant select, delete on public.ambassadeur_filleuls to authenticated;

-- ========== 4. Commissions ==========
create table if not exists public.ambassadeur_commissions (
  id bigint generated always as identity primary key,
  ambassadeur_id uuid not null references public.ambassadeurs (user_id) on delete cascade,
  filleul_id uuid references auth.users (id) on delete set null,
  origine text not null check (origine in ('abonnement', 'boutique', 'livre', 'evenement', 'partenaire', 'manuel')),
  reference text unique,                  -- ex. abonnement:12 (évite les doublons)
  libelle text not null,                  -- ce que voit l'ambassadeur (« Abonnement BE+ », « Commande boutique »…), jamais un nom
  montant_vente numeric(10, 2),
  taux numeric(5, 2),
  commission numeric(10, 2) not null check (commission >= 0),
  statut text not null default 'a_valider' check (statut in ('a_valider', 'validee', 'versee', 'annulee')),
  note text,
  cree_le timestamptz not null default now(),
  valide_le timestamptz,
  verse_le timestamptz
);
create index if not exists ambassadeur_commissions_amb on public.ambassadeur_commissions (ambassadeur_id, cree_le desc);
alter table public.ambassadeur_commissions enable row level security;
drop policy if exists "ambassadeur lit ses commissions" on public.ambassadeur_commissions;
create policy "ambassadeur lit ses commissions" on public.ambassadeur_commissions for select to authenticated using (ambassadeur_id = auth.uid() or public.est_admin());
drop policy if exists "admin ajoute une commission" on public.ambassadeur_commissions;
create policy "admin ajoute une commission" on public.ambassadeur_commissions for insert to authenticated with check (public.est_admin());
drop policy if exists "admin modifie une commission" on public.ambassadeur_commissions;
create policy "admin modifie une commission" on public.ambassadeur_commissions for update to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "admin supprime une commission" on public.ambassadeur_commissions;
create policy "admin supprime une commission" on public.ambassadeur_commissions for delete to authenticated using (public.est_admin());
revoke all on public.ambassadeur_commissions from anon, authenticated;
-- L'identifiant du filleul n'est pas lisible depuis le site (ni par l'ambassadeur, ni par l'admin) : rien ne permet de savoir qui a acheté.
grant select (id, ambassadeur_id, origine, reference, libelle, montant_vente, taux, commission, statut, note, cree_le, valide_le, verse_le) on public.ambassadeur_commissions to authenticated;
grant insert (ambassadeur_id, origine, reference, libelle, montant_vente, taux, commission, statut, note) on public.ambassadeur_commissions to authenticated;
grant update (commission, statut, note, valide_le, verse_le, libelle) on public.ambassadeur_commissions to authenticated;
grant delete on public.ambassadeur_commissions to authenticated;
grant usage, select on sequence public.ambassadeur_commissions_id_seq to authenticated;

-- ========== 5. Avantages : événements de la ville, nationaux, invitations des partenaires ==========
create table if not exists public.ambassadeur_avantages (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (char_length(titre) between 2 and 120),
  description text check (char_length(description) <= 1500),
  portee text not null default 'ville' check (portee in ('ville', 'national')),
  ville text,                              -- pour portee = ville (ex. Cherbourg-en-Cotentin)
  partenaire text,                         -- partenaire qui offre l'accès (texte libre)
  type text not null default 'evenement' check (type in ('evenement', 'invitation', 'rencontre', 'reduction', 'autre')),
  date_evt timestamptz,
  lieu text,
  lien text check (lien is null or lien ~ '^https://'),
  places int check (places is null or places >= 0),
  palier_min text not null default 'ambassadeur' check (palier_min in ('ambassadeur', 'confirme', 'or')),
  actif boolean not null default true,
  cree_le timestamptz not null default now()
);
alter table public.ambassadeur_avantages enable row level security;

create table if not exists public.ambassadeur_demandes (
  id bigint generated always as identity primary key,
  avantage_id uuid not null references public.ambassadeur_avantages (id) on delete cascade,
  ambassadeur_id uuid not null references public.ambassadeurs (user_id) on delete cascade,
  statut text not null default 'demandee' check (statut in ('demandee', 'accordee', 'refusee', 'annulee')),
  message text check (char_length(message) <= 500),
  cree_le timestamptz not null default now(),
  unique (avantage_id, ambassadeur_id)
);
alter table public.ambassadeur_demandes enable row level security;

-- ========== 6. Fonctions ==========
-- Palier calculé : ventes validées ou versées (ou palier donné par l'admin)
create or replace function public.amb_palier(p_uid uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(a.palier_force,
    case when n.v >= r.palier_or then 'or' when n.v >= r.palier_confirme then 'confirme' else 'ambassadeur' end)
  from public.ambassadeurs a
  cross join public.ambassadeur_reglages r
  cross join lateral (select count(*)::int v from public.ambassadeur_commissions c where c.ambassadeur_id = a.user_id and c.statut in ('validee', 'versee')) n
  where a.user_id = p_uid and r.id = 1;
$$;
create or replace function public.amb_rang(p text) returns int language sql immutable as $$ select case p when 'or' then 3 when 'confirme' then 2 else 1 end $$;
revoke all on function public.amb_palier(uuid) from public;
grant execute on function public.amb_palier(uuid) to authenticated;

-- Ambassadeur actif ?
create or replace function public.amb_actif() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ambassadeurs where user_id = auth.uid() and statut = 'actif');
$$;
revoke all on function public.amb_actif() from public;
grant execute on function public.amb_actif() to authenticated;

drop policy if exists "ambassadeurs lisent les avantages" on public.ambassadeur_avantages;
create policy "ambassadeurs lisent les avantages" on public.ambassadeur_avantages for select to authenticated
  using (public.est_admin() or (actif and public.amb_actif()));
drop policy if exists "admin gere les avantages" on public.ambassadeur_avantages;
create policy "admin gere les avantages" on public.ambassadeur_avantages for all to authenticated using (public.est_admin()) with check (public.est_admin());
revoke all on public.ambassadeur_avantages from anon, authenticated;
grant select, insert, update, delete on public.ambassadeur_avantages to authenticated;

drop policy if exists "ambassadeur lit ses demandes" on public.ambassadeur_demandes;
create policy "ambassadeur lit ses demandes" on public.ambassadeur_demandes for select to authenticated using (ambassadeur_id = auth.uid() or public.est_admin());
drop policy if exists "admin repond aux demandes" on public.ambassadeur_demandes;
create policy "admin repond aux demandes" on public.ambassadeur_demandes for update to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "admin supprime une demande" on public.ambassadeur_demandes;
create policy "admin supprime une demande" on public.ambassadeur_demandes for delete to authenticated using (public.est_admin());
revoke all on public.ambassadeur_demandes from anon, authenticated;
grant select, update, delete on public.ambassadeur_demandes to authenticated;

-- Devenir ambassadeur (ou reprendre après une pause / un départ). Un compte suspendu par l'admin ne peut pas se réactiver seul.
create or replace function public.amb_activer(p_nom text, p_ville text, p_reseaux text default null, p_motivation text default null, p_majeur boolean default false)
returns public.ambassadeurs
language plpgsql security definer set search_path = public, auth as $$
declare
  u uuid := auth.uid(); r public.ambassadeurs; base text; c text; i int := 0;
begin
  if u is null then raise exception 'Connectez-vous pour devenir ambassadeur.'; end if;
  if not coalesce((select ouvert from public.ambassadeur_reglages where id = 1), true) and not public.est_admin() then raise exception 'Le programme ambassadeur n''accepte pas de nouvelles inscriptions pour le moment.'; end if;
  if not coalesce(p_majeur, false) then raise exception 'Le programme ambassadeur est réservé aux personnes de 18 ans ou plus.'; end if;
  p_nom := btrim(coalesce(p_nom, '')); p_ville := btrim(coalesce(p_ville, ''));
  if char_length(p_nom) < 2 then raise exception 'Indiquez votre nom.'; end if;
  if char_length(p_ville) < 2 then raise exception 'Indiquez votre ville.'; end if;
  select * into r from public.ambassadeurs where user_id = u;
  if found then
    if r.statut = 'suspendu' then raise exception 'Votre statut d''ambassadeur est suspendu. Écrivez à l''équipe BE+ depuis la page Contact.'; end if;
    update public.ambassadeurs set statut = 'actif', nom = left(p_nom, 80), ville = left(p_ville, 60), reseaux = nullif(left(btrim(coalesce(p_reseaux, '')), 300), ''),
      motivation = nullif(left(btrim(coalesce(p_motivation, '')), 1000), ''), majeur = true, charte_le = now(), maj_le = now()
      where user_id = u returning * into r;
    return r;
  end if;
  -- Code lisible : 6 premières lettres du prénom + 3 caractères (ex. CAMILLE-7F3)
  base := upper(regexp_replace(translate(split_part(p_nom, ' ', 1), 'àâäáãéèêëíìîïóòôöõúùûüçñÀÂÄÁÃÉÈÊËÍÌÎÏÓÒÔÖÕÚÙÛÜÇÑ', 'aaaaaeeeeiiiiooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN'), '[^A-Za-z0-9]', '', 'g'));
  base := left(case when char_length(base) >= 2 then base else 'BE' end, 8);
  loop
    c := base || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 3));
    exit when not exists (select 1 from public.ambassadeurs where code = c);
    i := i + 1; if i > 30 then raise exception 'Code indisponible, réessayez.'; end if;
  end loop;
  insert into public.ambassadeurs (user_id, code, nom, ville, reseaux, motivation, majeur)
    values (u, c, left(p_nom, 80), left(p_ville, 60), nullif(left(btrim(coalesce(p_reseaux, '')), 300), ''), nullif(left(btrim(coalesce(p_motivation, '')), 1000), ''), true)
    returning * into r;
  return r;
end $$;
revoke all on function public.amb_activer(text, text, text, text, boolean) from public;
grant execute on function public.amb_activer(text, text, text, text, boolean) to authenticated;

-- Mettre en pause ou quitter le programme (les commissions déjà validées restent dues)
create or replace function public.amb_statut(p_statut text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_statut not in ('pause', 'retire') then raise exception 'Choix inconnu.'; end if;
  update public.ambassadeurs set statut = p_statut, maj_le = now() where user_id = auth.uid() and statut <> 'suspendu';
end $$;
revoke all on function public.amb_statut(text) from public;
grant execute on function public.amb_statut(text) to authenticated;

-- Rattacher la personne connectée à l'ambassadeur dont elle a suivi le lien (une seule fois, jamais à soi-même)
create or replace function public.amb_rattacher(p_code text, p_source text default 'lien') returns text
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); a public.ambassadeurs;
begin
  if u is null then return 'connexion'; end if;
  if exists (select 1 from public.ambassadeur_filleuls where filleul_id = u) then return 'deja'; end if;
  select * into a from public.ambassadeurs where code = upper(btrim(coalesce(p_code, ''))) and statut = 'actif';
  if not found then return 'inconnu'; end if;
  if a.user_id = u then return 'soi'; end if;
  insert into public.ambassadeur_filleuls (filleul_id, ambassadeur_id, code, source)
    values (u, a.user_id, a.code, case when p_source in ('lien', 'qr', 'produit', 'abonnement') then p_source else 'lien' end)
    on conflict (filleul_id) do nothing;
  return 'ok';
end $$;
revoke all on function public.amb_rattacher(text, text) from public;
grant execute on function public.amb_rattacher(text, text) to authenticated;

-- Tableau de bord de l'ambassadeur : chiffres sans aucune donnée personnelle sur les filleuls
create or replace function public.amb_tableau() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'palier', public.amb_palier(auth.uid()),
    'filleuls', (select count(*) from public.ambassadeur_filleuls where ambassadeur_id = auth.uid()),
    'filleuls_mois', (select count(*) from public.ambassadeur_filleuls where ambassadeur_id = auth.uid() and rattache_le > now() - interval '30 days'),
    'ventes', (select count(*) from public.ambassadeur_commissions where ambassadeur_id = auth.uid() and statut in ('validee', 'versee')),
    'a_valider', (select coalesce(sum(commission), 0) from public.ambassadeur_commissions where ambassadeur_id = auth.uid() and statut = 'a_valider'),
    'validee', (select coalesce(sum(commission), 0) from public.ambassadeur_commissions where ambassadeur_id = auth.uid() and statut = 'validee'),
    'versee', (select coalesce(sum(commission), 0) from public.ambassadeur_commissions where ambassadeur_id = auth.uid() and statut = 'versee'));
$$;
revoke all on function public.amb_tableau() from public;
grant execute on function public.amb_tableau() to authenticated;

-- Demander une place pour un avantage (selon la ville, le palier et les places restantes)
create or replace function public.amb_demander(p_avantage uuid, p_message text default null) returns text
language plpgsql security definer set search_path = public as $$
declare a public.ambassadeurs; v public.ambassadeur_avantages; pris int;
begin
  select * into a from public.ambassadeurs where user_id = auth.uid() and statut = 'actif';
  if not found then raise exception 'Réservé aux ambassadeurs actifs.'; end if;
  select * into v from public.ambassadeur_avantages where id = p_avantage and actif;
  if not found then raise exception 'Cet avantage n''est plus proposé.'; end if;
  if public.amb_rang(public.amb_palier(a.user_id)) < public.amb_rang(v.palier_min) then raise exception 'Cet avantage est réservé à un palier supérieur.'; end if;
  if v.portee = 'ville' and v.ville is not null and lower(btrim(v.ville)) <> lower(btrim(a.ville)) then raise exception 'Cet avantage est réservé aux ambassadeurs de %.', v.ville; end if;
  if v.places is not null then
    select count(*) into pris from public.ambassadeur_demandes where avantage_id = v.id and statut = 'accordee';
    if pris >= v.places then raise exception 'Il n''y a plus de place pour cet avantage.'; end if;
  end if;
  insert into public.ambassadeur_demandes (avantage_id, ambassadeur_id, message) values (v.id, a.user_id, nullif(left(btrim(coalesce(p_message, '')), 500), ''))
    on conflict (avantage_id, ambassadeur_id) do update set statut = case when ambassadeur_demandes.statut = 'annulee' then 'demandee' else ambassadeur_demandes.statut end, message = excluded.message;
  return 'ok';
end $$;
revoke all on function public.amb_demander(uuid, text) from public;
grant execute on function public.amb_demander(uuid, text) to authenticated;

create or replace function public.amb_annuler_demande(p_avantage uuid) returns void
language sql security definer set search_path = public as $$
  update public.ambassadeur_demandes set statut = 'annulee' where avantage_id = p_avantage and ambassadeur_id = auth.uid() and statut = 'demandee';
$$;
revoke all on function public.amb_annuler_demande(uuid) from public;
grant execute on function public.amb_annuler_demande(uuid) to authenticated;

-- Places restantes (nombre seulement) pour les avantages visibles
create or replace function public.amb_places() returns table (avantage_id uuid, accordees int)
language sql stable security definer set search_path = public as $$
  select d.avantage_id, count(*)::int from public.ambassadeur_demandes d where d.statut = 'accordee' and (public.amb_actif() or public.est_admin()) group by d.avantage_id;
$$;
revoke all on function public.amb_places() from public;
grant execute on function public.amb_places() to authenticated;

-- Vue d'ensemble pour l'admin : les ambassadeurs avec l'e-mail du compte, le palier et les chiffres
create or replace function public.amb_admin_liste() returns table (
  user_id uuid, code text, nom text, ville text, reseaux text, motivation text, statut text, palier text, palier_force text, note_admin text, email text,
  filleuls int, ventes int, a_valider numeric, validee numeric, versee numeric, cree_le timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur.'; end if;
  return query
    select a.user_id, a.code, a.nom, a.ville, a.reseaux, a.motivation, a.statut, public.amb_palier(a.user_id), a.palier_force, a.note_admin, u.email::text,
      (select count(*)::int from public.ambassadeur_filleuls f where f.ambassadeur_id = a.user_id),
      (select count(*)::int from public.ambassadeur_commissions c where c.ambassadeur_id = a.user_id and c.statut in ('validee', 'versee')),
      (select coalesce(sum(c.commission), 0) from public.ambassadeur_commissions c where c.ambassadeur_id = a.user_id and c.statut = 'a_valider'),
      (select coalesce(sum(c.commission), 0) from public.ambassadeur_commissions c where c.ambassadeur_id = a.user_id and c.statut = 'validee'),
      (select coalesce(sum(c.commission), 0) from public.ambassadeur_commissions c where c.ambassadeur_id = a.user_id and c.statut = 'versee'),
      a.cree_le
    from public.ambassadeurs a left join auth.users u on u.id = a.user_id
    order by a.cree_le desc;
end $$;
revoke all on function public.amb_admin_liste() from public;
grant execute on function public.amb_admin_liste() to authenticated;

-- ========== 7. Commission automatique quand un filleul paie ==========
create or replace function public.amb_commission_auto(p_user uuid, p_origine text, p_ref text, p_montant numeric, p_libelle text) returns void
language plpgsql security definer set search_path = public as $$
declare f public.ambassadeur_filleuls; r public.ambassadeur_reglages; t numeric;
begin
  if p_user is null or coalesce(p_montant, 0) <= 0 then return; end if;
  select * into f from public.ambassadeur_filleuls where filleul_id = p_user;
  if not found then return; end if;
  select * into r from public.ambassadeur_reglages where id = 1;
  if f.rattache_le < now() - make_interval(days => r.duree_jours) then return; end if;
  if not exists (select 1 from public.ambassadeurs where user_id = f.ambassadeur_id and statut in ('actif', 'pause')) then return; end if;
  t := case p_origine when 'abonnement' then r.taux_abonnement when 'boutique' then r.taux_boutique when 'livre' then r.taux_livre else 0 end;
  if coalesce(t, 0) <= 0 then return; end if;
  insert into public.ambassadeur_commissions (ambassadeur_id, filleul_id, origine, reference, libelle, montant_vente, taux, commission)
    values (f.ambassadeur_id, p_user, p_origine, p_ref, p_libelle, p_montant, t, round(p_montant * t / 100, 2))
    on conflict (reference) do nothing;
end $$;
revoke all on function public.amb_commission_auto(uuid, text, text, numeric, text) from public;

create or replace function public.amb_trig_abonnement() returns trigger language plpgsql security definer set search_path = public as $$
begin perform public.amb_commission_auto(new.user_id, 'abonnement', 'abonnement:' || new.id, new.montant, 'Abonnement ' || coalesce(new.formule, 'BE+')); return new; end $$;
create or replace function public.amb_trig_commande() returns trigger language plpgsql security definer set search_path = public as $$
begin perform public.amb_commission_auto(new.user_id, 'boutique', 'commande:' || new.id, new.montant, 'Commande boutique'); return new; end $$;
create or replace function public.amb_trig_livre() returns trigger language plpgsql security definer set search_path = public as $$
begin perform public.amb_commission_auto(new.user_id, 'livre', 'livre:' || new.id, new.montant, 'Livre numérique'); return new; end $$;
-- Une commande remboursée ou annulée annule la commission qui n'est pas encore versée
create or replace function public.amb_trig_commande_statut() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.statut in ('remboursee', 'annulee') and old.statut is distinct from new.statut then
    update public.ambassadeur_commissions set statut = 'annulee', note = coalesce(note || ' · ', '') || 'Commande ' || new.statut
      where reference = 'commande:' || new.id and statut in ('a_valider', 'validee');
  end if;
  return new;
end $$;

do $$ begin
  if to_regclass('public.abonnements') is not null then
    drop trigger if exists amb_abonnement on public.abonnements;
    create trigger amb_abonnement after insert on public.abonnements for each row execute function public.amb_trig_abonnement();
  end if;
  if to_regclass('public.commandes') is not null then
    drop trigger if exists amb_commande on public.commandes;
    create trigger amb_commande after insert on public.commandes for each row execute function public.amb_trig_commande();
    drop trigger if exists amb_commande_statut on public.commandes;
    create trigger amb_commande_statut after update of statut on public.commandes for each row execute function public.amb_trig_commande_statut();
  end if;
  if to_regclass('public.livres_achetes') is not null then
    drop trigger if exists amb_livre on public.livres_achetes;
    create trigger amb_livre after insert on public.livres_achetes for each row execute function public.amb_trig_livre();
  end if;
end $$;
