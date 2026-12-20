-- Après administration.sql, notifications.sql et les modules de demandes.
begin;
create extension if not exists pg_cron;
create extension if not exists pg_net;
create table if not exists public.be_citations (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.be_citations enable row level security;
revoke all on public.be_citations from public, anon, authenticated;
grant select,insert,delete on public.be_citations to authenticated;
drop policy if exists preference_personnelle on public.be_citations;
create policy preference_personnelle on public.be_citations for all to authenticated
 using (user_id=auth.uid()) with check (user_id=auth.uid());

create or replace function public.pensee_be() returns text language sql stable set search_path='' as $$
 select (array[
 '« Et si ce n’est pas maintenant, quand ? » — Hillel l’Ancien, Avot 1,14',
 'Le premier pas compte aussi les jours où personne ne regarde. — BE+',
 'Une passe juste peut redonner confiance à un partenaire. — BE+',
 'À la fin de la séance, garde en tête un geste à refaire demain. — BE+',
 'Apprendre à souffler fait partie de l’entraînement. — BE+',
 'Quand le vent tourne, retrouve tes appuis. — BE+',
 'Le brassard change de bras. L’exemple reste. — BE+',
 'À qui peux-tu ouvrir le jeu aujourd’hui ? — BE+',
 'Lève les yeux avant de recevoir le ballon. — BE+',
 'Un conseil précis vaut mieux que dix reproches. — BE+',
 'Une équipe se construit aussi sur le banc. — BE+'
 ])[1+((now() at time zone 'Europe/Paris')::date - date '2020-01-01') % 11]
$$;
revoke execute on function public.pensee_be() from public,anon;
grant execute on function public.pensee_be() to authenticated, service_role;
create or replace view public.be_admin_push as
 select p.endpoint,p.p256dh,p.auth from public.push_abonnements p
 join auth.users u on u.id=p.user_id join public.equipe e on e.email=lower(u.email)
 where u.email_confirmed_at is not null and e.role='admin';
create or replace view public.be_pensee_push as
 select p.endpoint,p.p256dh,p.auth from public.push_abonnements p join public.be_citations c on c.user_id=p.user_id;
revoke all on public.be_admin_push,public.be_pensee_push from public,anon,authenticated;
grant select on public.be_admin_push,public.be_pensee_push to service_role;

create or replace function public.be_hook(action_be text,origine text) returns void
 language plpgsql security definer set search_path='' as $$
declare url_be text; secret_be text; cle text;
begin
 select decrypted_secret into url_be from vault.decrypted_secrets where name='beplus_url';
 select decrypted_secret into secret_be from vault.decrypted_secrets where name='beplus_secret';
 select decrypted_secret into cle from vault.decrypted_secrets where name='beplus_anon';
 if url_be is null or secret_be is null or cle is null then raise warning 'BE+ Vault incomplet'; return; end if;
 perform net.http_post(url:=url_be,headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||cle,'x-beplus-hook',secret_be),
 body:=jsonb_build_object('action',action_be,'origine',origine),timeout_milliseconds:=60000);
exception when others then raise warning 'BE+ notification non planifiée (%)',SQLSTATE;
end $$;
revoke all on function public.be_hook(text,text) from public,anon,authenticated;
create or replace function public.be_demande() returns trigger language plpgsql security definer set search_path='' as $$
declare origine text:=tg_argv[0]; contenu jsonb:=to_jsonb(new);
begin
 if tg_table_name='lineup_envois' and contenu->>'dest_redaction' is distinct from 'true' then return new; end if;
 if tg_table_name='messages' then
   if coalesce(contenu->>'sens','recu')<>'recu' then return new; end if;
   if contenu->>'source' in ('Formulaire OlistO','Formulaire contact','Fiche joueur','Abonnement','Newsletter','Boutique','Cadeau billetterie','Demande d’accès rédaction','Stats athlète','Maillot sur mesure') then origine:=contenu->>'source'; end if;
 end if;
 perform public.be_hook('alerte-admin',origine);
 return new;
end $$;
revoke all on function public.be_demande() from public,anon,authenticated;
do $$
declare r record;
begin
 for r in select * from (values ('messages','Contact'),('lineup_envois','Composition pour la rédaction'),('demandes_acces','Accès rédaction'),('cv_demandes','CV'),('recompenses_demandes','Récompenses'),('partenaires_demandes','Partenaires')) as demandes(nom,origine) loop
 if to_regclass('public.'||r.nom) is not null then
 execute format('drop trigger if exists be_alerte on public.%I',r.nom);
 execute format('create trigger be_alerte after insert on public.%I for each row execute function public.be_demande(%L)',r.nom,r.origine);
 end if;
 end loop;
end $$;
select cron.schedule('be-pensee','0 6,7 * * *',$job$
 select public.be_hook('pensee','BE+') where extract(hour from now() at time zone 'Europe/Paris')=8;
$job$);
commit;
