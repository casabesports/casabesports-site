/*
 * Casa Besports — les cadeaux de fidélité des Jeux (rubrique Jeux › Mes cartes).
 * Tous les 10 000 points gagnés aux jeux (quiz du bus, La Grille BE+), l'abonné choisit un cadeau dans cette liste.
 * Sa demande arrive dans Espace admin › Messagerie (source « Cadeau fidélité BE+ ») : vous vérifiez, puis vous lui
 * remettez son cadeau (code de carte cadeau, mois offert dans Abonnés › Offres et postes, etc.).
 *
 * seuil : points à gagner pour un cadeau (10 000)
 * cadeaux : la liste. Pour chaque cadeau :
 *   type : « partenaire » (carte cadeau chez un partenaire), « offre » (offre Casa Besports), « boutique », « commercant »
 *   partenaire : identifiant du partenaire (voir Partenaires) ; vide = l'abonné choisit parmi les partenaires
 *   valeur : ce que vaut le cadeau (ex. « 20 € ») ; vide = « montant précisé à la validation »
 *   actif : false pour le retirer sans l'effacer
 * Les cadeaux proposés par les partenaires dans leur espace (type « Cadeau fidélité ») s'ajoutent tout seuls une fois validés.
 * Ne promettez une carte cadeau partenaire qu'avec l'accord écrit du partenaire.
 * Modifiable depuis l’espace administrateur (Contenus du site › Jeux : cadeaux de fidélité).
 */
window.CASA_CADEAUX = {
  "seuil": 10000,
  "intro": "Tous les 10 000 points gagnés aux jeux, choisissez un cadeau : une carte cadeau chez un partenaire, une offre BE+ ou un bon pour la boutique.",
  "cadeaux": [
    { "id": "carte-partenaire", "type": "partenaire", "titre": "Carte cadeau chez un partenaire", "partenaire": "", "valeur": "", "description": "À utiliser chez le commerçant partenaire de votre choix.", "img": "", "actif": true },
    { "id": "mois-be-plus", "type": "offre", "titre": "Un mois BE+ offert", "partenaire": "", "valeur": "1 mois", "description": "Un mois d’abonnement BE+ ajouté à votre compte.", "img": "", "actif": true },
    { "id": "bon-boutique", "type": "boutique", "titre": "Bon d’achat Boutique Casa Besports", "partenaire": "", "valeur": "", "description": "À utiliser sur la boutique Casa × Cherwood.", "img": "", "actif": true }
  ]
};
