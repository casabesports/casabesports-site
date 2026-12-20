# La Bibliothèque BE+ : livres numériques gratuits ou payants

Menu **Plus › Bibliothèque** (adresse `#/bibliotheque`, ou `/bibliotheque`).
Les livres se gèrent dans l'espace administrateur : **Contenus du site › Bibliothèque : livres numériques**.

## Ce que voit le visiteur

- Une étagère de couvertures, avec un filtre **Tout / Gratuits / À acheter / Mes livres** (et par genre s'il y en a plusieurs).
- En touchant un livre : sa fiche (résumé, pourquoi BE+ le recommande, format, pages) et les boutons :
  - **Gratuit** : « Lire » et « Télécharger gratuitement », pour tout le monde, sans compte.
  - **Payant, vendu par Casa Besports** : « Acheter · 4,90 € » → paiement par carte (Stripe, comme la boutique).
    Le livre arrive ensuite dans **Mes livres**, sur tous les appareils où la personne est connectée.
    Une fois acheté, la fiche montre **« Lire »** (ouvre le livre dans un nouvel onglet) et **« Télécharger »**
    (enregistre le PDF ou l'EPUB sur l'appareil : Téléchargements sur ordinateur et Android, app Fichiers sur iPhone),
    autant de fois que voulu, sur chaque appareil connecté au compte. Le lien vers le fichier protégé est personnel et valable 1 heure.
  - **Payant, vendu ailleurs** : « Acheter chez l'éditeur » ouvre la page de l'éditeur ou de la librairie.
- Sans couverture, une couverture BE+ (bleu nuit et or, titre en League Spartan) est créée toute seule.

## Ajouter un livre (admin)

1. **Contenus du site › Bibliothèque : livres numériques › + Ajouter**.
2. Titre, auteur, genre (ex. Football, Récit, Entraînement), résumé, couverture (image verticale).
3. **Accès** :
   - *Gratuit* : « Envoyer le livre » (PDF ou EPUB, 50 Mo maximum) ou collez l'adresse du livre chez la source.
   - *Payant* : le **prix** (ex. 4.90), puis « Envoyer le fichier protégé ». Ce fichier n'a pas d'adresse publique :
     seuls les acheteurs (et l'administrateur) peuvent l'ouvrir. Ou bien collez simplement un **lien d'achat** externe.
4. Cochez **Droits vérifiés** (sans cette case, le livre reste caché), puis **Enregistrer et publier**.

« Aperçu sur le site » montre le livre même s'il manque quelque chose, avec la raison écrite en jaune.

**Ne changez plus l'identifiant d'un livre déjà vendu** : les acheteurs le retrouvent grâce à lui.

### Droits

- Gratuits : uniquement des livres libres de droits (domaine public : Wikisource, Gallica de la BnF, Project Gutenberg,
  Bibliothèque numérique romande, Ebooks libres et gratuits…) ou avec l'accord écrit de l'auteur ou de l'éditeur.
- Payants : vos propres livres, ou ceux d'un auteur ou d'un éditeur qui vous a donné son accord écrit pour la vente.

## Mise en place des ventes (une seule fois)

Les livres gratuits avec une adresse collée marchent tout de suite. Pour **envoyer des fichiers** et **vendre** :

1. **Supabase › SQL Editor › New query** : collez le contenu de `supabase/bibliotheque.sql`, puis **Run**.
   (Il autorise les PDF/EPUB, crée le dossier protégé « bibliotheque » et la table des achats.)
2. **Supabase › Edge Functions** : redéployez **paiement** puis **stripe-webhook** avec le code à jour
   (`supabase/functions/paiement/index.ts` et `supabase/functions/stripe-webhook/index.ts`), comme dans `docs/PAIEMENTS.md`.
   Rien à changer chez Stripe : le webhook existant reçoit déjà les paiements.
3. Test : un livre payant à 1 €, achetez-le avec la carte de test Stripe `4242 4242 4242 4242`. Après le paiement,
   la page Bibliothèque s'ouvre sur « Mes livres » et le bouton « Lire » ouvre le livre.

Chaque vente arrive dans la **Messagerie** de l'espace admin (« Livre vendu »). La liste complète des achats est
dans Supabase › Table Editor › `livres_achetes`.

## Comment c'est protégé

- Le prix n'est jamais pris dans le navigateur : la fonction `paiement` relit le livre (version publiée dans l'admin).
- Il faut être connecté avec une adresse e-mail confirmée pour acheter (l'achat est rangé dans le compte).
- L'achat est enregistré uniquement par `stripe-webhook`, après la confirmation de Stripe.
- Le fichier payant est dans un dossier privé : Supabase ne donne un lien (valable 1 heure) qu'à l'acheteur du livre
  et à l'administrateur.
- On ne peut pas acheter deux fois le même livre.
