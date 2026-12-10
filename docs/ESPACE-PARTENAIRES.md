# Espace partenaires

Chaque partenaire (Le Narval, Driver50, OlistO…) a son propre espace sur le site pour présenter ses **produits**, ses **offres**, ses **cartes cadeaux** et ses **événements** aux abonnés BE+.
Rien n'est publié sans votre validation, et chaque partenaire ne voit que ses propres fiches (contrôle fait par Supabase, pas seulement par le site).

## 1. Une étape à faire une seule fois (2 minutes)

1. Ouvrez **supabase.com**, connectez-vous et ouvrez le projet Casa Besports.
2. Menu de gauche : **SQL Editor**, puis **New query**.
3. Sur GitHub, ouvrez le fichier `supabase/espace-partenaires.sql`, cliquez l'icône **Copy raw file**, puis collez tout dans Supabase.
4. Cliquez **Run**. Le message « Success. No rows returned » s'affiche : c'est bon.

Le script peut être relancé sans risque.

## 2. Donner l'accès à un partenaire

1. La personne (par exemple Axel pour Le Narval) **crée son compte** sur le site, avec le bouton « Se connecter ».
2. Vous ouvrez **Espace admin › Espace partenaires › Accès des partenaires**.
3. Choisissez le **partenaire** dans la liste (elle vient de Contenus du site › Partenaires).
4. Tapez le **nom, l'e-mail ou le téléphone** de la personne, touchez son compte, puis **Donner l'accès**.

Plusieurs personnes peuvent gérer le même partenaire. « Retirer l'accès » coupe l'accès sans effacer les fiches.

Un partenaire qui n'a pas encore d'accès peut le demander depuis son espace : la demande arrive dans votre **Messagerie**.

## 3. Ce que fait le partenaire

- Il ouvre son espace depuis **Mon espace › Mon espace partenaire**, depuis le bouton « Mon espace partenaire » en bas de la page Partenaires, ou à l'adresse `…/#/espace-partenaire`.
- **＋ Nouvelle fiche** : type (produit, offre, carte cadeau, événement), titre, photo, description, prix, avantage abonnés BE+, lien vers son site, dates de début et de fin. Un aperçu montre la fiche telle qu'elle apparaîtra.
- **Envoyer à valider** : vous recevez un message dans la Messagerie et la fiche apparaît dans **Espace admin › Espace partenaires › À valider**.
- Il voit ses chiffres : fiches en ligne, à valider, vues et clics vers son lien.

## 4. Ce que vous faites

Dans **Espace admin › Espace partenaires** :

- **✓ Publier** : la fiche s'affiche sur la page Partenaires (« Chez nos partenaires ») et sur la fiche du partenaire.
- **À corriger** : écrivez d'abord dans la case ce qu'il faut changer ; le partenaire lit votre note dans son espace.
- **Retirer du site** : la fiche n'est plus affichée.

Si le partenaire modifie une fiche déjà publiée, elle repasse automatiquement « À valider ».
Les fiches avec une date de fin disparaissent toutes seules après cette date.

## 5. Cartes cadeaux et points BE+

Le type **Carte cadeau** porte une valeur en euros et un nombre de points proposé par le partenaire.
Ces fiches publiées sont lisibles par le reste du site (`CasaEspacePartenaire.enLigne()`, fonction Supabase `placements_en_ligne`) pour le catalogue des récompenses par points.

## Fichiers

- `supabase/espace-partenaires.sql` : tables, droits, photos (dossier `partenaires-espace/<partenaire>/` du stockage « site »).
- `js/espace-partenaire.js` : l'espace du partenaire et l'onglet de l'administrateur.
- `js/admin.js` : onglet « Espace partenaires ». `js/app.js` et `index.html` : affichage sur la page Partenaires, la fiche partenaire et Mon espace.
