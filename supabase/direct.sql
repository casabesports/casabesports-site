-- ================================================================
-- LE DIRECT BE+ : retransmission des matchs en direct (rubrique Vidéos)
--   • la fiche du match (équipes, score, chrono, statut, stats, compositions, sondage)
--   • les sources vidéo (principale + secours), lues seulement par ceux qui y ont droit
--   • le fil du match (buts, cartons, changements, infos de l'équipe Casa Besports)
--   • la tribune (discussion des spectateurs) et les votes des sondages
-- Les émojis envoyés pendant le match ne sont PAS enregistrés : ils passent en temps réel, sans rien stocker.
--
-- À lancer APRÈS supabase/administration.sql (et outils-redaction.sql si vous l'avez lancé).
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller tout le fichier › Run (« Success » attendu).
-- Le script peut être relancé sans risque. Guide : docs/DIRECT.md
--
-- Règles :
--   • La régie (créer et piloter un direct) : l'administrateur, et les membres de l'équipe qu'il autorise
--     dans Espace admin › Abonnés › « Outils réservés » › Régie du direct. Vérifié ici, côté serveur.
--   • Un direct n'est visible qu'une fois « publié ».
--   • Accès au flux vidéo : tout le monde, membres connectés, ou abonnés seulement (au choix, par match).
--   • Tribune : lecture pour tous, écriture pour les membres connectés (280 caractères, 1 message toutes les 3 secondes).
--     L'administrateur peut masquer un message.
-- ================================================================

-- ========== 1. Les tables ==========
create table if not exists public.directs (
  id uuid primary key default gen_random_uuid(),
  titre text not null default '',
  sport text not null default 'football',
  competition text not null default '',
  lieu text not null default '',
  debut_prevu timestamptz,
  dom_nom text not null default 'Domicile',
  dom_court text,
  dom_logo text,
  dom_couleur text not null default '#10283a',
  ext_nom text not null default 'Extérieur',
  ext_court text,
  ext_logo text,
  ext_couleur text not null default '#f2b33d',
  score_dom int not null default 0,
  score_ext int not null default 0,
  statut text not null default 'a_venir' check (statut in ('a_venir', 'en_direct', 'pause', 'termine')),
  periode text not null default '',
  chrono_base int not null default 0,          -- secondes déjà jouées
  chrono_depuis timestamptz,                   -- rempli quand le chrono tourne
  stats jsonb not null default '{}'::jsonb,    -- { "Tirs": [3, 1], … }
  compo jsonb not null default '{}'::jsonb,    -- { "dom": { schema, titulaires, remplacants, coach }, "ext": { … } }
  sondage jsonb,                               -- { id, question, options: [...], ouvert }
  pubs jsonb not null default '{}'::jsonb,     -- partenaires : { campagnes, presente, but, auto_mitemps, antenne, offre }
  affiche text,
  acces text not null default 'tous' check (acces in ('tous', 'membres', 'abonnes')),
  publie boolean not null default false,
  replay text,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);

create table if not exists public.directs_sources (
  direct_id uuid primary key references public.directs (id) on delete cascade,
  principale text,
  secours text,
  type text                                     -- vide = reconnu tout seul par le lecteur
);

create table if not exists public.directs_evenements (
  id bigint generated always as identity primary key,
  direct_id uuid not null references public.directs (id) on delete cascade,
  type text not null check (type in ('but', 'carton_jaune', 'carton_rouge', 'changement', 'periode', 'temps_fort', 'info', 'arret', 'autre')),
  equipe text check (equipe in ('dom', 'ext')),
  minute text,
  joueur text,
  joueur2 text,
  texte text,
  epingle boolean not null default false,
  cree_le timestamptz not null default now()
);
create index if not exists directs_evenements_direct on public.directs_evenements (direct_id, id);

create table if not exists public.directs_messages (
  id bigint generated always as identity primary key,
  direct_id uuid not null references public.directs (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pseudo text,
  camp text check (camp in ('dom', 'ext')),
  texte text not null check (char_length(texte) between 1 and 280),
  masque boolean not null default false,
  cree_le timestamptz not null default now()
);
create index if not exists directs_messages_direct on public.directs_messages (direct_id, id);

create table if not exists public.directs_votes (
  direct_id uuid not null references public.directs (id) on delete cascade,
  sondage text not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  choix int not null check (choix between 0 and 9),
  cree_le timestamptz not null default now(),
  primary key (direct_id, sondage, user_id)
);

-- Si la table existait déjà (version précédente), on ajoute la colonne des partenaires.
alter table public.directs add column if not exists pubs jsonb not null default '{}'::jsonb;

-- Mesure des partenaires : combien de fois chaque message a été vu et cliqué (nombres seulement, personne n'est suivi)
create table if not exists public.directs_pub_stats (
  direct_id uuid not null references public.directs(id) on delete cascade,
  pub text not null,
  vues bigint not null default 0,
  clics bigint not null default 0,
  primary key (direct_id, pub)
);

-- ========== 2. Les vérifications ==========
-- La régie : l'administrateur, et les membres de l'équipe qu'il autorise un par un
-- (Espace admin › Abonnés › « Outils réservés » › Régie du direct). Personne d'autre.
do $$
begin
  if to_regclass('public.equipe') is not null and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'equipe' and column_name = 'outils') then
    alter table public.equipe drop constraint if exists equipe_outils_check;
    alter table public.equipe add constraint equipe_outils_check
      check (outils <@ array['reseau', 'certifications', 'crm', 'exports', 'direct', 'terrain']::text[]);
  end if;
end $$;

create or replace function public.direct_admin() returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or to_regprocedure('public.est_admin()') is null then return false; end if;
  if public.est_admin() then return true; end if;
  if to_regprocedure('public.a_outil(text)') is not null then return public.a_outil('direct'); end if;
  return false;
end $$;

-- La personne connectée a-t-elle un abonnement actif ?
create or replace function public.direct_abonne() returns boolean
language plpgsql stable security definer set search_path = public, auth as $$
declare ok boolean := false;
begin
  if auth.uid() is null then return false; end if;
  if to_regclass('public.abonnements') is null then return false; end if;
  execute 'select exists (select 1 from public.abonnements b join auth.users x on x.id = $1
             where (b.user_id = $1 or lower(b.email) = lower(x.email)) and b.statut in (''active'', ''trialing'', ''past_due''))'
    into ok using auth.uid();
  return coalesce(ok, false);
end $$;

create or replace function public.direct_visible(d uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.directs where id = d and publie) or public.direct_admin();
$$;

-- ========== 3. Les droits (RLS) ==========
alter table public.directs enable row level security;
alter table public.directs_sources enable row level security;
alter table public.directs_evenements enable row level security;
alter table public.directs_messages enable row level security;
alter table public.directs_votes enable row level security;

drop policy if exists "direct lu" on public.directs;
create policy "direct lu" on public.directs for select to anon, authenticated using (publie or public.direct_admin());
drop policy if exists "direct regie" on public.directs;
create policy "direct regie" on public.directs for all to authenticated using (public.direct_admin()) with check (public.direct_admin());

-- Sources : aucune lecture directe (sauf la régie) ; les spectateurs passent par direct_source()
drop policy if exists "direct sources regie" on public.directs_sources;
create policy "direct sources regie" on public.directs_sources for all to authenticated using (public.direct_admin()) with check (public.direct_admin());

drop policy if exists "direct fil lu" on public.directs_evenements;
create policy "direct fil lu" on public.directs_evenements for select to anon, authenticated using (public.direct_visible(direct_id));
drop policy if exists "direct fil regie" on public.directs_evenements;
create policy "direct fil regie" on public.directs_evenements for all to authenticated using (public.direct_admin()) with check (public.direct_admin());

drop policy if exists "direct tribune lue" on public.directs_messages;
create policy "direct tribune lue" on public.directs_messages for select to anon, authenticated using (public.direct_visible(direct_id) and (not masque or public.direct_admin()));
drop policy if exists "direct tribune ecrite" on public.directs_messages;
create policy "direct tribune ecrite" on public.directs_messages for insert to authenticated with check (user_id = auth.uid() and public.direct_visible(direct_id));
drop policy if exists "direct tribune moderee" on public.directs_messages;
create policy "direct tribune moderee" on public.directs_messages for update to authenticated using (public.direct_admin()) with check (public.direct_admin());
drop policy if exists "direct tribune effacee" on public.directs_messages;
create policy "direct tribune effacee" on public.directs_messages for delete to authenticated using (user_id = auth.uid() or public.direct_admin());

drop policy if exists "direct votes regie" on public.directs_votes;
create policy "direct votes regie" on public.directs_votes for select to authenticated using (user_id = auth.uid() or public.direct_admin());

-- ========== 4. Automatismes ==========
create or replace function public.direct_maj() returns trigger
language plpgsql as $$ begin new.maj_le := now(); return new; end $$;
drop trigger if exists direct_maj on public.directs;
create trigger direct_maj before update on public.directs for each row execute function public.direct_maj();

-- Avant chaque message de la tribune : pseudo, horodatage, anti-abus
create or replace function public.direct_message_avant() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare p text; n int;
begin
  new.user_id := auth.uid();
  new.cree_le := now();
  new.masque := false;
  new.texte := left(trim(new.texte), 280);
  if to_regclass('public.discussions_profils') is not null then
    execute 'select pseudo from public.discussions_profils where user_id = $1' into p using auth.uid();
  end if;
  if p is null then
    select nullif(trim(split_part(coalesce(raw_user_meta_data ->> 'name', ''), ' ', 1)), '') into p from auth.users where id = auth.uid();
  end if;
  new.pseudo := left(coalesce(p, 'Supporter'), 30);
  select count(*) into n from public.directs_messages where user_id = auth.uid() and cree_le > now() - interval '3 seconds';
  if n > 0 then raise exception 'Doucement : un message toutes les 3 secondes'; end if;
  return new;
end $$;
drop trigger if exists direct_message_avant on public.directs_messages;
create trigger direct_message_avant before insert on public.directs_messages for each row execute function public.direct_message_avant();

-- ========== 5. Les actions ==========
-- Le flux vidéo d'un direct, si la personne y a droit (sinon : la raison, sans l'adresse)
create or replace function public.direct_source(d uuid)
returns table (principale text, secours text, type text, autorise boolean, raison text)
language plpgsql stable security definer set search_path = public as $$
declare a text; pub boolean;
begin
  select acces, publie into a, pub from public.directs where id = d;
  if a is null or (not pub and not public.direct_admin()) then
    return query select null::text, null::text, null::text, false, 'introuvable'::text; return;
  end if;
  if public.direct_admin() or a = 'tous' or (a = 'membres' and auth.uid() is not null) or (a = 'abonnes' and public.direct_abonne()) then
    return query select s.principale, s.secours, s.type, true, ''::text from public.directs_sources s where s.direct_id = d
      union all select null, null, null, true, '' where not exists (select 1 from public.directs_sources where direct_id = d);
    return;
  end if;
  return query select null::text, null::text, null::text, false, (case when a = 'membres' then 'membres' else 'abonnes' end)::text;
end $$;
grant execute on function public.direct_source(uuid) to anon, authenticated;

-- Voter au sondage en cours (un vote par personne, modifiable tant que le sondage est ouvert)
create or replace function public.direct_voter(d uuid, s text, c int) returns void
language plpgsql security definer set search_path = public as $$
declare sd jsonb;
begin
  if auth.uid() is null then raise exception 'Connectez-vous pour voter'; end if;
  select sondage into sd from public.directs where id = d and publie;
  if sd is null or sd ->> 'id' is distinct from s or coalesce((sd ->> 'ouvert')::boolean, false) is false then raise exception 'Ce sondage est fermé'; end if;
  if c < 0 or c >= jsonb_array_length(coalesce(sd -> 'options', '[]'::jsonb)) then raise exception 'Choix inconnu'; end if;
  insert into public.directs_votes (direct_id, sondage, user_id, choix) values (d, s, auth.uid(), c)
  on conflict (direct_id, sondage, user_id) do update set choix = excluded.choix, cree_le = now();
end $$;
grant execute on function public.direct_voter(uuid, text, int) to authenticated;

-- Résultats du sondage (nombres seulement, jamais qui a voté quoi)
create or replace function public.direct_resultats(d uuid, s text)
returns table (choix int, n bigint)
language sql stable security definer set search_path = public as $$
  select v.choix, count(*) from public.directs_votes v
  where v.direct_id = d and v.sondage = s and public.direct_visible(d)
  group by v.choix;
$$;
grant execute on function public.direct_resultats(uuid, text) to anon, authenticated;

-- ========== 5 bis. Partenaires : mesure des vues et des clics ==========
alter table public.directs_pub_stats enable row level security;
drop policy if exists "directs_pub_stats lecture regie" on public.directs_pub_stats;
create policy "directs_pub_stats lecture regie" on public.directs_pub_stats for select using (public.direct_admin());

-- Un spectateur compte une vue ou un clic (aucune donnée personnelle enregistrée)
create or replace function public.direct_pub_compter(d uuid, p text, t text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p is null or length(p) > 80 or t not in ('vue', 'clic') then return; end if;
  if not exists (select 1 from public.directs where id = d and publie) then return; end if;
  insert into public.directs_pub_stats (direct_id, pub, vues, clics)
  values (d, p, case when t = 'vue' then 1 else 0 end, case when t = 'clic' then 1 else 0 end)
  on conflict (direct_id, pub) do update set
    vues = public.directs_pub_stats.vues + excluded.vues,
    clics = public.directs_pub_stats.clics + excluded.clics;
end $$;
grant execute on function public.direct_pub_compter(uuid, text, text) to anon, authenticated;

-- Le bilan pour la régie (admin et équipe autorisée seulement)
create or replace function public.direct_pub_stats(d uuid)
returns table (pub text, vues bigint, clics bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.direct_admin() then raise exception 'Réservé à la régie'; end if;
  return query select s.pub, s.vues, s.clics from public.directs_pub_stats s where s.direct_id = d;
end $$;
grant execute on function public.direct_pub_stats(uuid) to authenticated;

-- ========== 6. Temps réel ==========
do $$
declare t text;
begin
  foreach t in array array['directs', 'directs_evenements', 'directs_messages'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
