-- Casa Besports : « Ton match », la page de chaque match qui vit toute la semaine (js/ton-match.js).
--   Avant : compo probable (versions datées, officielle et figée au coup d'envoi), mot du coach, présences, covoiturage.
--   Pendant : score et fil du match saisis par l'équipe BE+ ou les personnes désignées, chat du match, photos des supporters (validées).
--   Après : vote pour le joueur du match (48 h, un vote par compte), résumé, visuel à partager, offre du commerçant parrain.
-- À coller une seule fois dans Supabase › SQL Editor › New query, puis « Run ». Peut être relancé sans risque.
-- À lancer APRÈS supabase/administration.sql et supabase/abonnes.sql (table equipe, fonction est_admin()).
-- Guide : docs/TON-MATCH.md

-- ========== 1. Qui peut tenir la page d'un match ==========
-- L'administrateur, l'équipe BE+ (rédacteurs, collaborateurs, correspondants) et les personnes ajoutées pour ce match.
create table if not exists public.tm_editeurs (
  match_id text not null check (char_length(match_id) between 1 and 160),
  email text not null check (email = lower(email) and char_length(email) <= 200),
  ajoute_le timestamptz not null default now(),
  primary key (match_id, email)
);
alter table public.tm_editeurs enable row level security;

create or replace function public.tm_editeur(mid text) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce(public.est_admin(), false)
    or exists (select 1 from public.equipe e join auth.users u on lower(u.email) = e.email
               where u.id = auth.uid() and u.email_confirmed_at is not null)
    or exists (select 1 from public.tm_editeurs t join auth.users u on lower(u.email) = t.email
               where u.id = auth.uid() and t.match_id = mid);
$$;
revoke all on function public.tm_editeur(text) from public;
grant execute on function public.tm_editeur(text) to anon, authenticated;

drop policy if exists "tm editeurs : admin" on public.tm_editeurs;
create policy "tm editeurs : admin" on public.tm_editeurs for all to authenticated using (public.est_admin()) with check (public.est_admin());

-- ========== 2. La page du match ==========
create table if not exists public.tm_matchs (
  match_id text primary key check (char_length(match_id) between 1 and 160),
  sport text, competition text, dom text, ext text, date_match date, heure text, lieu text,
  statut text not null default 'avant' check (statut in ('avant', 'direct', 'mitemps', 'fini')),
  score_dom int check (score_dom between 0 and 999), score_ext int check (score_ext between 0 and 999),
  minute int check (minute between 0 and 200),
  compo jsonb,                                   -- { equipe, systeme, titulaires: [{ n, nom, cap }], remplacants: [...] }
  compo_versions jsonb not null default '[]',    -- [{ v, quand, note }] : l'historique des changements
  compo_officielle boolean not null default false,
  mot_coach text check (char_length(mot_coach) <= 400),
  evenements jsonb not null default '[]',        -- [{ id, min, type, equipe, texte }]
  resume text check (char_length(resume) <= 4000),
  parrain_nom text check (char_length(parrain_nom) <= 80),
  parrain_logo text check (char_length(parrain_logo) <= 500),
  parrain_lien text check (char_length(parrain_lien) <= 500),
  offre text check (char_length(offre) <= 300),
  debut_le timestamptz, fin_le timestamptz,
  cree_le timestamptz not null default now(), maj_le timestamptz not null default now(),
  maj_par uuid default auth.uid()
);
alter table public.tm_matchs enable row level security;

drop policy if exists "tm matchs : lecture" on public.tm_matchs;
create policy "tm matchs : lecture" on public.tm_matchs for select to anon, authenticated using (true);
drop policy if exists "tm matchs : creer" on public.tm_matchs;
create policy "tm matchs : creer" on public.tm_matchs for insert to authenticated with check (public.tm_editeur(match_id));
drop policy if exists "tm matchs : modifier" on public.tm_matchs;
create policy "tm matchs : modifier" on public.tm_matchs for update to authenticated using (public.tm_editeur(match_id)) with check (public.tm_editeur(match_id));
drop policy if exists "tm matchs : supprimer" on public.tm_matchs;
create policy "tm matchs : supprimer" on public.tm_matchs for delete to authenticated using (public.est_admin());

-- Compo figée une fois officielle (sauf administrateur), dates de début et de fin tenues par la base
create or replace function public.tm_matchs_maj() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.maj_le := now(); new.maj_par := auth.uid();
  if tg_op = 'UPDATE' then
    if old.compo_officielle and (new.compo is distinct from old.compo or not new.compo_officielle) and not coalesce(public.est_admin(), false) then
      raise exception 'La compo est officielle : elle ne change plus.';
    end if;
    if new.statut in ('direct', 'mitemps', 'fini') and old.statut = 'avant' then new.debut_le := coalesce(old.debut_le, now()); new.compo_officielle := true; end if;
    if new.statut = 'fini' and old.statut <> 'fini' then new.fin_le := now(); end if;
    if new.statut <> 'fini' then new.fin_le := null; end if;
  else
    if new.statut in ('direct', 'mitemps', 'fini') then new.debut_le := now(); new.compo_officielle := true; end if;
    if new.statut = 'fini' then new.fin_le := now(); end if;
  end if;
  if jsonb_typeof(new.evenements) <> 'array' or jsonb_array_length(new.evenements) > 200 then raise exception 'Fil du match trop long'; end if;
  if jsonb_typeof(new.compo_versions) <> 'array' or jsonb_array_length(new.compo_versions) > 60 then raise exception 'Trop de versions de compo'; end if;
  return new;
end $$;
drop trigger if exists tm_matchs_maj on public.tm_matchs;
create trigger tm_matchs_maj before insert or update on public.tm_matchs for each row execute function public.tm_matchs_maj();

-- ========== 3. Le chat du match ==========
create table if not exists public.tm_chat (
  id bigint generated always as identity primary key,
  match_id text not null check (char_length(match_id) between 1 and 160),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nom text not null check (char_length(nom) between 1 and 40),
  texte text not null check (char_length(texte) between 1 and 280),
  cree_le timestamptz not null default now(),
  masque boolean not null default false,
  signalements int not null default 0
);
create index if not exists tm_chat_match on public.tm_chat (match_id, id desc);
alter table public.tm_chat enable row level security;
drop policy if exists "tm chat : lecture" on public.tm_chat;
create policy "tm chat : lecture" on public.tm_chat for select to anon, authenticated using (not masque or user_id = auth.uid() or public.tm_editeur(match_id));
drop policy if exists "tm chat : ecrire" on public.tm_chat;
create policy "tm chat : ecrire" on public.tm_chat for insert to authenticated with check (user_id = auth.uid() and not masque and signalements = 0);
drop policy if exists "tm chat : retirer" on public.tm_chat;
create policy "tm chat : retirer" on public.tm_chat for delete to authenticated using (user_id = auth.uid() or public.tm_editeur(match_id));

-- Un message toutes les 3 secondes au plus par personne
create or replace function public.tm_chat_rythme() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.tm_chat where user_id = new.user_id and cree_le > now() - interval '3 seconds') then
    raise exception 'Doucement : un message toutes les 3 secondes.';
  end if;
  return new;
