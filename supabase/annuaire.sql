-- ================================================================
-- RETROUVER LES PERSONNES PAR LEUR NOM (recherche du site et de l'application)
--   • Taper un nom ou un prénom dans une barre de recherche retrouve les membres BE+.
--   • Discussions, Vestiaire, Causeries : on ajoute la personne trouvée, sans code à saisir.
--     - si elle l'a autorisé (réglage « On peut m'ajouter directement »), elle est ajoutée tout de suite ;
--     - sinon elle reçoit une DEMANDE qu'elle accepte ou refuse.
--
-- À lancer UNE fois, APRÈS supabase/discussions.sql et supabase/vestiaire.sql (déjà faits) :
-- Supabase › SQL Editor › New query › coller tout ce fichier › Run.
-- Le script peut être relancé sans risque. Guide : docs/RECHERCHE-PERSONNES.md
--
-- Protection des personnes (vérifié par Supabase, pas seulement par le site) :
--   • Seuls les membres CONNECTÉS peuvent chercher une personne. Le public ne voit personne.
--   • On ne retrouve que les membres de 15 ans ou plus (profil de discussion ou case cochée dans Mon espace).
--     Les jeunes inscrits par leurs parents dans le Vestiaire ne sont JAMAIS dans la recherche.
--   • Chacun peut se rendre introuvable (réglage « Me retrouver par mon nom » : non).
--   • Seuls le nom affiché, le pseudo, la qualité et le sport apparaissent. Jamais l'e-mail ni le téléphone.
--   • Par défaut, personne n'est ajouté sans son accord : il reçoit une demande.
--   • Anti-abus : 40 demandes par jour au plus, une seule demande en attente par personne et par groupe.
-- ================================================================

-- ========== 1. Les tables ==========
-- Mes réglages : comment on me retrouve, et si on peut m'ajouter sans me demander
create table if not exists public.annuaire (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nom text check (nom is null or char_length(trim(nom)) between 2 and 60),
  visible boolean not null default true,
  ajout text not null default 'demande' check (ajout in ('direct', 'demande')),
  plus_de_15_ans boolean not null default false,
  maj_le timestamptz not null default now()
);

-- Les demandes d'ajout (et la trace des ajouts directs, pour prévenir la personne)
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('groupe', 'prive', 'vestiaire')),
  de uuid not null default auth.uid() references auth.users (id) on delete cascade,
  de_nom text,
  pour uuid not null references auth.users (id) on delete cascade,
  groupe_id uuid references public.discussions_groupes (id) on delete cascade,
  club text check (club is null or char_length(club) <= 60),
  section text check (section is null or section in ('seniors')),
  qualite text check (qualite is null or qualite in ('joueur', 'encadrant')),
  equipe text check (equipe is null or char_length(equipe) <= 30),
  nom text check (nom is null or char_length(nom) <= 60),
  libelle text check (libelle is null or char_length(libelle) <= 120),
  statut text not null default 'en_attente' check (statut in ('en_attente', 'acceptee', 'refusee', 'ajoute')),
  notifie boolean not null default false,
  cree_le timestamptz not null default now(),
  repondu_le timestamptz
);
create index if not exists invitations_pour on public.invitations (pour, statut, cree_le desc);
create index if not exists invitations_de on public.invitations (de, cree_le desc);
create unique index if not exists invitations_une_seule on public.invitations (type, pour, coalesce(groupe_id::text, club, de::text)) where statut = 'en_attente';

-- ========== 2. Les outils ==========
-- Minuscules sans accents, pour que « Élodie » se trouve en tapant « elodie »
create or replace function public.an_norm(t text) returns text
language sql immutable as $$
  select translate(lower(coalesce(t, '')), 'àáâãäåāçćčèéêëēėęîïíīìñńôöòóõøōœùúûüūÿýžźż’''-', 'aaaaaaaccceeeeeeeiiiiinnoooooooouuuuuyyzzz   ');
$$;

-- Le nom sous lequel une personne apparaît (nom choisi dans Mon espace, sinon pseudo de discussion)
create or replace function public.an_nom(u uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select nullif(trim(a.nom), '') from public.annuaire a where a.user_id = u),
    (select p.pseudo from public.discussions_profils p where p.user_id = u),
    'Un membre BE+');
$$;

