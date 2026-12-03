/*
 * Casa Besports — « La Bibliothèque BE+ » (menu Plus › Bibliothèque, adresse #/bibliotheque).
 * Des livres numériques (PDF ou EPUB) gratuits ou payants, autour du sport et du Cotentin.
 * Modifiable dans l'espace administrateur › Contenus du site › « Bibliothèque : livres numériques ».
 *
 * GRATUIT (acces: 'gratuit') : lisible et téléchargeable par tout le monde.
 *   « fichier » = le PDF/EPUB envoyé depuis l'admin, ou l'adresse du livre chez la source.
 *   Uniquement des livres libres de droits ou avec l'accord écrit de l'auteur / de l'éditeur :
 *   Wikisource, Gallica (BnF), Project Gutenberg, Bibliothèque numérique romande, Ebooks libres et gratuits…
 *
 * PAYANT (acces: 'payant') : deux façons de vendre, au choix.
 *   1. Vendu par Casa Besports : « prix » + « fichierPrive » (fichier envoyé depuis l'admin dans un dossier PROTÉGÉ).
 *      L'acheteur paie par carte (Stripe, comme la boutique) ; le livre s'ouvre ensuite dans « Mes livres »,
 *      sur tous ses appareils, avec son compte. Personne d'autre ne peut ouvrir le fichier.
 *   2. Vendu ailleurs : « lienAchat » (page du livre chez l'éditeur, la librairie, Amazon…).
 *   « extrait » (facultatif) : un extrait gratuit à lire avant d'acheter.
 *
 * Le livre ne s'affiche que si « droitsVerifies » est coché et « actif » n'est pas décoché.
 *
 * Modèle :
 * { id: 'mon-livre', titre: 'Titre', auteur: 'Prénom Nom', genre: 'Football', resume: 'De quoi parle le livre',
 *   pourquoi: 'Pourquoi BE+ le recommande', img: 'couverture.jpg', format: 'PDF', pages: '120', annee: '1922',
 *   acces: 'gratuit', prix: 0, fichier: 'https://…/livre.pdf', fichierPrive: '', lienAchat: '', extrait: '',
 *   source: 'Wikisource', licence: 'Domaine public', lienSource: 'https://…', droitsVerifies: true, actif: true }
 */
window.CASA_BIBLIOTHEQUE = [
];
