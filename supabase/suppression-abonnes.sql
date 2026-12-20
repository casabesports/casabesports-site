-- Installation après administration.sql et abonnes.sql. Ne supprime aucun compte à l'installation.
begin;
create or replace function public.admin_supprimer_abonnes(cibles uuid[])
returns integer language plpgsql security definer set search_path = '' as $$
declare
  n integer := cardinality(cibles);
  nb integer;
begin
  if auth.uid() is null or public.est_admin() is not true then
    raise exception 'Action réservée aux administrateurs' using errcode = '42501';
  end if;
  if not exists (select 1 from auth.sessions s where s.user_id = auth.uid()
                 and s.id = (auth.jwt()->>'session_id')::uuid) then
    raise exception 'Reconnectez-vous avant la suppression';
  end if;
  if n is null or n not between 1 and 300 or n <> (select count(distinct id) from unnest(cibles) t(id)) then
    raise exception 'Sélection incorrecte';
  end if;
  if auth.uid() = any(cibles) then raise exception 'Votre propre compte est protégé'; end if;

  -- Verrouillage dans un ordre stable, puis contrôle de tout le lot avant suppression.
  perform 1 from auth.users u where u.id = any(cibles) and u.deleted_at is null order by u.id for update;
  get diagnostics nb = row_count;
  if nb <> n then raise exception 'Liste modifiée, actualisez les abonnés'; end if;
  if exists (select 1 from auth.users u join public.equipe e on e.email = lower(u.email)
             where u.id = any(cibles)) then
    raise exception 'Les comptes de l’équipe sont protégés';
  end if;
  if to_regclass('public.abonnements') is not null then
    if exists (select 1 from auth.users u join public.abonnements a
               on a.user_id = u.id or a.email = nullif(lower(u.email),'')
               where u.id = any(cibles) and (
                 (a.statut not in ('canceled','incomplete_expired') and
                   (not a.cadeau or a.fin is null or a.fin > now()))
                 or (a.cadeau and a.fin > now()))) then
      raise exception 'Un abonnement en cours empêche la suppression';
    end if;
  end if;
  if exists (select 1 from storage.objects o join auth.users u
             on o.owner_id = u.id::text or o.owner = u.id
             where u.id = any(cibles)) then
    raise exception 'Un compte possède des fichiers. Transférez-les avant de supprimer ce compte.';
  end if;
  delete from auth.users where id = any(cibles);
  get diagnostics nb = row_count;
  if nb <> n then raise exception 'Suppression annulée'; end if;
  return nb;
end $$;
revoke all on function public.admin_supprimer_abonnes(uuid[]) from public, anon, authenticated;
grant execute on function public.admin_supprimer_abonnes(uuid[]) to authenticated;
notify pgrst, 'reload schema';
commit;
