\set ON_ERROR_STOP 0
\set A '00000000-0000-0000-0000-00000000000a'
\set B '00000000-0000-0000-0000-00000000000b'
\set C '00000000-0000-0000-0000-00000000000c'
\set D '00000000-0000-0000-0000-00000000000d'
\set E '00000000-0000-0000-0000-00000000000e'
set role authenticated;
-- 1 module en projet : refus
select set_config('request.uid', :'B', false), set_config('request.admin', '', false);
insert into be_net_profils (nom_affiche) values ('Club test');  -- attendu : refus RLS
-- 2 admin ouvre
select set_config('request.uid', :'A', false), set_config('request.admin', '1', false);
update be_modules set etat = 'disponible' where id = 'network';
select reglages from be_modules where id='network';
-- 3 profils
select set_config('request.uid', :'B', false), set_config('request.admin', '', false);
insert into be_net_profils (nom_affiche, titre, type_profil, propose, recherche, disciplines, territoire, visible, verifie) values ('AS Test', 'Club de handball', 'club', '{Visibilité}', '{Photographe, vidéaste}', '{Handball}', 'Cherbourg', true, true);
select verifie from be_net_profils where user_id = :'B';  -- attendu f
select set_config('request.uid', :'C', false);
insert into be_net_profils (nom_affiche, titre, propose, recherche, disciplines, territoire, visible) values ('Photo C', 'Photographe sportif', '{photographe, retouche}', '{missions, visibilité}', '{handball}', 'Cherbourg', true);
select set_config('request.uid', :'D', false);
insert into be_net_profils (nom_affiche, mineur, visible, accepte_contacts) values ('Jeune D', true, true, true);
select visible, accepte_contacts from be_net_profils where user_id = :'D';  -- attendu f f
update be_net_profils set mineur = false, visible = true where user_id = :'D';
select mineur, visible from be_net_profils where user_id = :'D';  -- attendu t f
-- 4 annuaire vu par C
select set_config('request.uid', :'C', false);
select nom_affiche, score, verifie, badges from be_net_annuaire();
select count(*) as d_visible from be_net_profils where user_id = :'D';  -- 0
-- 5 opportunité
select set_config('request.uid', :'B', false);
insert into be_net_opportunites (type, titre, description, competences, disciplines, statut) values ('mission', 'Photographe pour le derby', 'Couvrir le derby du 10 janvier, 2 heures.', '{Photographe}', '{handball}', 'publiee') returning statut, ref;
select set_config('request.uid', :'C', false);
select count(*) as c_voit_avant from be_net_opportunites;  -- 0
select set_config('request.uid', :'A', false), set_config('request.admin', '1', false);
update be_net_opportunites set statut = 'publiee';
select set_config('request.uid', :'C', false), set_config('request.admin', '', false);
select count(*) as c_voit_apres from be_net_opportunites;
select type, titre from be_net_alertes;
-- 6 réponse + espace
insert into be_net_reponses (opportunite_id, message, statut) select id, 'Disponible, portfolio en lien.', 'retenue' from be_net_opportunites;
select statut from be_net_reponses;  -- envoyee
select set_config('request.uid', :'B', false);
select nom, statut from be_net_reponses_opp((select id from be_net_opportunites limit 1));
select be_net_espace_reponse((select id from be_net_reponses limit 1)) is not null as espace_ok;
select titre, membres from be_net_mes_espaces();
insert into be_net_messages (espace_id, texte) select id, 'Bonjour, rendez-vous à 14 h.' from be_net_espaces;
insert into be_net_messages (espace_id, texte, lien) select id, 'doc', 'http://x' from be_net_espaces;  -- refus lien
select set_config('request.uid', :'C', false);
select texte from be_net_messages;
select statut, sens, autre_nom from be_net_mes_relations();
select titre, statut from be_net_mes_reponses();
select type, titre from be_net_alertes order by id;
-- 7 contacter le mineur : refus
insert into be_net_relations (destinataire_id, message) values (:'D', 'Bonjour, je voudrais vous parler.');
-- 8 recommandation
insert into be_net_recos (cible_id, texte, contexte) values (:'B', 'Club très bien organisé, accueil parfait pour la mission.', 'Derby janvier');
select set_config('request.uid', :'B', false);
update be_net_recos set statut = 'publiee', texte = 'modifié' ;
select statut, texte from be_net_recos;
-- C ne peut pas recommander D (pas relié)
select set_config('request.uid', :'C', false);
insert into be_net_recos (cible_id, texte) values (:'D', 'Un texte de recommandation assez long pour passer.');
-- 9 admin et espace privé
select set_config('request.uid', :'A', false), set_config('request.admin', '1', false);
select count(*) as admin_lit_avant from be_net_messages;
select set_config('request.uid', :'C', false), set_config('request.admin', '', false);
insert into be_net_signalements (cible_type, cible_id, motif) select 'message', id, 'test signalement' from be_net_messages limit 1;
select set_config('request.uid', :'A', false), set_config('request.admin', '1', false);
select count(*) as admin_lit_apres from be_net_messages;
-- 10 registre
select set_config('request.uid', :'B', false), set_config('request.admin', '', false);
update be_net_relations set resultat = 'mission', valeur = 150, resultat_note = 'Mission réalisée', intermediation_id = gen_random_uuid();
select resultat, valeur, intermediation_id from be_net_relations;
select set_config('request.uid', :'A', false), set_config('request.admin', '1', false);
select be_net_vers_registre((select id from be_net_relations limit 1)) is not null as reg;
select ref, origine, partie_a, partie_b, etat, montant_genere from be_intermediations;
select be_net_chiffres();
select be_net_menage();
-- 11 décliné : message neutre
select set_config('request.uid', :'B', false), set_config('request.admin', '', false);
update be_net_reponses set statut = 'declinee', message = 'piraté';
select set_config('request.uid', :'C', false);
select message, statut from be_net_reponses;
select titre from be_net_alertes order by id desc limit 1;
-- anon ne lit rien
reset role; set role anon;
select count(*) from be_net_profils;