-- La personne est-elle dans la recherche ? (15 ans ou plus, et pas rendue introuvable)
create or replace function public.an_trouvable(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select a.visible from public.annuaire a where a.user_id = u), true)
    and (exists (select 1 from public.discussions_profils p where p.user_id = u)
         or exists (select 1 from public.annuaire a where a.user_id = u and a.plus_de_15_ans and nullif(trim(a.nom), '') is not null));
$$;

-- La personne accepte-t-elle d'être ajoutée sans demande ?
create or replace function public.an_direct(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select a.ajout = 'direct' from public.annuaire a where a.user_id = u), false);
$$;

-- Anti-abus : 40 demandes ou ajouts par jour
create or replace function public.an_quota() returns void
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.invitations where de = auth.uid() and cree_le > now() - interval '1 day') >= 40 then
    raise exception 'Quarante invitations envoyées aujourd''hui : réessayez demain';
  end if;
end $$;

-- ========== 3. Les règles d'accès (RLS) ==========
alter table public.annuaire enable row level security;
alter table public.invitations enable row level security;

drop policy if exists "an mes reglages" on public.annuaire;
create policy "an mes reglages" on public.annuaire for select to authenticated using (user_id = auth.uid() or public.est_admin());
drop policy if exists "an je cree" on public.annuaire;
create policy "an je cree" on public.annuaire for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "an je modifie" on public.annuaire;
create policy "an je modifie" on public.annuaire for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "an je supprime" on public.annuaire;
create policy "an je supprime" on public.annuaire for delete to authenticated using (user_id = auth.uid());

-- Invitations : lues par l'expéditeur et le destinataire ; créées et acceptées par les fonctions ci-dessous seulement
drop policy if exists "inv lues" on public.invitations;
create policy "inv lues" on public.invitations for select to authenticated using (de = auth.uid() or pour = auth.uid() or public.est_admin());
drop policy if exists "inv annulees" on public.invitations;
create policy "inv annulees" on public.invitations for delete to authenticated using (de = auth.uid() or pour = auth.uid() or public.est_admin());
revoke insert, update on public.invitations from authenticated, anon;
grant select, delete on public.invitations to authenticated;
grant select, insert, update, delete on public.annuaire to authenticated;

