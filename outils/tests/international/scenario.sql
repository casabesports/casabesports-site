\set ON_ERROR_STOP 0
\set A '00000000-0000-0000-0000-00000000000a'
\set B '00000000-0000-0000-0000-00000000000b'
\set C '00000000-0000-0000-0000-00000000000c'
\set D '00000000-0000-0000-0000-00000000000d'
set role authenticated;
-- B = club anglais, C = agent licencié, D = curieux non validé
select set_config('request.uid', :'B', false), set_config('request.admin', '', false);
insert into be_intl_membres (nom, organisation, type, pays, statut, licence_verifiee) values ('John B', 'Club B', 'club', 'England', 'actif', true);
select statut, licence_verifiee from be_intl_membres;  -- attendu demande f
select set_config('request.uid', :'C', false);
insert into be_intl_membres (nom, organisation, type, pays, licence_type, licence_numero, licence_autorite) values ('Ana C', 'C Agency', 'agent', 'Portugal', 'fifa', '202312-1234', 'FIFA');
select set_config('request.uid', :'D', false);
insert into be_intl_membres (nom, organisation, pays) values ('Dan D', 'D Ltd', 'Belgium');
-- 1 module en projet + non validé : refus
select set_config('request.uid', :'B', false);
insert into be_intl_dossiers (sujet_nom) values ('Player X');  -- attendu : refus
select be_intl_ok() as b_ok_avant;  -- f
-- 2 admin valide B et C, ouvre en expérimentation
select set_config('request.uid', :'A', false), set_config('request.admin', '1', false);
update be_intl_membres set statut = 'actif' where user_id in (:'B', :'C');
update be_intl_membres set licence_verifiee = true where user_id = :'C';
update be_modules set etat = 'experimentation' where id = 'international';
select count(*) as demandes from be_intl_admin_membres() where statut = 'demande';  -- 1
-- 3 B ouvre un dossier
select set_config('request.uid', :'B', false), set_config('request.admin', '', false);
select be_intl_ok() as b_ok;  -- t
insert into be_intl_dossiers (sujet_nom, sujet_naissance, club_origine, pays_origine, club_cible, pays_cible, montant_transfert, validation_juridique)
  values ('Player X', '2000-05-01', 'SM Caen', 'France', 'Club B', 'England', 1500000, true) returning ref, etape, mineur, validation_juridique;  -- validation forcée à f
