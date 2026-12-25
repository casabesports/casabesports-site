-- Casa Besports : « Mise à jour du Terrain » confiée aux équipes BE+
-- L'administrateur autorise une personne (étiquette Rédacteur ou Chef d'édition) dans
-- Espace admin › Abonnés › « Outils réservés » › Mise à jour du Terrain.
-- Cette personne peut alors publier, et seulement ça :
--   - les résultats, calendriers et classements du Terrain (CASA_SPORT) ;
--   - les clubs, leur direction et leur staff (CASA_CLUBS), les joueurs (CASA_JOUEURS) ;
--   - la liste des sources officielles (CASA_SOURCES_TERRAIN).
-- Elle ne peut rien supprimer (« Version d'origine » reste réservée à l'administrateur).
--
-- À coller une seule fois dans Supabase › SQL Editor › New query, puis « Run ».
-- À lancer APRÈS supabase/administration.sql, supabase/abonnes.sql et supabase/outils-redaction.sql.
-- Le script peut être relancé sans risque. Guide : docs/MISE-A-JOUR-TERRAIN.md

-- ========== 1. Le nouvel outil « terrain » dans la liste des outils réservés ==========
alter table public.equipe add column if not exists outils text[] not null default '{}';
alter table public.equipe drop constraint if exists equipe_outils_check;
alter table public.equipe add constraint equipe_outils_check
  check (outils <@ array['reseau', 'certifications', 'crm', 'exports', 'direct', 'terrain']::text[]);

create or replace function public.mes_outils() returns text[]
language sql stable security definer set search_path = public, auth as $$
  select case when public.est_admin() then array['reseau', 'certifications', 'crm', 'exports', 'direct', 'terrain']::text[]
    else coalesce((select e.outils from public.equipe e
      join auth.users u on lower(u.email) = e.email
      where u.id = auth.uid() and u.email_confirmed_at is not null and e.role in ('collaborateur', 'redacteur')
      limit 1), '{}'::text[]) end;
$$;
revoke all on function public.mes_outils() from public;
grant execute on function public.mes_outils() to authenticated;

create or replace function public.definir_outils(adresse text, liste text[]) returns text[]
language plpgsql security definer set search_path = public as $$
declare m text := lower(trim(adresse)); r text[];
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  select array(select distinct x from unnest(coalesce(liste, '{}')) x
    where x in ('reseau', 'certifications', 'crm', 'exports', 'direct', 'terrain') order by x) into r;
  update public.equipe set outils = r where email = m and role in ('collaborateur', 'redacteur');
  if not found then raise exception 'Donnez d''abord l''étiquette Rédacteur ou Chef d''édition à cette personne'; end if;
  return r;
end $$;
revoke all on function public.definir_outils(text, text[]) from public;
grant execute on function public.definir_outils(text, text[]) to authenticated;

-- ========== 2. Les contenus que l'équipe du Terrain peut publier ==========
drop policy if exists "equipe terrain ajoute" on public.site_contenu;
create policy "equipe terrain ajoute" on public.site_contenu for insert to authenticated
  with check (cle in ('CASA_SPORT', 'CASA_CLUBS', 'CASA_JOUEURS', 'CASA_SOURCES_TERRAIN') and public.a_outil('terrain'));
drop policy if exists "equipe terrain modifie" on public.site_contenu;
create policy "equipe terrain modifie" on public.site_contenu for update to authenticated
  using (cle in ('CASA_SPORT', 'CASA_CLUBS', 'CASA_JOUEURS', 'CASA_SOURCES_TERRAIN') and public.a_outil('terrain'))
  with check (cle in ('CASA_SPORT', 'CASA_CLUBS', 'CASA_JOUEURS', 'CASA_SOURCES_TERRAIN') and public.a_outil('terrain'));