-- ========== 4. Chercher une personne ==========
-- Chaque mot tapé doit se retrouver dans le nom ou le pseudo (dans n'importe quel ordre). 12 résultats au plus.
drop function if exists public.annuaire_chercher(text);
create function public.annuaire_chercher(q text)
returns table (user_id uuid, nom text, pseudo text, qualite text, sport text, direct boolean)
language plpgsql stable security definer set search_path = public as $$
declare t text := trim(regexp_replace(public.an_norm(left(coalesce(q, ''), 60)), '\s+', ' ', 'g')); mots text[];
begin
  if auth.uid() is null or char_length(t) < 2 then return; end if;
  mots := string_to_array(t, ' ');
  return query
    with ids as (select p.user_id from public.discussions_profils p union select a.user_id from public.annuaire a)
    select i.user_id, public.an_nom(i.user_id), p.pseudo, p.qualite, p.sport, public.an_direct(i.user_id)
    from ids i
      left join public.discussions_profils p on p.user_id = i.user_id
      left join public.annuaire a on a.user_id = i.user_id
    where i.user_id <> auth.uid() and public.an_trouvable(i.user_id)
      and not exists (select 1 from unnest(mots) w where w <> '' and position(w in public.an_norm(coalesce(a.nom, '') || ' ' || coalesce(p.pseudo, ''))) = 0)
    order by (public.an_norm(public.an_nom(i.user_id)) like t || '%') desc, public.an_nom(i.user_id)
    limit 12;
end $$;

-- ========== 5. Ajouter à un groupe de discussion ==========
-- Tout membre d'un groupe ouvert ou à huis clos peut y ajouter quelqu'un (comme il pouvait déjà partager le code).
-- Réponse : 'ajoute' (ajout direct), 'demande' (demande envoyée) ou 'deja' (déjà membre ou déjà invité).
create or replace function public.an_inviter_groupe(g uuid, u uuid) returns text
language plpgsql security definer set search_path = public as $$
declare gr record;
begin
  if auth.uid() is null or not public.dc_membre(g) then raise exception 'Réservé aux membres du groupe'; end if;
  select id, nom, type into gr from public.discussions_groupes where id = g;
  if gr.id is null or gr.type = 'prive' then raise exception 'On n''ajoute personne à une conversation privée'; end if;
  if u is null or u = auth.uid() or not public.an_trouvable(u) then raise exception 'Personne introuvable'; end if;
  if exists (select 1 from public.discussions_membres where groupe_id = g and user_id = u) then return 'deja'; end if;
  if exists (select 1 from public.invitations where type = 'groupe' and pour = u and groupe_id = g and statut = 'en_attente') then return 'deja'; end if;
  perform public.an_quota();
  if public.an_direct(u) and exists (select 1 from public.discussions_profils where user_id = u) then
    insert into public.discussions_membres (groupe_id, user_id) values (g, u) on conflict do nothing;
    insert into public.invitations (type, de, de_nom, pour, groupe_id, libelle, statut, repondu_le) values ('groupe', auth.uid(), public.an_nom(auth.uid()), u, g, gr.nom, 'ajoute', now());
    return 'ajoute';
  end if;
  insert into public.invitations (type, de, de_nom, pour, groupe_id, libelle) values ('groupe', auth.uid(), public.an_nom(auth.uid()), u, g, gr.nom);
  return 'demande';
end $$;

-- ========== 6. Écrire en privé à une personne trouvée ==========
-- Conversation ouverte tout de suite si la personne l'autorise ou si vous avez déjà un groupe en commun ; sinon demande de contact.
-- Réponse : { "etat": "ajoute", "groupe": "<id>" } ou { "etat": "demande" } ou { "etat": "deja" }
create or replace function public.an_contacter(u uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g uuid;
begin
  if auth.uid() is null or not public.dc_profil_ok() then raise exception 'Créez d''abord votre profil de discussion (Club House › Discussions)'; end if;
  if u is null or u = auth.uid() or not public.an_trouvable(u) then raise exception 'Personne introuvable'; end if;
  if exists (select 1 from public.discussions_profils where user_id = u) and (public.an_direct(u) or public.dc_voisin(u)) then
    g := public.dc_prive_avec(u);
    return jsonb_build_object('etat', 'ajoute', 'groupe', g);
  end if;
  if exists (select 1 from public.invitations where type = 'prive' and pour = u and de = auth.uid() and statut = 'en_attente') then return jsonb_build_object('etat', 'deja'); end if;
  perform public.an_quota();
  insert into public.invitations (type, de, de_nom, pour, libelle) values ('prive', auth.uid(), public.an_nom(auth.uid()), u, 'Conversation privée');
  return jsonb_build_object('etat', 'demande');
end $$;

-- ========== 7. Ajouter au Vestiaire d'un club (section seniors) ==========
-- Réservé au club (correspondant, encadrants, administrateur). Les jeunes restent inscrits par leurs parents.
-- Réponse : { "etat": "ajoute", "membre": "<id>" } ou { "etat": "demande" } ou { "etat": "deja", "membre": "<id>" }
create or replace function public.an_inviter_vestiaire(p_club text, u uuid, p_qualite text default 'joueur', p_equipe text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m uuid; n text; q text := case when p_qualite = 'encadrant' then 'encadrant' else 'joueur' end; eq text := nullif(left(trim(coalesce(p_equipe, '')), 30), '');
begin
  if auth.uid() is null or not public.vs_staff(p_club) then raise exception 'Réservé au club'; end if;
  if u is null or not public.an_trouvable(u) then raise exception 'Personne introuvable'; end if;
  select id into m from public.vestiaire_membres where club = p_club and user_id = u and section = 'seniors' and statut <> 'refuse' limit 1;
  if m is not null then
    update public.vestiaire_membres set statut = 'valide' where id = m and statut = 'en_attente';
    return jsonb_build_object('etat', 'deja', 'membre', m);
  end if;
  if exists (select 1 from public.invitations where type = 'vestiaire' and pour = u and club = p_club and statut = 'en_attente') then return jsonb_build_object('etat', 'deja'); end if;
  perform public.an_quota();
  n := left(public.an_nom(u), 40);
  if char_length(trim(n)) < 2 then n := 'Membre BE+'; end if;
  if public.an_direct(u) then
    insert into public.vestiaire_membres (club, user_id, nom, section, equipe, qualite, statut)
      values (p_club, u, n, 'seniors', eq, q, 'valide')
      on conflict (club, user_id, nom) do update set statut = 'valide' returning id into m;
    insert into public.invitations (type, de, de_nom, pour, club, section, qualite, equipe, nom, libelle, statut, repondu_le)
      values ('vestiaire', auth.uid(), public.an_nom(auth.uid()), u, p_club, 'seniors', q, eq, n, p_club, 'ajoute', now());
    return jsonb_build_object('etat', 'ajoute', 'membre', m);
  end if;
  insert into public.invitations (type, de, de_nom, pour, club, section, qualite, equipe, nom, libelle)
    values ('vestiaire', auth.uid(), public.an_nom(auth.uid()), u, p_club, 'seniors', q, eq, n, p_club);
  return jsonb_build_object('etat', 'demande');
end $$;

-- ========== 8. Mes invitations, et y répondre ==========
create or replace function public.an_mes_invitations()
returns table (id uuid, type text, de_nom text, libelle text, club text, groupe_id uuid, statut text, cree_le timestamptz)
language sql stable security definer set search_path = public as $$
  select i.id, i.type, i.de_nom, i.libelle, i.club, i.groupe_id, i.statut, i.cree_le
  from public.invitations i
  where i.pour = auth.uid() and (i.statut = 'en_attente' or (i.statut = 'ajoute' and i.cree_le > now() - interval '7 days'))
  order by i.cree_le desc limit 30;
$$;

-- Accepter ou refuser. Réponse : { "type": "...", "groupe": "<id>", "club": "..." }
create or replace function public.an_repondre(inv uuid, accepter boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare i record; g uuid;
begin
  select * into i from public.invitations where id = inv and pour = auth.uid();
  if i.id is null then raise exception 'Invitation introuvable'; end if;
  if i.statut = 'ajoute' then delete from public.invitations where id = inv; return jsonb_build_object('type', i.type); end if;
  if i.statut <> 'en_attente' then raise exception 'Invitation déjà traitée'; end if;
  if not accepter then
    update public.invitations set statut = 'refusee', repondu_le = now() where id = inv;
    return jsonb_build_object('type', i.type, 'refusee', true);
  end if;
  if i.type in ('groupe', 'prive') and not public.dc_profil_ok() then raise exception 'Créez d''abord votre profil de discussion (Club House › Discussions), puis acceptez'; end if;
  if i.type = 'groupe' then
    if not exists (select 1 from public.discussions_groupes where id = i.groupe_id) then raise exception 'Ce groupe n''existe plus'; end if;
    insert into public.discussions_membres (groupe_id, user_id) values (i.groupe_id, auth.uid()) on conflict do nothing;
    g := i.groupe_id;
  elsif i.type = 'prive' then
    if not exists (select 1 from public.discussions_profils where user_id = i.de) then raise exception 'Cette personne a fermé ses discussions'; end if;
    g := public.dc_prive_avec(i.de);
  elsif i.type = 'vestiaire' then
    insert into public.vestiaire_membres (club, user_id, nom, section, equipe, qualite, statut)
      values (i.club, auth.uid(), coalesce(nullif(i.nom, ''), left(public.an_nom(auth.uid()), 40)), 'seniors', i.equipe, coalesce(i.qualite, 'joueur'), 'valide')
      on conflict (club, user_id, nom) do update set statut = 'valide';
  end if;
  update public.invitations set statut = 'acceptee', repondu_le = now() where id = inv;
  return jsonb_build_object('type', i.type, 'groupe', g, 'club', i.club);
end $$;

-- Comptes à prévenir (utilisé seulement par la fonction « notifications », jamais par le site)
create or replace function public.an_a_prevenir(inv uuid) returns table (pour uuid, type text, statut text, de_nom text, libelle text)
language sql stable security definer set search_path = public as $$
  select i.pour, i.type, i.statut, i.de_nom, i.libelle from public.invitations i where i.id = inv;
$$;

-- ========== 9. Droits d'exécution ==========
do $$ declare f text; begin
  foreach f in array array['an_nom(uuid)', 'an_trouvable(uuid)', 'an_direct(uuid)', 'an_quota()', 'annuaire_chercher(text)', 'an_inviter_groupe(uuid, uuid)',
    'an_contacter(uuid)', 'an_inviter_vestiaire(text, uuid, text, text)', 'an_mes_invitations()', 'an_repondre(uuid, boolean)', 'an_a_prevenir(uuid)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
-- Outils internes : pas appelables depuis le site
revoke execute on function public.an_quota() from authenticated;
revoke execute on function public.an_direct(uuid) from authenticated;
revoke execute on function public.an_trouvable(uuid) from authenticated;
revoke execute on function public.an_a_prevenir(uuid) from authenticated;
revoke execute on function public.an_nom(uuid) from authenticated;

-- Fin. La recherche de personnes s'active aussitôt, sans remise en ligne du site.
