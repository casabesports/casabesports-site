-- Casa Besports : outils réservés de l'espace Rédaction
-- (Réseau, Certifications de CV, CRM & agents, Exports).
-- Ces quatre outils ne sont visibles QUE par l'administrateur et par les personnes qu'il autorise,
-- une par une, dans Espace admin › Abonnés › « Outils réservés ».
--
-- À coller une seule fois dans Supabase › SQL Editor › New query, puis « Run ».
-- À lancer APRÈS supabase/administration.sql, supabase/abonnes.sql et supabase/badges.sql.
-- Le script peut être relancé sans risque.

-- ========== 1. Les outils accordés, rangés avec l'étiquette de la personne ==========
alter table public.equipe add column if not exists outils text[] not null default '{}';
alter table public.equipe drop constraint if exists equipe_outils_check;
alter table public.equipe add constraint equipe_outils_check
  check (outils <@ array['reseau', 'certifications', 'crm', 'exports', 'direct', 'terrain']::text[]);

-- Vrai si la personne connectée a le droit d'utiliser cet outil (l'administrateur a tout)
create or replace function public.a_outil(outil text) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select public.est_admin() or exists (
    select 1 from public.equipe e
    join auth.users u on lower(u.email) = e.email
    where u.id = auth.uid() and u.email_confirmed_at is not null
      and e.role in ('collaborateur', 'redacteur') and outil = any (e.outils)
  );
$$;
revoke all on function public.a_outil(text) from public;
grant execute on function public.a_outil(text) to authenticated;

-- Les outils de la personne connectée (lu par le site à la connexion)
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

-- L'administrateur voit qui a quoi (onglet Abonnés)
create or replace function public.liste_outils() returns table (email text, outils text[])
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administrateur'; end if;
  return query select e.email, e.outils from public.equipe e where e.role in ('collaborateur', 'redacteur');
end $$;
revoke all on function public.liste_outils() from public;
grant execute on function public.liste_outils() to authenticated;

-- L'administrateur accorde ou retire des outils (seulement à un rédacteur ou un chef d'édition)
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

-- Retirer l'étiquette efface aussi les outils (déjà le cas : la ligne « equipe » est supprimée)

-- ========== 2. Certifications de CV : l'administrateur et les personnes autorisées ==========
create or replace function public.cv_garde() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  if coalesce(current_setting('casa.cv', true), '') = '1' and public.a_outil('certifications') then return new; end if;
  if tg_op = 'INSERT' then
    new.user_id := auth.uid(); new.statut := 'en attente'; new.note := null; new.certificat_id := null; new.decide_le := null; new.cree_le := now();
  else
    if public.est_admin() then return new; end if;
    -- le membre peut seulement retirer sa demande
    if new.statut <> 'retiree' then raise exception 'Seul l''administrateur ou une personne autorisée traite une demande'; end if;
    new.cv := old.cv; new.photo := old.photo; new.note := old.note; new.certificat_id := old.certificat_id; new.user_id := old.user_id;
  end if;
  return new;
end $$;

drop policy if exists "cv : je lis mes demandes" on public.cv_demandes;
create policy "cv : je lis mes demandes" on public.cv_demandes for select to authenticated
  using (user_id = auth.uid() or public.a_outil('certifications'));
drop policy if exists "certificat : je lis le mien" on public.cv_certificats;
create policy "certificat : je lis le mien" on public.cv_certificats for select to authenticated
  using (user_id = auth.uid() or public.a_outil('certifications'));
-- Révoquer un certificat
drop policy if exists "certificat : l'admin modifie" on public.cv_certificats;
create policy "certificat : l'admin modifie" on public.cv_certificats for update to authenticated
  using (public.a_outil('certifications'));

create or replace function public.cv_decider(demande text, decision text, motif text default null, cert_id text default null, h text default null, ph text default null)
returns public.cv_demandes
language plpgsql security definer set search_path = public, auth as $$
declare d public.cv_demandes; qui text;
begin
  if not public.a_outil('certifications') then raise exception 'Réservé à l''administrateur et aux personnes autorisées'; end if;
  select * into d from public.cv_demandes where ref = demande;
  if not found then raise exception 'Demande introuvable'; end if;
  if decision not in ('certifier', 'complement', 'refuser') then raise exception 'Décision inconnue'; end if;
  perform set_config('casa.cv', '1', true);
  qui := coalesce((select e.nom from public.equipe e join auth.users u on lower(u.email) = e.email where u.id = auth.uid() limit 1), 'l''équipe Casa Besports');
  if decision = 'certifier' then
    if coalesce(cert_id, '') = '' or coalesce(h, '') = '' then raise exception 'Empreinte du CV manquante'; end if;
    insert into public.cv_certificats (id, user_id, demande, h, ph, nom, titre, par)
      values (cert_id, d.user_id, d.ref, h, nullif(ph, ''), d.nom, d.cv ->> 'titre', qui);
    update public.cv_demandes set statut = 'certifie', note = nullif(trim(coalesce(motif, '')), ''), certificat_id = cert_id, decide_le = now() where ref = demande returning * into d;
  else
    if coalesce(trim(motif), '') = '' then raise exception 'Expliquez ce qui manque ou le motif'; end if;
    update public.cv_demandes set statut = case decision when 'complement' then 'complement' else 'refusee' end, note = trim(motif), decide_le = now() where ref = demande returning * into d;
  end if;
  return d;
end $$;
revoke all on function public.cv_decider(text, text, text, text, text, text) from public;
grant execute on function public.cv_decider(text, text, text, text, text, text) to authenticated;
