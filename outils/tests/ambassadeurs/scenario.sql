-- Scénario du programme Ambassadeur BE+ (voir LISEZMOI.md). Les erreurs « ATTENDU » sont les garde-fous.
\set ON_ERROR_STOP 0
set role authenticated;
-- c = ambassadeur, d = filleul, e = autre membre
set request.uid = '00000000-0000-0000-0000-00000000000c';
select 'ATTENDU erreur mineur' t; select public.amb_activer('Camille Durand', 'Cherbourg', null, null, false);
select code like 'CAMILLE-%' as code_ok, statut from public.amb_activer('Camille Durand', 'Cherbourg', '@camille', 'J''aime mon club', true);
select 'ATTENDU erreur note_admin' t; select note_admin from public.ambassadeurs;
select 'ATTENDU erreur ecriture directe' t; update public.ambassadeurs set palier_force = 'or';
select public.amb_rattacher((select code from public.ambassadeurs limit 1)) as soi;
set request.uid = '00000000-0000-0000-0000-00000000000d';
select public.amb_rattacher('INCONNU-123') as inconnu;
select public.amb_rattacher((select code from public.amb_admin_liste() limit 1)) as liste_refusee;
reset role; select code as c_code from public.ambassadeurs \gset
set role authenticated; set request.uid = '00000000-0000-0000-0000-00000000000d';
select public.amb_rattacher(lower(:'c_code'), 'qr') as rattache;
select public.amb_rattacher(:'c_code') as deja;
select count(*) as d_voit_ambassadeurs from public.ambassadeurs;
-- Paiements (écrits par le webhook, clé service)
reset role;
insert into public.abonnements (user_id, email, formule, montant) values ('00000000-0000-0000-0000-00000000000d', 'd@x', 'casab', 9.90);
insert into public.commandes (user_id, montant) values ('00000000-0000-0000-0000-00000000000d', 45);
insert into public.commandes (user_id, montant) values ('00000000-0000-0000-0000-00000000000e', 45);  -- e n'est pas filleul : rien
select origine, libelle, montant_vente, taux, commission, statut from public.ambassadeur_commissions order by id;
update public.commandes set statut = 'remboursee' where montant = 45 and user_id = '00000000-0000-0000-0000-00000000000d';
select origine, statut, note from public.ambassadeur_commissions order by id;
set role authenticated; set request.uid = '00000000-0000-0000-0000-00000000000c';
select public.amb_tableau();
select 'ATTENDU erreur filleul_id' t; select filleul_id from public.ambassadeur_commissions;
select 'ATTENDU erreur validation par ambassadeur' t; update public.ambassadeur_commissions set statut = 'validee' returning id;
-- Avantages
set request.admin = '1';
insert into public.ambassadeur_avantages (titre, portee, ville, places) values ('Match à Cherbourg', 'ville', 'Cherbourg', 1), ('Finale nationale', 'national', null, null), ('Loge Or', 'national', null, null);
update public.ambassadeur_avantages set palier_min = 'or' where titre = 'Loge Or';
update public.ambassadeur_avantages set portee='ville', ville='Caen' where titre = 'Finale nationale';
select count(*) as admin_liste from public.amb_admin_liste();
set request.admin = '';
select count(*) as c_voit_avantages from public.ambassadeur_avantages;
select public.amb_demander((select id from public.ambassadeur_avantages where titre = 'Match à Cherbourg'));
select 'ATTENDU erreur ville' t; select public.amb_demander((select id from public.ambassadeur_avantages where titre = 'Finale nationale'));
select 'ATTENDU erreur palier' t; select public.amb_demander((select id from public.ambassadeur_avantages where titre = 'Loge Or'));
set request.uid = '00000000-0000-0000-0000-00000000000e';
select count(*) as e_voit_avantages from public.ambassadeur_avantages;
select 'ATTENDU erreur non ambassadeur' t; select public.amb_demander((select id from public.ambassadeur_avantages limit 1));
select 'ATTENDU erreur admin liste' t; select * from public.amb_admin_liste();
set request.uid = '00000000-0000-0000-0000-00000000000c';
select public.amb_statut('pause'); select statut from public.ambassadeurs;
