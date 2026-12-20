-- ================================================================
-- LE VESTIAIRE · LE DIRECT DU PLATEAU (parents absents prévenus en temps réel)
-- Pendant un match ou un plateau, le coach (ou un parent sur place) touche « Coup d'envoi », « But ! »
-- ou « Fin du match ». Les parents qui ne sont pas là reçoivent une notification sur leur téléphone.
-- Chaque événement du planning a son lien à partager (…/?plateau=…) : le parent l'ouvre et touche « Me prévenir ».
--
-- À lancer UNE fois, APRÈS supabase/vestiaire.sql et supabase/vestiaire-covoiturage.sql (déjà faits) :
-- Supabase › SQL Editor › New query › coller tout ce fichier › Run. Puis redéployer la fonction « notifications ».
-- Le script peut être relancé sans risque.
--
-- Protection des jeunes :
--   • Le direct est PRIVÉ : seuls le club et les familles validées de la section voient les faits du match.
--   • Le prénom d'un buteur de la section jeunes n'est envoyé QU'À SON PARENT (« Léo a marqué ! ») ;
--     les autres familles reçoivent « But ! » sans nom. Rien n'est jamais public.
--   • Un parent ne peut déclarer un but que pour son propre enfant (ou « un but de l'équipe ») ;
--     le club peut le déclarer pour n'importe quel joueur.
-- ================================================================

-- ========== 1. Les tables ==========
-- Ce qui se passe pendant le match (coup d'envoi, but, fin, petit mot)
create table if not exists public.vestiaire_faits (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references public.vestiaire_evenements (id) on delete cascade,
  type text not null check (type in ('debut', 'but', 'fin', 'info')),
  membre_id uuid references public.vestiaire_membres (id) on delete set null,  -- le buteur (facultatif)
  adversaire text check (adversaire is null or char_length(adversaire) <= 60), -- l'équipe rencontrée (plateau : plusieurs matchs)
  score text check (score is null or char_length(score) <= 15),
  texte text check (texte is null or char_length(texte) <= 140),
  user_id uuid default auth.uid(),
  auteur text,
  notifie boolean not null default false,
  cree_le timestamptz not null default now()
);
create index if not exists vestiaire_faits_evt on public.vestiaire_faits (evenement_id, cree_le);

-- Qui veut être prévenu : pour un événement précis (evenement_id), ou pour tous les matchs du club (evenement_id vide)
create table if not exists public.vestiaire_suivis (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  club text not null check (char_length(club) between 1 and 60),
  evenement_id uuid references public.vestiaire_evenements (id) on delete cascade,
  cree_le timestamptz not null default now()
);
create unique index if not exists vestiaire_suivis_un on public.vestiaire_suivis (user_id, club, coalesce(evenement_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index if not exists vestiaire_suivis_evt on public.vestiaire_suivis (evenement_id);

-- ========== 2. Les vérifications ==========
create or replace function public.vs_fait_avant() returns trigger
language plpgsql security definer set search_path = public as $$
declare e record; n int;
begin
  select * into e from public.vestiaire_evenements where id = new.evenement_id;
  if e.id is null then raise exception 'Événement introuvable'; end if;
  if e.annule then raise exception 'Ce match est annulé'; end if;
  if now() < e.debut - interval '6 hours' or now() > coalesce(e.fin, e.debut) + interval '18 hours' then
    raise exception 'Le direct s''ouvre le jour du match (6 heures avant le début)';
  end if;
  select count(*) into n from public.vestiaire_faits where evenement_id = new.evenement_id;
  if n >= 120 then raise exception 'Trop de messages pour ce match'; end if;
  if new.type <> 'but' then new.membre_id := null; end if;
  new.user_id := auth.uid(); new.cree_le := now(); new.notifie := false;
  new.auteur := public.vs_nom_adulte(new.evenement_id);
  new.adversaire := nullif(trim(new.adversaire), ''); new.score := nullif(trim(new.score), ''); new.texte := nullif(trim(new.texte), '');
  if new.type = 'info' and new.texte is null then raise exception 'Écrivez votre message'; end if;
  return new;
end $$;
drop trigger if exists vs_fait_avant on public.vestiaire_faits;
create trigger vs_fait_avant before insert on public.vestiaire_faits for each row execute function public.vs_fait_avant();

-- Le club d'un suivi est toujours celui de l'événement
create or replace function public.vs_suivi_avant() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.user_id := auth.uid(); new.cree_le := now();
  if new.evenement_id is not null then select club into new.club from public.vestiaire_evenements where id = new.evenement_id; end if;
  return new;
end $$;
drop trigger if exists vs_suivi_avant on public.vestiaire_suivis;
create trigger vs_suivi_avant before insert on public.vestiaire_suivis for each row execute function public.vs_suivi_avant();

-- Destinataires d'un fait (utilisé SEULEMENT par la fonction « notifications », jamais par le site) :
-- les personnes qui ont demandé à être prévenues ET qui ont encore accès au vestiaire de la section.
-- perso = c'est le parent (ou le joueur) qui a marqué : lui seul reçoit le prénom en section jeunes.
create or replace function public.vs_direct_destinataires(fid uuid)
returns table (user_id uuid, perso boolean, prenom text, section text)
language sql stable security definer set search_path = public, auth as $$
  with f as (select * from public.vestiaire_faits where id = fid),
       e as (select v.* from public.vestiaire_evenements v join f on f.evenement_id = v.id),
       b as (select m.user_id, m.nom, m.section from public.vestiaire_membres m join f on f.membre_id = m.id),
       s as (select distinct x.user_id from public.vestiaire_suivis x, e
             where x.club = e.club and (x.evenement_id = e.id or x.evenement_id is null))
  select s.user_id,
         coalesce(s.user_id = (select b.user_id from b), false),
         (select split_part(b.nom, ' ', 1) from b),
         (select section from e)
  from s, e
  where s.user_id is distinct from (select user_id from f)
    and (exists (select 1 from public.vestiaire_membres m where m.user_id = s.user_id and m.club = e.club and m.statut = 'valide'
                   and (e.section = 'club' or m.section = e.section))
         or exists (select 1 from public.equipe q join auth.users u on lower(u.email) = q.email
                    where u.id = s.user_id and q.role = 'correspondant' and q.club = e.club));
$$;
revoke all on function public.vs_direct_destinataires(uuid) from public, anon, authenticated;
grant execute on function public.vs_direct_destinataires(uuid) to service_role;

-- ========== 3. Les droits ==========
alter table public.vestiaire_faits enable row level security;
alter table public.vestiaire_suivis enable row level security;

drop policy if exists "vs faits lecture" on public.vestiaire_faits;
create policy "vs faits lecture" on public.vestiaire_faits for select to authenticated using (public.vs_acces_evt(evenement_id));
drop policy if exists "vs faits ajout" on public.vestiaire_faits;
create policy "vs faits ajout" on public.vestiaire_faits for insert to authenticated
  with check (public.vs_acces_evt(evenement_id) and (membre_id is null or public.vs_mon_membre_evt(membre_id, evenement_id)));
drop policy if exists "vs faits retrait" on public.vestiaire_faits;
create policy "vs faits retrait" on public.vestiaire_faits for delete to authenticated
  using (user_id = auth.uid() or public.vs_staff_evt(evenement_id));

drop policy if exists "vs suivis lecture" on public.vestiaire_suivis;
create policy "vs suivis lecture" on public.vestiaire_suivis for select to authenticated using (user_id = auth.uid());
drop policy if exists "vs suivis ajout" on public.vestiaire_suivis;
create policy "vs suivis ajout" on public.vestiaire_suivis for insert to authenticated
  with check (user_id = auth.uid() and (case when evenement_id is null then public.vs_membre(club) or public.vs_staff(club) else public.vs_acces_evt(evenement_id) end));
drop policy if exists "vs suivis retrait" on public.vestiaire_suivis;
create policy "vs suivis retrait" on public.vestiaire_suivis for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on public.vestiaire_faits, public.vestiaire_suivis to authenticated;
