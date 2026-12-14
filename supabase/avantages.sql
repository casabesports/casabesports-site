-- ================================================================
-- AVANTAGES BE+ CHEZ LES COMMERÇANTS : carte à QR vivant, mode caisse, codes à distance
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller › Run.
-- Le script peut être relancé sans risque.
-- À lancer APRÈS supabase/membres.sql, paiements.sql et espace-partenaires.sql.
--
-- Comment ça marche
--  1. L'abonné ouvre « Ma carte » : le site reçoit une clé secrète propre à son téléphone
--     et affiche un QR qui change toutes les 30 secondes (calcul HMAC-SHA256, comme les
--     codes de banque à usage unique). Une capture d'écran ne marche plus au bout d'une minute.
--  2. Le commerçant scanne le QR (appareil photo de son téléphone ou mode caisse de son espace
--     partenaire). Supabase recalcule le code : valide, expiré ou inconnu.
--  3. Si le commerçant est connecté avec son compte partenaire, il voit SON avantage
--     (−10 %, café offert…) et touche « Avantage appliqué » : le passage est compté.
--  4. À distance : l'abonné demande un code personnel (BE-XXXXXX), valable 48 h et une seule fois,
--     que le commerçant valide dans son espace partenaire.
--
-- Casa Besports n'encaisse rien : la remise est appliquée par le commerçant sur sa propre caisse.
-- Sécurité (vérifiée par Supabase, pas seulement par le site) :
--  - la clé de la carte n'est lisible que par son propriétaire, et change si la carte s'ouvre
--    sur un autre téléphone (l'ancien téléphone ne produit plus de code valable) ;
--  - 10 essais ratés en 10 minutes sur un même numéro bloquent la vérification 10 minutes ;
--  - seuls les comptes reliés à un partenaire peuvent appliquer un avantage ou valider un code ;
--  - un avantage n'est visible qu'une fois publié par l'administrateur.
-- ================================================================

create extension if not exists pgcrypto with schema extensions;

-- Même règle que postes-notifications.sql (colonne ajoutée si ce script n'a pas encore été lancé)
alter table public.abonnements add column if not exists offert_admin boolean not null default false;

-- famille_membres vient de offres.sql : on la crée vide si ce script n'a pas été lancé, pour que be_abonne fonctionne
create table if not exists public.famille_membres (
  abonnement_id bigint not null references public.abonnements (id) on delete cascade,
  email text not null,
  ajoute_le timestamptz not null default now(),
  primary key (abonnement_id, email)
);
alter table public.famille_membres enable row level security;

-- ---------- 1. La personne u est-elle abonnée BE+ en ce moment ? ----------
create or replace function public.be_abonne(u uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (
      select 1 from public.abonnements b join auth.users x on x.id = u
      where (b.user_id = u or b.email = lower(x.email))
        and b.formule in ('casab', 'famille', 'jeunes', 'pack')
        and b.statut in ('active', 'trialing', 'past_due')
        and (not (b.cadeau or b.offert_admin) or b.fin is null or b.fin > now()))
    or exists (
      select 1 from public.famille_membres m join public.abonnements b on b.id = m.abonnement_id join auth.users x on x.id = u
      where m.email = lower(x.email) and b.formule = 'famille' and b.statut in ('active', 'trialing', 'past_due'));
$$;
revoke all on function public.be_abonne(uuid) from public, anon, authenticated;

-- Le compte connecté est-il abonné BE+ ? (pour l'affichage de la carte)
create or replace function public.je_suis_abonne() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and public.be_abonne(auth.uid());
$$;
revoke all on function public.je_suis_abonne() from public;
grant execute on function public.je_suis_abonne() to authenticated;

-- ---------- 2. La clé secrète de chaque carte ----------
create table if not exists public.cartes_cles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  cle text not null,
  appareil text check (appareil is null or char_length(appareil) <= 64),
  maj_le timestamptz not null default now()
);
alter table public.cartes_cles enable row level security;  -- aucune lecture directe : tout passe par les fonctions
revoke all on public.cartes_cles from anon, authenticated;

-- Code à 6 chiffres d'une clé pour une tranche de 30 secondes (même calcul que js/avantages.js)
create or replace function public.carte_code(p_cle text, p_tranche bigint) returns text
language sql immutable set search_path = public, extensions as $$
  select lpad(((('x' || substr(encode(extensions.hmac(p_tranche::text, p_cle, 'sha256'), 'hex'), 1, 7))::bit(28)::bigint) % 1000000)::text, 6, '0');
$$;
revoke all on function public.carte_code(text, bigint) from public, anon, authenticated;

-- Le titulaire récupère la clé de sa carte (nouvelle clé si la carte s'ouvre sur un autre téléphone)
create or replace function public.ma_carte_cle(p_appareil text)
returns table (cle text, numero text, prenom text, abonne boolean, heure_serveur bigint)
language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := auth.uid(); k record; app text := left(coalesce(nullif(trim(p_appareil), ''), 'inconnu'), 64);
begin
  if u is null then raise exception 'Connectez-vous pour afficher votre carte'; end if;
  if not exists (select 1 from public.membres where id = u) then
    insert into public.membres (id, numero, prenom) values (u, public.cb_numero(u), null) on conflict (id) do nothing;
  end if;
  select * into k from public.cartes_cles c where c.user_id = u;
  if k.user_id is null then
    insert into public.cartes_cles (user_id, cle, appareil) values (u, encode(gen_random_bytes(20), 'hex'), app);
  elsif k.appareil is distinct from app then
    update public.cartes_cles set cle = encode(gen_random_bytes(20), 'hex'), appareil = app, maj_le = now() where user_id = u;
  end if;
  return query select c.cle, m.numero, m.prenom, public.be_abonne(u), floor(extract(epoch from now()) * 1000)::bigint
    from public.cartes_cles c join public.membres m on m.id = c.user_id where c.user_id = u;
end $$;
revoke all on function public.ma_carte_cle(text) from public;
grant execute on function public.ma_carte_cle(text) to authenticated;

-- ---------- 3. L'avantage de chaque partenaire ----------
create table if not exists public.avantages_partenaires (
  partenaire_id text primary key check (partenaire_id ~ '^[a-z0-9][a-z0-9-]{0,60}$'),
  pourcentage integer check (pourcentage is null or pourcentage between 1 and 90),
  texte text check (texte is null or char_length(texte) <= 140),          -- ex. « café offert », « livraison gratuite »
  conditions text check (conditions is null or char_length(conditions) <= 300),
  plafond_jour integer not null default 1 check (plafond_jour between 0 and 20),  -- 0 = sans limite
  a_distance boolean not null default false,                               -- codes pour commandes à distance
  actif boolean not null default true,
  statut text not null default 'a_valider' check (statut in ('a_valider', 'publie', 'refuse')),
  note_admin text check (note_admin is null or char_length(note_admin) <= 1000),
  maj_le timestamptz not null default now(),
  check (pourcentage is not null or coalesce(trim(texte), '') <> '')
);
alter table public.avantages_partenaires enable row level security;

-- Le partenaire ne publie jamais lui-même : toute modification repasse « à valider »
create or replace function public.avantages_avant() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.maj_le := now();
  if not coalesce(public.est_admin(), false) then
    -- seul le bouton « Pause / reprendre » (actif) ne repasse pas en validation
    if tg_op = 'UPDATE' and new.pourcentage is not distinct from old.pourcentage and new.texte is not distinct from old.texte
      and new.conditions is not distinct from old.conditions and new.plafond_jour = old.plafond_jour and new.a_distance = old.a_distance then
      new.statut := old.statut; new.note_admin := old.note_admin;
    else
      new.statut := 'a_valider';
      if tg_op = 'INSERT' then new.note_admin := null; else new.note_admin := old.note_admin; end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists avantages_avant on public.avantages_partenaires;
create trigger avantages_avant before insert or update on public.avantages_partenaires for each row execute function public.avantages_avant();

drop policy if exists "avantages : publiés" on public.avantages_partenaires;
create policy "avantages : publiés" on public.avantages_partenaires for select to anon, authenticated using (statut = 'publie' and actif);
drop policy if exists "avantages : le sien" on public.avantages_partenaires;
create policy "avantages : le sien" on public.avantages_partenaires for all to authenticated
  using (partenaire_id = public.mon_partenaire()) with check (partenaire_id = public.mon_partenaire());
drop policy if exists "avantages : admin" on public.avantages_partenaires;
create policy "avantages : admin" on public.avantages_partenaires for all to authenticated using (public.est_admin()) with check (public.est_admin());
grant select on public.avantages_partenaires to anon;
grant select, insert, update, delete on public.avantages_partenaires to authenticated;

-- ---------- 4. Les passages (avantage appliqué) ----------
create table if not exists public.avantages_passages (
  id bigint generated always as identity primary key,
  partenaire_id text not null,
  membre uuid references auth.users (id) on delete set null,
  source text not null default 'qr' check (source in ('qr', 'code', 'distance')),
  jour date not null default ((now() at time zone 'Europe/Paris')::date),
  le timestamptz not null default now(),
  par uuid references auth.users (id) on delete set null
);
create index if not exists avantages_passages_p on public.avantages_passages (partenaire_id, jour);
create index if not exists avantages_passages_m on public.avantages_passages (membre, partenaire_id, jour);
alter table public.avantages_passages enable row level security;
drop policy if exists "passages : admin" on public.avantages_passages;
create policy "passages : admin" on public.avantages_passages for select to authenticated using (public.est_admin());
revoke all on public.avantages_passages from anon;
grant select on public.avantages_passages to authenticated;

-- Les chiffres d'un partenaire (lui-même ou l'administrateur) : totaux, jamais de nom
create or replace function public.avantages_chiffres(p_pid text)
returns table (aujourdhui int, ce_mois int, mois_dernier int, abonnes_differents int)
language sql stable security definer set search_path = public as $$
  select
    count(*) filter (where jour = (now() at time zone 'Europe/Paris')::date)::int,
    count(*) filter (where jour >= date_trunc('month', (now() at time zone 'Europe/Paris'))::date)::int,
    count(*) filter (where jour >= (date_trunc('month', (now() at time zone 'Europe/Paris')) - interval '1 month')::date
                       and jour < date_trunc('month', (now() at time zone 'Europe/Paris'))::date)::int,
    count(distinct membre) filter (where jour >= date_trunc('month', (now() at time zone 'Europe/Paris'))::date)::int
  from public.avantages_passages
  where partenaire_id = p_pid and (public.est_admin() or p_pid = public.mon_partenaire());
$$;
revoke all on function public.avantages_chiffres(text) from public;
grant execute on function public.avantages_chiffres(text) to authenticated;

-- ---------- 5. Vérification d'une carte (tout le monde) ----------
create table if not exists public.cartes_essais (
  numero text not null,
  le timestamptz not null default now()
);
create index if not exists cartes_essais_n on public.cartes_essais (numero, le);
alter table public.cartes_essais enable row level security;
revoke all on public.cartes_essais from anon, authenticated;

-- Code valable pour la tranche actuelle, la précédente et la suivante (1 min 30 au plus, décalage d'horloge compris)
create or replace function public.carte_code_ok(u uuid, p_code text, p_retard int default 1) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare k text; t bigint := floor(extract(epoch from now()) / 30)::bigint; i int;
begin
  select cle into k from public.cartes_cles where user_id = u;
  if k is null or p_code !~ '^[0-9]{6}$' then return false; end if;
  for i in -1..p_retard loop
    if public.carte_code(k, t - i) = p_code then return true; end if;
  end loop;
  return false;
end $$;
revoke all on function public.carte_code_ok(uuid, text, int) from public, anon, authenticated;

-- etat : valide, expire, inconnu, suspendu, bloque
create or replace function public.verifier_carte(p_num text, p_code text)
returns table (etat text, prenom text, depuis timestamptz, abonne boolean, partenaire text, avantage jsonb, deja_aujourdhui int)
language plpgsql security definer set search_path = public as $$
declare n text := upper(trim(coalesce(p_num, ''))); m public.membres%rowtype; pid text; av public.avantages_partenaires%rowtype; d int := 0;
begin
  if n !~ '^CB-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]$' then return query select 'inconnu'::text, null::text, null::timestamptz, false, null::text, null::jsonb, 0; return; end if;
  if (select count(*) from public.cartes_essais where numero = n and le > now() - interval '10 minutes') >= 10 then
    return query select 'bloque'::text, null::text, null::timestamptz, false, null::text, null::jsonb, 0; return;
  end if;
  select * into m from public.membres where numero = n;
  if m.id is null then
    insert into public.cartes_essais (numero) values (n);
    return query select 'inconnu'::text, null::text, null::timestamptz, false, null::text, null::jsonb, 0; return;
  end if;
  if m.statut = 'suspendu' then return query select 'suspendu'::text, m.prenom, m.cree_le, false, null::text, null::jsonb, 0; return; end if;
  if not public.carte_code_ok(m.id, trim(coalesce(p_code, ''))) then
    insert into public.cartes_essais (numero) values (n);
    return query select 'expire'::text, null::text, null::timestamptz, false, null::text, null::jsonb, 0; return;
  end if;
  delete from public.cartes_essais where le < now() - interval '1 day';
  if auth.uid() is not null then pid := (select partenaire_id from public.partenaires_comptes where user_id = auth.uid()); end if;
  if pid is not null then
    select * into av from public.avantages_partenaires where partenaire_id = pid and statut = 'publie' and actif;
    d := (select count(*) from public.avantages_passages where partenaire_id = pid and membre = m.id and jour = (now() at time zone 'Europe/Paris')::date);
  end if;
  return query select 'valide'::text, m.prenom, m.cree_le, public.be_abonne(m.id), pid,
    case when av.partenaire_id is null then null else jsonb_build_object('pourcentage', av.pourcentage, 'texte', av.texte, 'conditions', av.conditions, 'plafond_jour', av.plafond_jour) end, d;
end $$;
revoke all on function public.verifier_carte(text, text) from public;
grant execute on function public.verifier_carte(text, text) to anon, authenticated;

-- Le commerçant touche « Avantage appliqué » (code accepté jusqu'à 2 min 30 après le scan)
create or replace function public.appliquer_avantage(p_num text, p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare pid text; m public.membres%rowtype; av public.avantages_partenaires%rowtype; d int;
begin
  pid := (select partenaire_id from public.partenaires_comptes where user_id = auth.uid());
  if pid is null then raise exception 'Réservé aux comptes partenaires'; end if;
  select * into m from public.membres where numero = upper(trim(coalesce(p_num, '')));
  if m.id is null or m.statut = 'suspendu' then raise exception 'Carte inconnue'; end if;
  if not public.carte_code_ok(m.id, trim(coalesce(p_code, '')), 5) then raise exception 'Code expiré : demandez au client de rouvrir sa carte'; end if;
  if not public.be_abonne(m.id) then raise exception 'Cette personne n''est pas abonnée BE+ en ce moment'; end if;
  select * into av from public.avantages_partenaires where partenaire_id = pid and statut = 'publie' and actif;
  if av.partenaire_id is null then raise exception 'Votre avantage n''est pas encore publié'; end if;
  d := (select count(*) from public.avantages_passages where partenaire_id = pid and membre = m.id and jour = (now() at time zone 'Europe/Paris')::date);
  -- même scan touché deux fois de suite : compté une seule fois
  if exists (select 1 from public.avantages_passages where partenaire_id = pid and membre = m.id and le > now() - interval '2 minutes') then return 'deja'; end if;
  if av.plafond_jour > 0 and d >= av.plafond_jour then raise exception 'Avantage déjà utilisé aujourd''hui par cet abonné'; end if;
  insert into public.avantages_passages (partenaire_id, membre, source, par) values (pid, m.id, 'qr', auth.uid());
  return 'ok';
end $$;
revoke all on function public.appliquer_avantage(text, text) from public;
grant execute on function public.appliquer_avantage(text, text) to authenticated;

-- ---------- 6. Codes personnels pour les commandes à distance ----------
create table if not exists public.avantages_codes (
  code text primary key check (code ~ '^BE-[0-9A-HJKMNP-TV-Z]{6}$'),
  partenaire_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  expire_le timestamptz not null default now() + interval '48 hours',
  utilise_le timestamptz,
  utilise_par uuid references auth.users (id) on delete set null
);
create index if not exists avantages_codes_u on public.avantages_codes (user_id, partenaire_id, cree_le desc);
alter table public.avantages_codes enable row level security;
drop policy if exists "codes : les miens" on public.avantages_codes;
create policy "codes : les miens" on public.avantages_codes for select to authenticated using (user_id = auth.uid());
revoke all on public.avantages_codes from anon;
grant select on public.avantages_codes to authenticated;

-- L'abonné demande son code (le même tant qu'il n'est ni utilisé ni expiré ; 5 nouveaux codes par jour au plus)
create or replace function public.demander_code_avantage(p_pid text)
returns table (code text, expire_le timestamptz)
language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := auth.uid(); c text; alpha text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; b bytea; i int;
begin
  if u is null then raise exception 'Connectez-vous pour obtenir votre code'; end if;
  if not public.be_abonne(u) then raise exception 'Réservé aux abonnés BE+'; end if;
  if not exists (select 1 from public.avantages_partenaires a where a.partenaire_id = p_pid and a.statut = 'publie' and a.actif and a.a_distance) then
    raise exception 'Ce partenaire ne propose pas de code à distance';
  end if;
  return query select x.code, x.expire_le from public.avantages_codes x
    where x.user_id = u and x.partenaire_id = p_pid and x.utilise_le is null and x.expire_le > now() order by x.cree_le desc limit 1;
  if found then return; end if;
  if (select count(*) from public.avantages_codes x where x.user_id = u and x.cree_le > now() - interval '1 day') >= 5 then
    raise exception 'Trop de codes demandés aujourd''hui : réessayez demain';
  end if;
  loop
    b := gen_random_bytes(6); c := 'BE-';
    for i in 0..5 loop c := c || substr(alpha, (get_byte(b, i) % 32) + 1, 1); end loop;
    exit when not exists (select 1 from public.avantages_codes x where x.code = c);
  end loop;
  insert into public.avantages_codes (code, partenaire_id, user_id) values (c, p_pid, u);
  return query select x.code, x.expire_le from public.avantages_codes x where x.code = c;
end $$;
revoke all on function public.demander_code_avantage(text) from public;
grant execute on function public.demander_code_avantage(text) to authenticated;

-- Le commerçant valide un code reçu (une seule fois)
create or replace function public.utiliser_code_avantage(p_code text)
returns table (etat text, prenom text, avantage jsonb)
language plpgsql security definer set search_path = public as $$
declare pid text; x public.avantages_codes%rowtype; av public.avantages_partenaires%rowtype; pr text;
begin
  pid := (select partenaire_id from public.partenaires_comptes where user_id = auth.uid());
  if pid is null then raise exception 'Réservé aux comptes partenaires'; end if;
  select * into x from public.avantages_codes where code = upper(trim(coalesce(p_code, ''))) and partenaire_id = pid for update;
  if x.code is null then return query select 'inconnu'::text, null::text, null::jsonb; return; end if;
  if x.utilise_le is not null then return query select 'utilise'::text, null::text, null::jsonb; return; end if;
  if x.expire_le < now() then return query select 'expire'::text, null::text, null::jsonb; return; end if;
  if not public.be_abonne(x.user_id) then return query select 'non_abonne'::text, null::text, null::jsonb; return; end if;
  select * into av from public.avantages_partenaires where partenaire_id = pid and statut = 'publie' and actif;
  update public.avantages_codes set utilise_le = now(), utilise_par = auth.uid() where code = x.code;
  insert into public.avantages_passages (partenaire_id, membre, source, par) values (pid, x.user_id, 'distance', auth.uid());
  pr := (select m.prenom from public.membres m where m.id = x.user_id);
  return query select 'valide'::text, pr,
    case when av.partenaire_id is null then null else jsonb_build_object('pourcentage', av.pourcentage, 'texte', av.texte, 'conditions', av.conditions) end;
end $$;
revoke all on function public.utiliser_code_avantage(text) from public;
grant execute on function public.utiliser_code_avantage(text) to authenticated;
