-- BE+ • Agents autonomes et réponses automatiques (onglet admin « Agents BE+ »).
-- À lancer UNE fois dans Supabase › SQL Editor › New query, puis « Run » (on peut le relancer sans risque).
-- À lancer APRÈS administration.sql et alertes-beplus.sql (il réutilise be_hook et l'alerte administrateur).
-- Puis, seulement si vous voulez un jour activer l'envoi automatique d'e-mails : redéployer la fonction
-- « notifications » (Verify JWT désactivé), comme d'habitude.
--
-- Tout tourne dans votre base Supabase, jour et nuit, sans IA payante et sans coût supplémentaire.
-- Par défaut AUCUN e-mail ne part tout seul : le Standardiste prépare une réponse, vous la relisez et l'envoyez.
-- Pour tout arrêter d'un coup : SELECT cron.unschedule('be-agents');
begin;
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- ---------- Les agents (vous choisissez leur nom dans l'admin) ----------
create table if not exists public.be_agents (
 id text primary key check (id ~ '^[a-z][a-z0-9-]{1,30}$'),
 nom text not null check (char_length(nom) between 1 and 40),
 mission text not null check (char_length(mission) <= 400),
 actif boolean not null default true,
 heures int[] not null default '{}',          -- heures de passage (heure de Paris)
 reglages jsonb not null default '{}'::jsonb,
 dernier_passage timestamptz,
 dernier_bilan text,
 ordre int not null default 0
);
alter table public.be_agents enable row level security;
revoke all on public.be_agents from public, anon, authenticated;
grant select, update on public.be_agents to authenticated;
drop policy if exists admin_gere_agents on public.be_agents;
create policy admin_gere_agents on public.be_agents for all to authenticated
 using (public.est_admin()) with check (public.est_admin());

insert into public.be_agents (id, nom, mission, actif, heures, reglages, ordre) values
 ('standardiste', 'Le Standardiste',
  'Lit chaque message reçu dès son arrivée, reconnaît le sujet et prépare la réponse du bon modèle. Vous la relisez et l’envoyez d’un clic dans la Messagerie. Envoi tout seul possible, modèle par modèle, seulement si vous l’activez.',
  true, '{}', '{"envoi_auto": false}', 1),
 ('veilleur', 'Le Veilleur',
  'Repère les messages encore « À traiter » depuis plus de 24 h, les fiches partenaires et les demandes d’accès en attente, et vous prévient sur votre téléphone.',
  true, '{9,18}', '{}', 2),
 ('bilan', 'Le Bilan du matin',
  'Chaque matin, vous envoie le résumé des dernières 24 h : messages reçus, nouveaux inscrits, commandes, signalements.',
  true, '{8}', '{}', 3),
 ('gardien', 'Le Gardien',
  'Surveille les signalements des Discussions et de BE+ Cloud restés ouverts et vous alerte tant qu’ils ne sont pas traités.',
  true, '{10,14,18,22}', '{}', 4)
on conflict (id) do update set mission = excluded.mission, ordre = excluded.ordre;

-- ---------- Les modèles de réponse automatique (un par sujet) ----------
create table if not exists public.be_reponses_auto (
 id bigint generated always as identity primary key,
 theme text not null check (char_length(theme) between 2 and 60),
 mots text not null default '' check (char_length(mots) <= 600),        -- mots qui reconnaissent le sujet, séparés par des virgules (vide = réponse par défaut)
 origines text not null default '' check (char_length(origines) <= 400), -- origines concernées (vide = toutes)
 sujet text not null check (char_length(sujet) between 2 and 200),
 texte text not null check (char_length(texte) between 10 and 4000),
 actif boolean not null default true,
 envoi_auto boolean not null default false,
 ordre int not null default 100,
 unique (theme)
);
alter table public.be_reponses_auto enable row level security;
revoke all on public.be_reponses_auto from public, anon, authenticated;
grant select, insert, update, delete on public.be_reponses_auto to authenticated;
drop policy if exists admin_gere_reponses on public.be_reponses_auto;
create policy admin_gere_reponses on public.be_reponses_auto for all to authenticated
 using (public.est_admin()) with check (public.est_admin());

insert into public.be_reponses_auto (theme, mots, origines, sujet, texte, ordre) values
 ('Partenariat et sponsoring', 'partenariat, partenaire, sponsor, sponsoring, mécénat, mecenat, visibilité, visibilite, commerce, entreprise', '',
  'Votre projet de partenariat avec BE+',
  'Bonjour {prenom},

Merci pour votre message et pour l’intérêt que vous portez à BE+, le média du sport du Cotentin.

Je reviens vers vous personnellement pour échanger sur votre projet. Pour préparer notre échange, vous pouvez déjà me dire en quelques lignes ce que vous souhaitez mettre en avant (produit, offre, événement) et le public que vous visez.

À très vite,', 10),
 ('Abonnement et paiement', 'abonnement, abonné, abonne, be+, paiement, payer, facture, carte bancaire, résilier, resilier, remboursement', '',
  'Votre abonnement BE+',
  'Bonjour {prenom},

Merci pour votre message au sujet de votre abonnement BE+.

Vous pouvez à tout moment consulter ou modifier votre formule dans « Mon espace », rubrique Abonnement. Si votre question concerne un paiement, précisez-moi la date et le montant : je vérifie et je vous réponds personnellement.

Bien à vous,', 20),
 ('Connexion et compte', 'connexion, connecter, mot de passe, code, compte, identifiant, lien expiré, lien expire, inscription', '',
  'Votre accès à BE+',
  'Bonjour {prenom},

Merci de nous avoir écrit. Pour vous connecter, indiquez votre adresse e-mail dans « Se connecter » : vous recevez un code à 6 chiffres à saisir directement dans l’application. Si le code n’arrive pas, pensez à regarder dans vos courriers indésirables.

Si le souci continue, répondez simplement à ce message en précisant votre appareil (iPhone, Android, ordinateur) : je regarde avec vous.

Bien à vous,', 30),
 ('Clubs et correspondants', 'club, licencié, licencie, correspondant, équipe, equipe, résultat, resultat, match, convocation, entraîneur, entraineur, coach', '',
  'Votre club sur BE+',
  'Bonjour {prenom},

Merci pour votre message. BE+ met en avant les clubs du Cotentin et de la Manche, du sport amateur au haut niveau.

Pour que votre club apparaisse ou que ses informations soient mises à jour, envoyez-moi si possible : le nom exact du club, la discipline, le niveau de compétition et une personne à contacter. Je reviens vers vous rapidement.

Sportivement,', 40),
 ('Proposer un article ou une info', 'article, rédaction, redaction, info, information, photo, reportage, journaliste, publier, publication, gazette', '',
  'Votre proposition pour la rédaction BE+',
  'Bonjour {prenom},

Merci de penser à BE+ ! Votre proposition est bien arrivée à la rédaction.

Si ce n’est pas déjà fait, vous pouvez joindre vos photos (avec le nom de leur auteur) et les informations utiles : date, lieu, personnes concernées. Nous relisons chaque proposition avant toute publication.

Sportivement,', 50),
 ('Boutique et commande', 'boutique, commande, livraison, colis, taille, maillot, t-shirt, tshirt, sweat, article acheté', '',
  'Votre commande BE+',
  'Bonjour {prenom},

Merci pour votre message au sujet de la boutique. Pour que je retrouve votre commande, indiquez-moi si possible son numéro (il figure dans l’e-mail de confirmation) et votre question.

Je vous réponds personnellement au plus vite.

Bien à vous,', 60),
 ('Publicité et Gazette', 'publicité, publicite, pub, encart, annonce, gazette, magazine, tarif', '',
  'Votre visibilité dans BE+ et La Gazette',
  'Bonjour {prenom},

Merci pour votre intérêt pour les emplacements publicitaires de BE+ et de La Gazette du Cotentin.

Je vous recontacte personnellement pour vous présenter les formats disponibles. Dites-moi déjà, si vous le souhaitez, la période qui vous intéresse et votre budget indicatif.

Bien à vous,', 70),
 ('Réponse générale', '', '',
  'Votre message à Casa Besports',
  'Bonjour {prenom},

Merci pour votre message, il est bien arrivé. Je le lis avec attention et je vous réponds personnellement dans les meilleurs délais.

Sportivement,', 999)
on conflict (theme) do nothing;

-- Réponse préparée par le Standardiste, rangée avec le message
alter table public.messages add column if not exists suggestion jsonb;

-- ---------- Journal des agents (ce qu'ils ont fait, gardé 90 jours) ----------
create table if not exists public.be_agents_journal (
 id bigint generated always as identity primary key,
 agent text not null,
 quand timestamptz not null default now(),
 resume text not null
);
create index if not exists be_agents_journal_quand on public.be_agents_journal (quand desc);
alter table public.be_agents_journal enable row level security;
revoke all on public.be_agents_journal from public, anon, authenticated;
grant select on public.be_agents_journal to authenticated;
drop policy if exists admin_lit_journal on public.be_agents_journal;
create policy admin_lit_journal on public.be_agents_journal for select to authenticated using (public.est_admin());
grant select, insert on public.be_agents_journal to service_role;

grant select, update on public.be_agents to service_role;
grant select on public.be_reponses_auto to service_role;

-- ---------- Le Standardiste : choisit le modèle qui correspond au message ----------
create or replace function public.be_modele_pour(p_source text, p_texte text) returns public.be_reponses_auto
 language plpgsql stable security definer set search_path='' as $$
declare r public.be_reponses_auto; t text := lower(coalesce(p_texte, '')); m text;
begin
 for r in select * from public.be_reponses_auto where actif order by (mots = ''), ordre, id loop
  if r.origines <> '' and not exists (select 1 from unnest(string_to_array(r.origines, ',')) o
                                      where lower(trim(o)) = lower(coalesce(p_source, ''))) then continue; end if;
  if r.mots = '' then return r; end if;
  foreach m in array string_to_array(r.mots, ',') loop
   m := lower(trim(m));
   if m <> '' and t ~ ('(^|[^[:alnum:]])' || regexp_replace(m, '([.+*?^$()\[\]{}|\\])', '\\\1', 'g') || '(s|x)?([^[:alnum:]]|$)') then return r; end if;
  end loop;
 end loop;
 return null;
end $$;
revoke all on function public.be_modele_pour(text, text) from public, anon, authenticated;

create or replace function public.be_standardiste() returns trigger language plpgsql security definer set search_path='' as $$
declare a public.be_agents; r public.be_reponses_auto; prenom text;
begin
 new.suggestion := null; -- seule la base remplit ce champ (jamais le visiteur)
 if coalesce(new.sens, 'recu') <> 'recu' then return new; end if;
 select * into a from public.be_agents where id = 'standardiste';
 if a.id is null or not a.actif then return new; end if;
 r := public.be_modele_pour(new.source, coalesce(new.sujet, '') || ' ' || coalesce(new.message, ''));
 if r.id is null then return new; end if;
 prenom := nullif(split_part(trim(coalesce(new.nom, '')), ' ', 1), '');
 new.suggestion := jsonb_build_object('modele', r.id, 'theme', r.theme, 'sujet', r.sujet,
   'texte', replace(r.texte, '{prenom}', coalesce(prenom, '')),
   'auto', r.envoi_auto and coalesce((a.reglages->>'envoi_auto')::boolean, false));
 -- « Bonjour ," devient « Bonjour," quand on ne connaît pas le prénom
 new.suggestion := jsonb_set(new.suggestion, '{texte}', to_jsonb(replace(new.suggestion->>'texte', 'Bonjour ,', 'Bonjour,')));
 return new;
end $$;
revoke all on function public.be_standardiste() from public, anon, authenticated;
drop trigger if exists be_standardiste on public.messages;
create trigger be_standardiste before insert on public.messages for each row execute function public.be_standardiste();

-- Envoi tout seul (seulement si le modèle ET l'interrupteur général l'autorisent) :
-- une seule réponse automatique par adresse et par 24 h, jamais à une réponse automatique ni à un « Re : ».
create or replace function public.be_standardiste_envoi() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if coalesce(new.sens, 'recu') <> 'recu' or new.suggestion is null or not coalesce((new.suggestion->>'auto')::boolean, false) then return new; end if;
 if coalesce(new.email, '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or new.email ~* '(no-?reply|mailer-daemon|postmaster|ne-pas-repondre)' then return new; end if;
 if coalesce(new.sujet, '') ~* '^\s*(re|tr|fw|fwd|réponse automatique|automatic reply|auto|absence|out of office)\s*[:\-]' then return new; end if;
 if exists (select 1 from public.messages where recu_le > now() - interval '24 hours' and (
             (sens = 'envoye' and source = 'Réponse automatique' and lower(destinataire) = lower(new.email))
          or (sens = 'recu' and id <> new.id and lower(email) = lower(new.email) and (suggestion->>'auto')::boolean))) then return new; end if;
 perform public.be_hook('reponse-auto', jsonb_build_object('message_id', new.id));
 return new;
end $$;
revoke all on function public.be_standardiste_envoi() from public, anon, authenticated;
drop trigger if exists be_standardiste_envoi on public.messages;
create trigger be_standardiste_envoi after insert on public.messages for each row execute function public.be_standardiste_envoi();

-- ---------- Les agents de veille : une alerte sur le téléphone de l'administrateur ----------
create or replace function public.be_compte(requete text) returns int language plpgsql security definer set search_path='' as $$
declare n int;
begin execute requete into n; return coalesce(n, 0);
exception when others then return 0; -- module pas encore installé
end $$;
revoke all on function public.be_compte(text) from public, anon, authenticated;

create or replace function public.be_agent_passer(p_id text, p_force boolean default false) returns text
 language plpgsql security definer set search_path='' as $$
declare a public.be_agents; bilan text := ''; morceaux text[] := '{}'; n int; alerte boolean := false;
begin
 select * into a from public.be_agents where id = p_id;
 if a.id is null or (not a.actif and not p_force) or p_id = 'standardiste' then return null; end if;

 if p_id = 'veilleur' then
  n := public.be_compte($q$select count(*) from public.messages where coalesce(sens,'recu')='recu' and not traite and recu_le < now() - interval '24 hours'$q$);
  if n > 0 then morceaux := morceaux || (n || ' message' || case when n > 1 then 's attendent' else ' attend' end || ' depuis plus de 24 h'); end if;
  if to_regclass('public.partenaires_placements') is not null then
   n := public.be_compte($q$select count(*) from public.partenaires_placements where statut='a_valider'$q$);
   if n > 0 then morceaux := morceaux || (n || ' fiche' || case when n > 1 then 's' else '' end || ' partenaire à valider'); end if;
  end if;
  n := public.be_compte($q$select count(*) from public.demandes_acces where statut='en_attente'$q$);
  if n > 0 then morceaux := morceaux || (n || ' demande' || case when n > 1 then 's' else '' end || ' d’accès rédaction'); end if;
  alerte := coalesce(array_length(morceaux, 1), 0) > 0;
  bilan := case when alerte then array_to_string(morceaux, ' · ') else 'Rien en attente' end;

 elsif p_id = 'bilan' then
  n := public.be_compte($q$select count(*) from public.messages where coalesce(sens,'recu')='recu' and recu_le > now() - interval '24 hours'$q$);
  morceaux := morceaux || (n || ' message' || case when n > 1 then 's' else '' end || ' reçu' || case when n > 1 then 's' else '' end);
  n := public.be_compte($q$select count(*) from auth.users where created_at > now() - interval '24 hours'$q$);
  morceaux := morceaux || (n || ' nouvel' || case when n > 1 then 'les inscriptions' else 'le inscription' end);
  if to_regclass('public.commandes') is not null then
   n := public.be_compte($q$select count(*) from public.commandes where cree_le > now() - interval '24 hours'$q$);
   morceaux := morceaux || (n || ' commande' || case when n > 1 then 's' else '' end);
  end if;
  n := public.be_compte($q$select count(*) from public.messages where coalesce(sens,'recu')='recu' and not traite$q$);
  morceaux := morceaux || (n || ' à traiter au total');
  alerte := true;
  bilan := 'Dernières 24 h : ' || array_to_string(morceaux, ' · ');

 elsif p_id = 'gardien' then
  n := 0;
  if to_regclass('public.discussions_signalements') is not null then
   n := n + public.be_compte($q$select count(*) from public.discussions_signalements where not traite$q$);
  end if;
  if to_regclass('public.cloud_signalements') is not null then
   n := n + public.be_compte($q$select count(*) from public.cloud_signalements where statut='ouvert'$q$);
  end if;
  alerte := n > 0;
  bilan := case when n > 0 then n || ' signalement' || case when n > 1 then 's ouverts' else ' ouvert' end || ' (Discussions, BE+ Cloud)' else 'Aucun signalement ouvert' end;
 else
  return null;
 end if;

 update public.be_agents set dernier_passage = now(), dernier_bilan = bilan where id = p_id;
 insert into public.be_agents_journal (agent, resume) values (p_id, bilan);
 if alerte then perform public.be_hook('alerte-admin', jsonb_build_object('origine', a.nom, 'nom', '', 'extrait', left(bilan, 140))); end if;
 return bilan;
end $$;
revoke all on function public.be_agent_passer(text, boolean) from public, anon, authenticated;

-- « Lancer maintenant » depuis l'admin (administrateur seulement)
create or replace function public.be_agent_lancer(p_id text) returns text language plpgsql security definer set search_path='' as $$
begin
 if not public.est_admin() then raise exception 'Réservé à l’administrateur'; end if;
 return coalesce(public.be_agent_passer(p_id, true), 'Cet agent ne se lance pas à la main');
end $$;
revoke all on function public.be_agent_lancer(text) from public, anon;
grant execute on function public.be_agent_lancer(text) to authenticated;

-- Chaque heure : chaque agent actif passe aux heures choisies (heure de Paris, été comme hiver)
create or replace function public.be_agents_tourner() returns void language plpgsql security definer set search_path='' as $$
declare a record; h int := extract(hour from now() at time zone 'Europe/Paris');
begin
 for a in select id from public.be_agents where actif and h = any(heures)
          and (dernier_passage is null or dernier_passage < now() - interval '50 minutes') loop
  perform public.be_agent_passer(a.id);
 end loop;
 delete from public.be_agents_journal where quand < now() - interval '90 days';
end $$;
revoke all on function public.be_agents_tourner() from public, anon, authenticated;

do $$ begin perform cron.unschedule('be-agents'); exception when others then null; end $$;
select cron.schedule('be-agents', '2 * * * *', 'select public.be_agents_tourner()');
commit;
