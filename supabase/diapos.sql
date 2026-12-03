-- Casa Besports — présentations adaptables de l'administrateur (espace admin › Diapos).
-- Chiffres, rendez-vous et textes adaptés à un public : visibles par l'administrateur seulement.
-- (La présentation de l'application et la FAQ, publiques, restent dans site_contenu, clé CASA_DIAPOS.)
-- À lancer une fois : Supabase › SQL Editor › New query › coller ce fichier › Run. Peut être relancé sans risque.
-- Nécessite supabase/administration.sql (fonction public.est_admin).

create table if not exists public.diapos_admin (
  id text primary key,
  titre text not null default '',
  donnees jsonb not null default '{}'::jsonb,
  modifie_le timestamptz not null default now()
);

alter table public.diapos_admin enable row level security;

drop policy if exists "admin lit ses diapos" on public.diapos_admin;
create policy "admin lit ses diapos" on public.diapos_admin for select to authenticated using (public.est_admin());
drop policy if exists "admin ajoute ses diapos" on public.diapos_admin;
create policy "admin ajoute ses diapos" on public.diapos_admin for insert to authenticated with check (public.est_admin());
drop policy if exists "admin modifie ses diapos" on public.diapos_admin;
create policy "admin modifie ses diapos" on public.diapos_admin for update to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "admin supprime ses diapos" on public.diapos_admin;
create policy "admin supprime ses diapos" on public.diapos_admin for delete to authenticated using (public.est_admin());

revoke all on public.diapos_admin from anon;
grant select, insert, update, delete on public.diapos_admin to authenticated;
