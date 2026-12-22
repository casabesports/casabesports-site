-- ================================================================
-- AVIS SUR BE+ : notes (1 à 5 étoiles), commentaires et photo facultative
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller › Run.
-- Le script peut être relancé sans risque.
-- Nécessite supabase/administration.sql (fonction est_admin), déjà lancé.
--
-- Ce que ça permet :
--   • chaque membre connecté donne UN avis sur BE+ (note, titre, commentaire),
--     avec sa photo s'il le souhaite (sinon ses initiales) ; il peut le modifier ou le retirer ;
--   • rien n'est publié sans l'administrateur : l'avis arrive « À valider » dans
--     Espace admin › Avis ; « Publier », « Masquer », « Supprimer », et une réponse publique de BE+ ;
--   • un avis publié que son auteur modifie repasse « À valider ».
-- Données personnelles (RGPD) : le public ne voit que les avis publiés, par la fonction avis_publics()
-- (nom affiché, photo si choisie, note, texte, date), jamais l'e-mail ni l'identifiant du compte.
-- ================================================================
create table if not exists public.avis_be (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  nom text not null check (char_length(nom) between 1 and 60),
  ville text check (ville is null or char_length(ville) <= 80),
  note smallint not null check (note between 1 and 5),
  titre text check (titre is null or char_length(titre) <= 90),
  commentaire text not null default '' check (char_length(commentaire) <= 1200),
  -- photo de la personne, réduite sur l'appareil (environ 30 Ko), seulement si elle le souhaite
  photo text check (photo is null or char_length(photo) <= 200000),
  statut text not null default 'en_attente' check (statut in ('en_attente', 'publie', 'masque')),
  reponse text check (reponse is null or char_length(reponse) <= 800),
  reponse_le timestamptz,
  publie_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
alter table public.avis_be enable row level security;
create index if not exists avis_be_statut on public.avis_be (statut, publie_le desc);

-- Garde-fou : un membre ne peut ni publier son avis lui-même, ni écrire la réponse de BE+.
-- Toute modification par son auteur renvoie l'avis « À valider ».
create or replace function public.avis_garde() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  new.modifie_le := now();
  if tg_op = 'INSERT' then new.cree_le := now(); end if;
  if public.est_admin() and (tg_op = 'UPDATE' and old.user_id <> auth.uid()) then
    -- l'administrateur modère l'avis d'un autre : le texte de l'auteur ne change pas
    new.user_id := old.user_id; new.nom := old.nom; new.ville := old.ville; new.note := old.note;
    new.titre := old.titre; new.commentaire := old.commentaire; new.photo := old.photo; new.cree_le := old.cree_le;
    if new.statut = 'publie' and old.statut <> 'publie' then new.publie_le := now(); end if;
    if coalesce(new.reponse, '') <> coalesce(old.reponse, '') then new.reponse_le := case when coalesce(new.reponse, '') = '' then null else now() end; end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.user_id := auth.uid(); new.reponse := null; new.reponse_le := null; new.publie_le := null;
    new.statut := case when public.est_admin() then new.statut else 'en_attente' end;
    if new.statut = 'publie' then new.publie_le := now(); end if;
  else
    new.user_id := old.user_id; new.cree_le := old.cree_le;
    if public.est_admin() then
      if new.statut = 'publie' and old.statut <> 'publie' then new.publie_le := now(); end if;
      return new;
    end if;
    new.reponse := old.reponse; new.reponse_le := old.reponse_le;
    new.statut := 'en_attente'; new.publie_le := old.publie_le;
  end if;
  return new;
end $$;
drop trigger if exists avis_garde on public.avis_be;
create trigger avis_garde before insert or update on public.avis_be for each row execute function public.avis_garde();

drop policy if exists "avis : je lis le mien" on public.avis_be;
create policy "avis : je lis le mien" on public.avis_be for select to authenticated using (user_id = auth.uid() or public.est_admin());
drop policy if exists "avis : je cree le mien" on public.avis_be;
create policy "avis : je cree le mien" on public.avis_be for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "avis : je modifie le mien" on public.avis_be;
create policy "avis : je modifie le mien" on public.avis_be for update to authenticated using (user_id = auth.uid() or public.est_admin());
drop policy if exists "avis : suppression" on public.avis_be;
create policy "avis : suppression" on public.avis_be for delete to authenticated using (user_id = auth.uid() or public.est_admin());

-- Les avis publiés, pour tout le monde (visiteurs compris), sans e-mail ni identifiant de compte
create or replace function public.avis_publics()
returns table (id uuid, nom text, ville text, note smallint, titre text, commentaire text, photo text, reponse text, reponse_le timestamptz, publie_le timestamptz)
language sql stable security definer set search_path = public as $$
  select a.id, a.nom, a.ville, a.note, a.titre, a.commentaire, a.photo, a.reponse, a.reponse_le, coalesce(a.publie_le, a.cree_le)
  from public.avis_be a where a.statut = 'publie'
  order by coalesce(a.publie_le, a.cree_le) desc limit 500;
$$;
revoke all on function public.avis_publics() from public;
grant execute on function public.avis_publics() to anon, authenticated;
