# Les Marées d’or : la soirée des trophées du sport local

Page du site et de l’appli : **Plus › Les Marées d’or** (adresse `/trophees` ou `#/trophees`).
Contenu : `contenus/trophees.js`, modifiable dans **Espace admin › Contenus du site › Les Marées d’or (trophées)**.

## Pourquoi « Les Marées d’or » et pas « Ballon d’or »

« Ballon d’Or » est une marque déposée (France Football). Pour un événement public avec partenaires et billetterie,
il vaut mieux un nom à soi. « Les Marées d’or » reprend la signature Marée de BE+. Le nom se change dans le champ `nom`.

## Rubrique privée tant que vous ne la publiez pas

- Par défaut (`public: false`), la rubrique est **grisée** dans le menu Plus : les visiteurs voient « Bientôt » et rien d’autre.
- L’administrateur connecté voit toute la page, avec un bandeau « Rubrique privée » et un bouton **Rendre la rubrique publique**.
- On peut aussi cocher la case `public` dans **Espace admin › Contenus du site › Les Marées d’or**. Décocher la remet en privé.

## Le concept en bref

- **Une soirée de 1 h 30** (19 h 00 à 20 h 30, accueil compris) et **7 trophées**, chacun mettant en scène un produit du partenaire :
  - **La Marée d’or** (sportif ou sportive de l’année) : gare maritime, image = yacht de luxe CMN ;
  - **La Boussole** (entraîneur) : montre MHP Horlogerie ;
  - **Le Phare** (bénévole ou dirigeant·e) : produit BMW (maquette de collection) ;
  - **La Rade** (équipe ou club) : industrie du territoire, produit de luxe local à choisir ;
  - **Le Parapluie** (fair-play) : un parapluie des Parapluies de Cherbourg ;
  - **Le Trophée BE+** (révélation, moins de 21 ans) : griffon mi-lion mi-aigle en fils d’or ;
  - **Le Redoutable** (exploit de l’année, 100 % public) : produit de prestige de la Cité de la Mer (maquette du sous-marin).
- Les images sont des dessins provisoires (aucune photo officielle de ces produits n’est libre de droits) : les remplacer par la photo fournie par chaque partenaire, avec son accord.
- Les noms des partenaires restent vides (« à confirmer ») jusqu’à leur accord écrit : champ `partenaire` de chaque trophée.
- **Votes** : un jury de 7 personnes (rôles proposés, noms à remplir), le public (un vote par prix et par compte),
  et pour la Marée d’or le vote des pairs (un bulletin par club). Les partenaires ne votent pas et ne siègent pas au jury.
- **Barèmes** (note finale sur 100) :
  - Boussole et Phare : 70 % jury, 30 % public ;
  - Rade : 60 % jury, 40 % public ;
  - Marée d’or et Trophée BE+ : 50 % jury, 30 % public, 20 % pairs ;
  - Parapluie : 60 % jury, 40 % public ;
  - Redoutable : 100 % public.
- **Trophées réalistes et réalisables** : chaque fiche indique forme, socle, taille, poids et fabrication
  (ex. Marée d’or en bronze doré sur granit de Flamanville, 38 cm). Dessins : `assets/trophees/maree-or.svg`,
  `boussole-horloge.svg`, `phare-lumiere.svg`, `rade-port.svg`.
- **Changer une image** : Espace admin › Les Marées d’or › trophée › champ `img` › « Choisir une image » (photo, rendu 3D…).
  Les anciens dessins restent dans `assets/trophees/`.
- **Qui remet quoi à qui** : le représentant du partenaire remet son trophée ; la case « nom » reste vide jusqu’à son accord.
- **Lieu** : théâtre à l’italienne de Cherbourg (géré par le Trident, scène nationale) ; date, jauge et technique à confirmer.

## Les étapes (champ `phase`)

| Phase | Ce que voit le public |
|---|---|
| `preparation` | Le concept, les prix, les barèmes, les trophées |
| `propositions` | Idem + appel à proposer des noms (formulaire de contact) |
| `vote` | Boutons « Voter » sur chaque nommé(e) (sauf la Marée d’or) |
| `jury` | Vote fermé, délibération |
| `ceremonie` | Seul le vote de la Marée d’or est ouvert (QR code à l’écran vers `/trophees`) |
| `palmares` | Les lauréat(e)s s’affichent (champ `laureat` de chaque prix) |

## Une seule fois : brancher le vote

1. Ouvrir Supabase › **SQL Editor** › **New query**.
2. Coller tout le fichier `supabase/trophees.sql`, puis **Run**. « Success » doit s’afficher.

Personne ne voit les votes des autres. L’administrateur, connecté, voit en bas de la page un bloc **Coulisses** :
le nombre de votes, la part du public, les notes du jury et des pairs (à saisir dans l’admin, fiche de chaque nommé(e),
champs `jury` et `pairs` sur 100) et la note finale calculée avec le barème.

## Règles à respecter

- Publier un(e) nommé(e) seulement avec son accord (et celui des parents pour un(e) mineur(e)).
- Remplir `laureat` seulement le soir de la cérémonie, en passant la phase à `palmares`.
- Ne pas inscrire le nom d’un remettant avant son accord.
