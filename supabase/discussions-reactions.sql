-- ================================================================
-- CLUB HOUSE · DISCUSSIONS · RÉACTIONS ÉMOJI
-- Chacun peut réagir à un message avec un émoji (👍 ❤️ 😂 🔥…) ; le compteur s'affiche sous le message.
-- Toucher de nouveau le même émoji retire sa réaction.
--
-- À lancer UNE fois, APRÈS supabase/discussions.sql :
--   Supabase › SQL Editor › New query › coller tout le fichier › Run.
-- Le script peut être relancé sans risque. Guide : docs/DISCUSSIONS.md
--
-- Règles :
--   • On réagit seulement dans une conversation dont on est membre (comme pour écrire).
--   • Les réactions se lisent comme les messages : huis clos et privé restent entre membres.
--   • Seul le pseudo est enregistré à côté de l'émoji (jamais l'e-mail ni le téléphone).
--   • Anti-abus : 60 réactions par minute au plus.
-- ================================================================

create table if not exists public.discussions_reactions (
  message_id uuid not null references public.discussions_messages (id) on delete cascade,
  groupe_id uuid not null references public.discussions_groupes (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  auteur text,
  emoji text not null check (char_length(emoji) between 1 and 16),
  cree_le timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);
create index if not exists discussions_reactions_groupe on public.discussions_reactions (groupe_id);

alter table public.discussions_reactions enable row level security;

drop policy if exists "dc reactions lues" on public.discussions_reactions;
create policy "dc reactions lues" on public.discussions_reactions for select to authenticated using (public.dc_peut_lire(groupe_id));
drop policy if exists "dc reactions ajoutees" on public.discussions_reactions;
create policy "dc reactions ajoutees" on public.discussions_reactions for insert to authenticated with check (
  user_id = auth.uid() and public.dc_membre(groupe_id) and public.dc_profil_ok()
  and exists (select 1 from public.discussions_messages m where m.id = message_id and m.groupe_id = discussions_reactions.groupe_id));
drop policy if exists "dc reactions retirees" on public.discussions_reactions;
create policy "dc reactions retirees" on public.discussions_reactions for delete to authenticated using (user_id = auth.uid() or public.dc_animateur(groupe_id));

grant select, insert, delete on public.discussions_reactions to authenticated;

-- Avant chaque réaction : pseudo, horodatage, anti-abus
create or replace function public.dc_reaction_avant() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  new.user_id := auth.uid();
  new.cree_le := now();
  new.emoji := left(trim(new.emoji), 16);
  select pseudo into new.auteur from public.discussions_profils where user_id = auth.uid();
  select count(*) into n from public.discussions_reactions where user_id = auth.uid() and cree_le > now() - interval '1 minute';
  if n >= 60 then raise exception 'Doucement : trop de réactions en une minute, patientez un instant'; end if;
  return new;
end $$;
drop trigger if exists dc_reaction_avant on public.discussions_reactions;
create trigger dc_reaction_avant before insert on public.discussions_reactions for each row execute function public.dc_reaction_avant();

-- Fin. Les réactions s'activent aussitôt dans les Discussions, sans remise en ligne du site.
