# Espace partenaires (placement de produits, offres, cadeaux)

Chaque partenaire de Casa Besports peut proposer lui-même ses fiches depuis le site. Rien n'est publié sans votre accord.

## 1. Une seule fois : installer la base

1. Ouvrez Supabase › **SQL Editor** › **New query**.
2. Collez tout le fichier `supabase/partenaires-redaction.sql`, puis cliquez **Run** (« Success » s'affiche).

Ce même fichier permet aussi aux rédacteurs d'envoyer leurs photos d'articles (voir `docs/ARTICLES-PHOTOS.md`).

## 2. Donner l'accès à un partenaire

1. Espace admin › **Partenaires** › « Accès à l'espace partenaire ».
2. Tapez l'adresse e-mail du commerçant, choisissez son partenaire dans la liste (la liste vient de Contenus du site › Partenaires), puis **Donner l'accès**.
3. Dites au partenaire de créer son compte (ou de se connecter) avec **exactement cette adresse**, puis d'ouvrir **Espace partenaires** en bas de n'importe quelle page (ou « Vous êtes ce partenaire ? Votre espace » sur sa fiche).

Un commerçant sans accès peut aussi faire une demande depuis l'espace : elle arrive dans la Messagerie (source « Accès partenaire »).

## 3. Ce que le partenaire peut proposer

| Type | Où ça apparaît une fois publié |
|---|---|
| Produit à mettre en avant | Sa fiche, page Partenaires (« Produits et offres ») |
| Offre pour les abonnés BE+ | Sa fiche, page Partenaires |
| Cadeau de fidélité (Jeux) | Jeux › Mes cartes, dans la liste des cadeaux à 10 000 points |

Chaque fiche : titre, description, prix ou valeur, lien vers sa boutique (https), dates de début et de fin (facultatives), photo.
Toute modification par le partenaire repasse « À valider ».

## 4. Valider

Espace admin › **Partenaires** › « À valider » : **Publier**, **Refuser avec un message** (le partenaire le lit dans son espace), **Retirer du site** ou **Supprimer**.
Le chiffre à côté de « Partenaires » dans le menu de l'admin = fiches en attente.

## Sécurité

Les droits sont vérifiés par Supabase : un partenaire ne voit et ne modifie que ses propres fiches, ne peut pas se publier lui-même, et ses photos vont dans `site/partenaires/<son identifiant>/`.
