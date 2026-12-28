-- =====================================================================
-- Ton match › La Gazette du Cotentin : accord des supporters pour leurs photos
-- À lancer une fois, après supabase/ton-match.sql (peut être relancé sans risque).
--
-- accord_gazette : le supporter a coché, à l'envoi, « BE+ peut reprendre ma photo
--                  dans La Gazette du Cotentin, avec mon nom ». Non coché = jamais
--                  proposé pour la Gazette.
-- credit         : le nom affiché sous la photo dans la Gazette.
-- Seul l'auteur de la photo décide de ces deux valeurs : l'équipe qui valide les
-- photos peut changer le statut (valider, refuser) mais pas l'accord ni le nom.
-- =====================================================================

alter table public.tm_photos add column if not exists accord_gazette boolean not null default false;
alter table public.tm_photos add column if not exists credit text check (credit is null or char_length(credit) <= 60);

create or replace function public.tm_photos_accord() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is distinct from old.user_id then
    new.accord_gazette := old.accord_gazette;
    new.credit := old.credit;
  end if;
  -- seule l'équipe du match valide ou refuse une photo
  if not public.tm_editeur(old.match_id) then new.statut := old.statut; end if;
  new.user_id := old.user_id; new.chemin := old.chemin; new.match_id := old.match_id;
  return new;
end $$;
drop trigger if exists tm_photos_accord on public.tm_photos;
create trigger tm_photos_accord before update on public.tm_photos for each row execute function public.tm_photos_accord();

-- L'auteur peut retirer (ou donner) son accord plus tard, sur ses propres photos
drop policy if exists "tm photos : mon accord" on public.tm_photos;
create policy "tm photos : mon accord" on public.tm_photos for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