end $$;
drop trigger if exists tm_chat_rythme on public.tm_chat;
create trigger tm_chat_rythme before insert on public.tm_chat for each row execute function public.tm_chat_rythme();

-- Signaler (masqué d'office à 3 signalements) et masquer / remettre (équipe du match)
create table if not exists public.tm_chat_signalements (
  message_id bigint not null references public.tm_chat(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  primary key (message_id, user_id)
);
alter table public.tm_chat_signalements enable row level security;
create or replace function public.tm_signaler(msg bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  insert into public.tm_chat_signalements (message_id, user_id) values (msg, auth.uid()) on conflict do nothing;
  if found then
    update public.tm_chat set signalements = signalements + 1, masque = masque or signalements + 1 >= 3 where id = msg;
  end if;
end $$;
create or replace function public.tm_masquer(msg bigint, oui boolean) returns void language plpgsql security definer set search_path = public as $$
declare mid text;
begin
  select match_id into mid from public.tm_chat where id = msg;
  if mid is null or not public.tm_editeur(mid) then raise exception 'Réservé à l''équipe du match'; end if;
  update public.tm_chat set masque = oui where id = msg;
end $$;
revoke all on function public.tm_signaler(bigint) from public;
revoke all on function public.tm_masquer(bigint, boolean) from public;
grant execute on function public.tm_signaler(bigint) to authenticated;
grant execute on function public.tm_masquer(bigint, boolean) to authenticated;

-- ========== 4. Présences (joueurs et supporters) ==========
create table if not exists public.tm_presences (
  match_id text not null check (char_length(match_id) between 1 and 160),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  qualite text not null default 'supporter' check (qualite in ('joueur', 'supporter')),
  statut text not null default 'oui' check (statut in ('oui', 'peutetre')),
  maj_le timestamptz not null default now(),
  primary key (match_id, user_id)
);
alter table public.tm_presences enable row level security;
drop policy if exists "tm presences : les miennes" on public.tm_presences;
create policy "tm presences : les miennes" on public.tm_presences for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ========== 5. Covoiturage ==========
create table if not exists public.tm_trajets (
  id uuid primary key default gen_random_uuid(),
  match_id text not null check (char_length(match_id) between 1 and 160),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  conducteur text not null check (char_length(conducteur) between 1 and 40),
  depart text not null check (char_length(depart) between 1 and 80),
  heure text check (char_length(heure) <= 20),
  places int not null check (places between 1 and 8),
  cree_le timestamptz not null default now()
);
create index if not exists tm_trajets_match on public.tm_trajets (match_id);
alter table public.tm_trajets enable row level security;
drop policy if exists "tm trajets : lecture" on public.tm_trajets;
create policy "tm trajets : lecture" on public.tm_trajets for select to anon, authenticated using (true);
drop policy if exists "tm trajets : proposer" on public.tm_trajets;
create policy "tm trajets : proposer" on public.tm_trajets for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "tm trajets : retirer" on public.tm_trajets;
create policy "tm trajets : retirer" on public.tm_trajets for delete to authenticated using (user_id = auth.uid() or public.tm_editeur(match_id));

create table if not exists public.tm_places (
  trajet_id uuid not null references public.tm_trajets(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  primary key (trajet_id, user_id)
);
alter table public.tm_places enable row level security;
drop policy if exists "tm places : les miennes" on public.tm_places;
create policy "tm places : les miennes" on public.tm_places for select to authenticated using (user_id = auth.uid());
drop policy if exists "tm places : annuler" on public.tm_places;
create policy "tm places : annuler" on public.tm_places for delete to authenticated using (user_id = auth.uid());
-- Réserver une place : refusé si le trajet est complet
create or replace function public.tm_reserver(t uuid) returns void language plpgsql security definer set search_path = public as $$
declare cap int; pris int;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  select places into cap from public.tm_trajets where id = t for update;
  if cap is null then raise exception 'Trajet introuvable'; end if;
  select count(*) into pris from public.tm_places where trajet_id = t;
  if pris >= cap then raise exception 'Ce trajet est complet'; end if;
  insert into public.tm_places (trajet_id, user_id) values (t, auth.uid()) on conflict do nothing;
end $$;
revoke all on function public.tm_reserver(uuid) from public;
grant execute on function public.tm_reserver(uuid) to authenticated;

-- ========== 6. Vote pour le joueur du match (48 h après la fin, un vote par compte) ==========
create table if not exists public.tm_votes (
  match_id text not null check (char_length(match_id) between 1 and 160),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  joueur text not null check (char_length(joueur) between 1 and 60),
  cree_le timestamptz not null default now(),
  primary key (match_id, user_id)
);
alter table public.tm_votes enable row level security;
drop policy if exists "tm votes : le mien" on public.tm_votes;
create policy "tm votes : le mien" on public.tm_votes for select to authenticated using (user_id = auth.uid());
drop policy if exists "tm votes : voter" on public.tm_votes;
create policy "tm votes : voter" on public.tm_votes for insert to authenticated with check (
  user_id = auth.uid() and exists (select 1 from public.tm_matchs m where m.match_id = tm_votes.match_id and m.statut = 'fini' and m.fin_le > now() - interval '48 hours'));

-- ========== 7. Photos des supporters (visibles après validation) ==========
create table if not exists public.tm_photos (
  id uuid primary key default gen_random_uuid(),
  match_id text not null check (char_length(match_id) between 1 and 160),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  chemin text not null check (char_length(chemin) <= 300),
  statut text not null default 'attente' check (statut in ('attente', 'ok', 'refuse')),
  cree_le timestamptz not null default now()
);
create index if not exists tm_photos_match on public.tm_photos (match_id, cree_le desc);
alter table public.tm_photos enable row level security;
drop policy if exists "tm photos : lecture" on public.tm_photos;
create policy "tm photos : lecture" on public.tm_photos for select to anon, authenticated using (statut = 'ok' or user_id = auth.uid() or public.tm_editeur(match_id));
drop policy if exists "tm photos : envoyer" on public.tm_photos;
create policy "tm photos : envoyer" on public.tm_photos for insert to authenticated with check (
  user_id = auth.uid() and statut = 'attente' and chemin like auth.uid()::text || '/%'
  and (select count(*) from public.tm_photos p where p.match_id = tm_photos.match_id and p.user_id = auth.uid()) < 6);
drop policy if exists "tm photos : valider" on public.tm_photos;
create policy "tm photos : valider" on public.tm_photos for update to authenticated using (public.tm_editeur(match_id)) with check (public.tm_editeur(match_id));
drop policy if exists "tm photos : retirer" on public.tm_photos;
create policy "tm photos : retirer" on public.tm_photos for delete to authenticated using (user_id = auth.uid() or public.tm_editeur(match_id));

insert into storage.buckets (id, name, public) values ('ton-match', 'ton-match', true) on conflict (id) do nothing;
drop policy if exists "ton-match : envoyer sa photo" on storage.objects;
create policy "ton-match : envoyer sa photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'ton-match' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "ton-match : retirer sa photo" on storage.objects;
create policy "ton-match : retirer sa photo" on storage.objects for delete to authenticated
  using (bucket_id = 'ton-match' and ((storage.foldername(name))[1] = auth.uid()::text or public.est_admin()));

-- ========== 8. Suivre le match (alertes : compo, buts, fin) ==========
create table if not exists public.tm_suivis (
  match_id text not null check (char_length(match_id) between 1 and 160),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (match_id, user_id)
);
alter table public.tm_suivis enable row level security;
drop policy if exists "tm suivis : les miens" on public.tm_suivis;
create policy "tm suivis : les miens" on public.tm_suivis for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Alertes envoyées (fonction « ton-match ») : 40 par match au plus
create table if not exists public.tm_alertes (
  id bigint generated always as identity primary key,
  match_id text not null, genre text not null, texte text, envoyees int not null default 0,
  par uuid, cree_le timestamptz not null default now()
);
alter table public.tm_alertes enable row level security;
drop policy if exists "tm alertes : admin" on public.tm_alertes;
create policy "tm alertes : admin" on public.tm_alertes for select to authenticated using (public.est_admin());

-- ========== 9. Les chiffres publics d'un match (sans données personnelles) ==========
create or replace function public.tm_chiffres(mid text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'joueurs', (select count(*) from public.tm_presences where match_id = mid and qualite = 'joueur' and statut = 'oui'),
    'incertains', (select count(*) from public.tm_presences where match_id = mid and statut = 'peutetre'),
    'supporters', (select count(*) from public.tm_presences where match_id = mid and qualite = 'supporter' and statut = 'oui'),
    'suivis', (select count(*) from public.tm_suivis where match_id = mid),
    'votes', (select coalesce(jsonb_agg(jsonb_build_object('joueur', joueur, 'n', n) order by n desc), '[]'::jsonb)
              from (select joueur, count(*) n from public.tm_votes where match_id = mid group by joueur) v),
    'places', (select coalesce(jsonb_object_agg(trajet_id, n), '{}'::jsonb)
               from (select p.trajet_id, count(*) n from public.tm_places p join public.tm_trajets t on t.id = p.trajet_id where t.match_id = mid group by p.trajet_id) x),
    'chat', (select count(distinct user_id) from public.tm_chat where match_id = mid and cree_le > now() - interval '15 minutes')
  );
$$;
revoke all on function public.tm_chiffres(text) from public;
grant execute on function public.tm_chiffres(text) to anon, authenticated;
