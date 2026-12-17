-- ================================================================
-- ANALYSE VIDÉO PRO : copie des analyses dans le compte de chaque utilisateur
--
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller tout ce fichier › Run.
-- Le script peut être relancé sans risque. Il n'a besoin d'aucun autre script.
--
-- Ce qui est copié : actions marquées (et leur origine coach / IA, confiance, statut de validation),
-- séquences, dessins, possession, objectif, notes, résumé du BE+ Player Tracker.
-- Ce qui n'est JAMAIS copié : la vidéo elle-même (elle reste sur l'appareil).
--
-- Chacun ne voit, n'écrit et n'efface QUE ses propres analyses (vérifié par Supabase, pas seulement par le site).
-- Sans ce script, l'analyse marche quand même : tout reste sur l'appareil.
-- ================================================================

create table if not exists public.analyses_video (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cle text not null,                                  -- nom du fichier + taille : retrouve l'analyse quand on rouvre la même vidéo
  discipline text,
  nom_fichier text,
  donnees jsonb not null default '{}'::jsonb,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now(),
  primary key (user_id, cle),
  check (char_length(cle) <= 300),
  check (octet_length(donnees::text) <= 2000000)     -- 2 Mo maximum par analyse
);

alter table public.analyses_video enable row level security;

drop policy if exists "analyses lecture" on public.analyses_video;
drop policy if exists "analyses ajout" on public.analyses_video;
drop policy if exists "analyses modif" on public.analyses_video;
drop policy if exists "analyses suppression" on public.analyses_video;
create policy "analyses lecture" on public.analyses_video for select to authenticated using (user_id = auth.uid());
create policy "analyses ajout" on public.analyses_video for insert to authenticated with check (user_id = auth.uid());
create policy "analyses modif" on public.analyses_video for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "analyses suppression" on public.analyses_video for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.analyses_video to authenticated;
revoke all on public.analyses_video from anon;
