-- Brouillons éditoriaux des vidéos : jamais lus par la rubrique publique.
create table if not exists public.be_video_brouillons (
  id text primary key check (length(id) between 1 and 80),
  titre text not null check (length(titre) between 1 and 240),
  description text not null default '' check (length(description) <= 5000),
  source_path text not null check (source_path ~ '^redaction/[a-f0-9-]+/videos/[a-z0-9-]+[.](mp4|mov|webm)$'),
  duree_secondes numeric check (duree_secondes > 0),
  discipline text not null default 'Football',
  modifie_le timestamptz not null default now()
);
alter table public.be_video_brouillons enable row level security;
revoke all on public.be_video_brouillons from public, anon, authenticated;
grant select, insert, update, delete on public.be_video_brouillons to authenticated;
drop policy if exists "Les administrateurs gèrent les brouillons vidéo" on public.be_video_brouillons;
create policy "Les administrateurs gèrent les brouillons vidéo" on public.be_video_brouillons
  for all to authenticated using ((select public.est_admin())) with check ((select public.est_admin()));
