/*
 * Casa Besports — les cadeaux BE+ des jeux (rubrique Jeux › onglet « Cadeaux », #/jeux).
 * Chaque point gagné au quiz du bus et à Devine le joueur compte. À 10 000 points, l'abonné choisit un cadeau ici :
 * carte cadeau chez un partenaire, offre commerciale, bon chez un commerçant, avantage BE+.
 *
 * titre : nom du cadeau · type : carte-cadeau, offre, commercant ou be-plus · partenaire : nom du partenaire ou du commerçant
 * valeur : ce que vaut le cadeau (« 20 € », « -15 % »…) · description · conditions : validité, magasin, comment l'utiliser
 * img : image ou logo · cout : points demandés (10 000 par défaut) · stock : nombre de cadeaux disponibles (0 = sans limite)
 * actif : true pour le proposer (seulement quand le partenaire a donné son accord écrit)
 * Les exemples ci-dessous sont vides et cachés : remplacez-les par les vrais cadeaux convenus avec vos partenaires.
 * Modifiable depuis l’espace administrateur (Contenus du site › « Jeux : cadeaux BE+ »). Une version modifiée en ligne passe avant ce fichier.
 * Mise en place : docs/CADEAUX-BE.md (supabase/recompenses.sql).
 */
window.CASA_RECOMPENSES = [
  { "id": "carte-cadeau-partenaire", "titre": "Carte cadeau chez un partenaire", "type": "carte-cadeau", "partenaire": "", "valeur": "", "description": "À compléter : le partenaire, le montant et la façon de l’utiliser.", "conditions": "", "img": "", "cout": 10000, "stock": 0, "actif": false },
  { "id": "offre-commerciale", "titre": "Offre commerciale d’un partenaire", "type": "offre", "partenaire": "", "valeur": "", "description": "À compléter : l’avantage offert (réduction, service offert…).", "conditions": "", "img": "", "cout": 10000, "stock": 0, "actif": false },
  { "id": "bon-commercant", "titre": "Bon chez un commerçant du Cotentin", "type": "commercant", "partenaire": "", "valeur": "", "description": "À compléter : le commerçant et ce que le bon permet d’avoir.", "conditions": "", "img": "", "cout": 10000, "stock": 0, "actif": false }
];
