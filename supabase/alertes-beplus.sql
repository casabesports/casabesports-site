-- BE+ • La pensée du jour (citation de penseurs, 8 h) et alertes administrateur à chaque demande reçue.
-- À lancer UNE fois dans Supabase › SQL Editor (après administration.sql, notifications.sql et les modules de demandes).
-- Tout se règle tout seul : aucun secret à créer, rien à mettre dans Vault. On peut le relancer sans risque
-- (par exemple après avoir installé un nouveau module de demandes, pour qu'il soit suivi lui aussi).
-- Ensuite : redéployer la fonction « notifications » (Verify JWT désactivé), comme d'habitude.
begin;
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- ---------- Abonnés qui veulent recevoir la pensée à 8 h sur leurs appareils ----------
create table if not exists public.be_citations (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.be_citations enable row level security;
revoke all on public.be_citations from public, anon, authenticated;
grant select,insert,delete on public.be_citations to authenticated;
drop policy if exists preference_personnelle on public.be_citations;
create policy preference_personnelle on public.be_citations for all to authenticated
 using (user_id=auth.uid()) with check (user_id=auth.uid());

-- ---------- Les pensées : une par jour, à tour de rôle (l'administrateur peut en ajouter ou en désactiver) ----------
create table if not exists public.be_pensees (
 id serial primary key,
 texte text not null check (char_length(texte) between 5 and 300),
 auteur text not null check (char_length(auteur) between 2 and 80),
 source text check (source is null or char_length(source) <= 120),
 actif boolean not null default true,
 unique (texte)
);
alter table public.be_pensees enable row level security;
revoke all on public.be_pensees from public, anon, authenticated;
grant select,insert,update,delete on public.be_pensees to authenticated;
grant usage on sequence public.be_pensees_id_seq to authenticated;
drop policy if exists admin_gere_pensees on public.be_pensees;
create policy admin_gere_pensees on public.be_pensees for all to authenticated
 using (public.est_admin()) with check (public.est_admin());

insert into public.be_pensees (texte, auteur, source) values
 ('Si je ne suis pas pour moi, qui le sera ? Et si je ne suis que pour moi, que suis-je ? Et si ce n’est pas maintenant, quand ?', 'Hillel l’Ancien', 'Pirkei Avot 1,14'),
 ('Ce qui t’est haïssable, ne le fais pas à ton prochain. C’est toute la Loi ; le reste n’est que commentaire.', 'Hillel l’Ancien', 'Talmud, Shabbat 31a'),
 ('Ne juge pas ton prochain avant d’être arrivé à sa place.', 'Hillel l’Ancien', 'Pirkei Avot 2,4'),
 ('Là où il n’y a pas d’hommes, efforce-toi d’être un homme.', 'Hillel l’Ancien', 'Pirkei Avot 2,5'),
 ('Aime la paix et poursuis la paix, aime les créatures et rapproche-les.', 'Hillel l’Ancien', 'Pirkei Avot 1,12'),
 ('Parle peu et fais beaucoup, et accueille chacun avec un visage avenant.', 'Shammaï', 'Pirkei Avot 1,15'),
 ('Il ne t’incombe pas d’achever l’œuvre, mais tu n’es pas libre de t’y soustraire.', 'Rabbi Tarfon', 'Pirkei Avot 2,16'),
 ('Qui est sage ? Celui qui apprend de tout homme. Qui est fort ? Celui qui se maîtrise.', 'Ben Zoma', 'Pirkei Avot 4,1'),
 ('Le monde entier est un pont très étroit, et l’essentiel est de ne pas avoir peur.', 'Rabbi Nahman de Breslev', null),
 ('Il n’y a pas de vent favorable pour celui qui ne sait pas où il va.', 'Sénèque', 'Lettres à Lucilius, 71'),
 ('Ce n’est pas parce que les choses sont difficiles que nous n’osons pas, c’est parce que nous n’osons pas qu’elles sont difficiles.', 'Sénèque', 'Lettres à Lucilius, 104'),
 ('Pendant qu’on la remet à plus tard, la vie passe.', 'Sénèque', 'Lettres à Lucilius, 1'),
 ('Ce qui fait obstacle à l’action fait avancer l’action. Ce qui barre la route fait faire la route.', 'Marc Aurèle', 'Pensées, V, 20'),
 ('Ne discute plus de ce que doit être un homme de bien. Sois-en un.', 'Marc Aurèle', 'Pensées, X, 16'),
 ('Il y a ce qui dépend de nous, et ce qui ne dépend pas de nous.', 'Épictète', 'Manuel, 1'),
 ('Ce ne sont pas les choses qui troublent les hommes, mais les jugements qu’ils portent sur les choses.', 'Épictète', 'Manuel, 5'),
 ('Une vie sans examen ne vaut pas la peine d’être vécue.', 'Socrate', 'Platon, Apologie de Socrate'),
 ('C’est en pratiquant les actions justes que nous devenons justes.', 'Aristote', 'Éthique à Nicomaque, II'),
 ('Une hirondelle ne fait pas le printemps.', 'Aristote', 'Éthique à Nicomaque, I'),
 ('On ne se baigne jamais deux fois dans le même fleuve.', 'Héraclite', null),
 ('Un voyage de mille lieues commence par un pas.', 'Lao-Tseu', 'Tao Te King, 64'),
 ('L’homme de bien exige tout de lui-même ; l’homme de peu attend tout des autres.', 'Confucius', 'Entretiens, XV'),
 ('Quand je danse, je danse ; quand je dors, je dors.', 'Montaigne', 'Essais, III, 13'),
 ('Plutôt la tête bien faite que bien pleine.', 'Montaigne', 'Essais, I, 26'),
 ('Le cœur a ses raisons que la raison ne connaît point.', 'Pascal', 'Pensées'),
 ('Toutes les choses remarquables sont aussi difficiles que rares.', 'Spinoza', 'Éthique, V'),
 ('Il faut cultiver notre jardin.', 'Voltaire', 'Candide'),
 ('Rien ne sert de courir ; il faut partir à point.', 'Jean de La Fontaine', 'Le Lièvre et la Tortue'),
 ('Patience et longueur de temps font plus que force ni que rage.', 'Jean de La Fontaine', 'Le Lion et le Rat'),
 ('Vingt fois sur le métier remettez votre ouvrage.', 'Boileau', 'L’Art poétique'),
 ('À vaincre sans péril, on triomphe sans gloire.', 'Corneille', 'Le Cid'),
 ('Ceux qui vivent, ce sont ceux qui luttent.', 'Victor Hugo', 'Les Châtiments'),
 ('Le pessimisme est d’humeur ; l’optimisme est de volonté.', 'Alain', 'Propos sur le bonheur'),
 ('Être homme, c’est précisément être responsable.', 'Antoine de Saint-Exupéry', 'Terre des hommes'),
 ('On ne voit bien qu’avec le cœur. L’essentiel est invisible pour les yeux.', 'Antoine de Saint-Exupéry', 'Le Petit Prince'),
 ('Ce que je sais de plus sûr sur la morale et les obligations des hommes, c’est au sport que je le dois.', 'Albert Camus', null),
 ('L’important dans la vie, ce n’est point le triomphe mais le combat.', 'Pierre de Coubertin', 'Londres, 1908'),
 ('Le sport a le pouvoir de changer le monde.', 'Nelson Mandela', 'Laureus, 2000')
on conflict (texte) do nothing;

-- La pensée du jour, la même pour tout le monde, qui change chaque jour à minuit (heure de Paris)
create or replace function public.pensee_be() returns text language sql stable security definer set search_path='' as $$
 with l as (select texte, auteur, source, row_number() over (order by id) - 1 as n, count(*) over () as total
            from public.be_pensees where actif)
 select '« ' || texte || ' » — ' || auteur || coalesce(', ' || source, '') from l
 where n = (((now() at time zone 'Europe/Paris')::date - date '2020-01-01') % total)
$$;
revoke execute on function public.pensee_be() from public,anon;
grant execute on function public.pensee_be() to authenticated, service_role;

-- ---------- Destinataires ----------
create or replace view public.be_admin_push as
 select p.endpoint,p.p256dh,p.auth from public.push_abonnements p
 join auth.users u on u.id=p.user_id join public.equipe e on e.email=lower(u.email)
 where u.email_confirmed_at is not null and e.role='admin';
create or replace view public.be_pensee_push as
 select p.endpoint,p.p256dh,p.auth from public.push_abonnements p join public.be_citations c on c.user_id=p.user_id;
revoke all on public.be_admin_push,public.be_pensee_push from public,anon,authenticated;
grant select on public.be_admin_push,public.be_pensee_push to service_role;

-- ---------- Réglage automatique : adresse de la fonction et mot de passe interne (créé une seule fois) ----------
-- Lu seulement par la base elle-même et par la fonction « notifications » (clé service) : personne d'autre.
create table if not exists public.be_hook_reglages (
 id int primary key default 1 check (id = 1),
 url text not null,
 secret text not null
);
alter table public.be_hook_reglages enable row level security;
revoke all on public.be_hook_reglages from public, anon, authenticated;
grant select on public.be_hook_reglages to service_role;
insert into public.be_hook_reglages (id, url, secret)
values (1, 'https://kexofvitykxrjknnlyvf.supabase.co/functions/v1/notifications',
        replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (id) do nothing;

create or replace function public.be_hook(action_be text, details jsonb) returns void
 language plpgsql security definer set search_path='' as $$
declare r record;
begin
 select url, secret into r from public.be_hook_reglages where id = 1;
 if r.url is null then raise warning 'BE+ : réglages absents, relancez alertes-beplus.sql'; return; end if;
 perform net.http_post(url := r.url,
   headers := jsonb_build_object('Content-Type','application/json','x-beplus-hook', r.secret),
   body := jsonb_build_object('action', action_be) || coalesce(details, '{}'::jsonb),
   timeout_milliseconds := 60000);
exception when others then raise warning 'BE+ notification non envoyée (%)', SQLSTATE;
end $$;
revoke all on function public.be_hook(text,jsonb) from public,anon,authenticated;
drop function if exists public.be_hook(text,text);

-- ---------- Une demande arrive : on prévient l'administrateur en disant d'où elle vient ----------
create or replace function public.be_demande() returns trigger language plpgsql security definer set search_path='' as $$
declare
 origine text := tg_argv[0];
 c jsonb := to_jsonb(new);
 nom text := nullif(trim(coalesce(c->>'nom', '') || ' ' || coalesce(c->>'prenom', '')), '');
 extrait text;
begin
 if tg_table_name='lineup_envois' and c->>'dest_redaction' is distinct from 'true' then return new; end if;
 if tg_table_name='partenaires_placements' then
   if c->>'statut' is distinct from 'a_valider' then return new; end if;
   if tg_op='UPDATE' and to_jsonb(old)->>'statut' = 'a_valider' then return new; end if;
   nom := c->>'partenaire_id'; extrait := c->>'titre';
 end if;
 if tg_table_name='messages' then
   if coalesce(c->>'sens','recu')<>'recu' then return new; end if;
   origine := case c->>'source'
     when 'Formulaire contact' then 'Formulaire de contact'
     when 'Formulaire OlistO' then 'Formulaire OlistO'
     when 'E-mail' then 'E-mail reçu'
     when 'espace-partenaire' then 'Espace partenaires'
     when 'Fiche joueur' then 'Fiche joueur'
     when 'Abonnement' then 'Abonnement'
     when 'Newsletter' then 'Inscription à la newsletter'
     when 'Boutique' then 'Boutique'
     when 'Cadeau billetterie' then 'Cadeau billetterie'
     when 'Demande d’accès rédaction' then 'Accès rédaction'
     when 'Stats athlète' then 'Stats athlète'
     when 'Maillot sur mesure' then 'Maillot sur mesure'
     when 'Club House' then 'Club House'
     else coalesce(nullif(left(c->>'source', 40), ''), 'Contact') end;
   extrait := coalesce(nullif(c->>'sujet',''), c->>'message');
 elsif tg_table_name='partenaires_demandes' then
   origine := 'Partenaire ' || coalesce(c->>'partenaire_id','') || ' · ' || coalesce(c->>'action','demande');
   extrait := coalesce(c->>'fiche', c->>'message');
 elsif tg_table_name='recompenses_demandes' then extrait := c->>'titre';
 elsif tg_table_name='demandes_acces' then extrait := c->>'motif';
 elsif tg_table_name='commandes' then extrait := 'Commande ' || coalesce(c->>'numero','') || coalesce(' · ' || (c->>'montant') || ' €', '');
 elsif tg_table_name in ('discussions_signalements','cloud_signalements') then extrait := c->>'motif';
 end if;
 if nom is null and c->>'email' is not null then nom := c->>'email'; end if;
 perform public.be_hook('alerte-admin', jsonb_build_object('origine', origine,
   'nom', left(nom, 80), 'extrait', left(regexp_replace(coalesce(extrait,''), '\s+', ' ', 'g'), 140)));
 return new;
end $$;
revoke all on function public.be_demande() from public,anon,authenticated;
do $$
declare r record;
begin
 for r in select * from (values
   ('messages','Contact','insert'),
   ('lineup_envois','Composition pour la rédaction','insert'),
   ('demandes_acces','Accès rédaction','insert'),
   ('cv_demandes','Certification de CV','insert'),
   ('recompenses_demandes','Cadeau BE+ à valider','insert'),
   ('partenaires_demandes','Partenaires','insert'),
   ('partenaires_placements','Fiche partenaire à valider','insert or update of statut'),
   ('commandes','Boutique · nouvelle commande','insert'),
   ('discussions_signalements','Signalement dans les Discussions','insert'),
   ('cloud_signalements','Signalement BE+ Cloud','insert')
 ) as demandes(nom,origine,quand) loop
  if to_regclass('public.'||r.nom) is not null then
   execute format('drop trigger if exists be_alerte on public.%I',r.nom);
   execute format('create trigger be_alerte after %s on public.%I for each row execute function public.be_demande(%L)',r.quand,r.nom,r.origine);
  end if;
 end loop;
end $$;

-- ---------- Envoi de la pensée à 8 h, heure de Paris (été comme hiver) ----------
do $$ begin perform cron.unschedule('be-pensee'); exception when others then null; end $$;
select cron.schedule('be-pensee','0 6,7 * * *',$job$
 select public.be_hook('pensee', '{}'::jsonb) where extract(hour from now() at time zone 'Europe/Paris')=8;
$job$);
commit;