select role from be_intl_participants;  -- proprietaire
select organisation, licence_verifiee from be_intl_annuaire();  -- B et C seulement
-- 4 D (non validé) ne voit rien
select set_config('request.uid', :'D', false);
select count(*) as d_voit from be_intl_dossiers;  -- 0
select * from be_intl_annuaire();  -- refus
-- 5 C ne voit pas tant qu'il n'est pas invité
select set_config('request.uid', :'C', false);
select count(*) as c_avant from be_intl_dossiers;  -- 0
select set_config('request.uid', :'B', false);
insert into be_intl_participants (dossier_id, user_id, role, ecriture) select id, :'D', 'observateur', false from be_intl_dossiers;  -- refus (D non validé)
insert into be_intl_participants (dossier_id, user_id, role, ecriture) select id, :'C', 'agent', true from be_intl_dossiers;
select set_config('request.uid', :'C', false);
select count(*) as c_apres from be_intl_dossiers;  -- 1
select organisation, role from be_intl_participants_de((select id from be_intl_dossiers limit 1));
-- 6 étapes + commissions
update be_intl_dossiers set etape = 'negociation';
insert into be_intl_paiements (dossier_id, nature, debiteur, creancier, montant) select id, 'commission_agent', 'Club B', 'C Agency', 100000 from be_intl_dossiers;  -- refus : licence non renseignée
update be_intl_dossiers set agent_nom = 'Ana C', agent_licence = '202312-1234', agent_autorite = 'FIFA', agent_partie = 'club_acheteur';
insert into be_intl_paiements (dossier_id, nature, debiteur, creancier, montant, echeance) select id, 'commission_agent', 'Club B', 'C Agency', 100000, current_date - 3 from be_intl_dossiers;
insert into be_intl_paiements (dossier_id, nature, debiteur, creancier, montant) select id, 'frais_be', 'Club B', 'Casa Besports', 5000 from be_intl_dossiers;  -- refus : pas de validation juridique
insert into be_intl_paiements (dossier_id, nature, debiteur, creancier, montant, statut) select id, 'indemnite_transfert', 'Club B', 'SM Caen', 1500000, 'paye' from be_intl_dossiers returning montant_paye, paye_le is not null as date_ok;
select be_intl_retards() as passes_en_retard;  -- 1
select nature, statut from be_intl_paiements order by nature;
select type, texte from be_intl_evenements order by cree_le;
-- 7 mineur
select set_config('request.uid', :'B', false);
insert into be_intl_dossiers (sujet_nom, sujet_naissance, pays_origine, pays_cible, etape) values ('Young Y', current_date - interval '16 years', 'France', 'England', 'mandat');  -- refus : accord parental
insert into be_intl_dossiers (sujet_nom, sujet_naissance, pays_origine, pays_cible, etape, conformite) values ('Young Y', current_date - interval '16 years', 'France', 'England', 'mandat', '{"accord_parental": true}') returning mineur;
update be_intl_dossiers set etape = 'signature' where sujet_nom = 'Young Y';  -- refus : art. 19
update be_intl_dossiers set agent_nom = 'Ana C', agent_licence = 'X' where sujet_nom = 'Young Y';
insert into be_intl_paiements (dossier_id, nature, debiteur, creancier, montant) select id, 'commission_agent', 'Club B', 'C Agency', 1000 from be_intl_dossiers where sujet_nom = 'Young Y';  -- refus : mineur
-- 8 admin : validation juridique + registre
select set_config('request.uid', :'A', false), set_config('request.admin', '1', false);
update be_intl_dossiers set validation_juridique = true where sujet_nom = 'Player X';
select set_config('request.uid', :'C', false), set_config('request.admin', '', false);
insert into be_intl_paiements (dossier_id, nature, debiteur, creancier, montant) select id, 'frais_be', 'Club B', 'Casa Besports', 5000 from be_intl_dossiers where sujet_nom = 'Player X' returning nature;  -- accepté
select set_config('request.uid', :'A', false), set_config('request.admin', '1', false);
select be_intl_vers_registre(id) is not null as registre from be_intl_dossiers where sujet_nom = 'Player X';
select etat, reglementee, validation_juridique, territoire from be_intermediations;
select be_intl_chiffres();
-- 9 suspension : C perd l'accès
update be_intl_membres set statut = 'suspendu' where user_id = :'C';
select set_config('request.uid', :'C', false), set_config('request.admin', '', false);
select count(*) as c_suspendu from be_intl_dossiers;  -- 0
-- 10 anonyme
reset role; set role anon;
select count(*) from be_intl_dossiers;  -- refus
-- 11 habilitations
reset role; set role authenticated;
select set_config('request.uid', :'A', false), set_config('request.admin', '1', false);
select be_intl_admin_donner('scout@x', 'Scout E Ltd', 'Spain', 'agent', 'perso', '{annuaire}') is not null as donne;
select compte, habilitations, statut from be_intl_membres where user_id = '00000000-0000-0000-0000-00000000000e';
select set_config('request.uid', '00000000-0000-0000-0000-00000000000e', false), set_config('request.admin', '', false);
select count(*) > 0 as e_annuaire from be_intl_annuaire();
insert into be_intl_dossiers (sujet_nom) values ('Player Z');  -- refus : pas l'habilitation dossiers
update be_intl_membres set habilitations = '{dossiers,annuaire,paiements,inviter}' where user_id = '00000000-0000-0000-0000-00000000000e';
select habilitations from be_intl_membres where user_id = '00000000-0000-0000-0000-00000000000e';  -- inchangé {annuaire}
select set_config('request.uid', :'A', false), set_config('request.admin', '1', false);
update be_intl_membres set acces_expire = current_date - 1 where user_id = '00000000-0000-0000-0000-00000000000e';
select set_config('request.uid', '00000000-0000-0000-0000-00000000000e', false), set_config('request.admin', '', false);
select be_intl_ok() as e_expire;  -- f
