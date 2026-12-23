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

## Boutons d'action (Commander, Réserver, Appeler, Demander un devis, Postuler, Prendre rendez-vous…)

Chaque fiche peut porter **jusqu'à 3 boutons**. Le premier est mis en avant (bleu nuit et or).

- Le partenaire choisit son **activité** (commerce, bar-restaurant, artisan, industrie, services, santé-bien-être, transport, micro-entreprise, association) : 3 boutons conseillés lui sont proposés, il peut en choisir d'autres.
- Chaque bouton mène au choix vers : un **lien internet** (https), un **téléphone**, un **e-mail**, **WhatsApp**, une **adresse** (itinéraire) ou un **Formulaire BE+**.
- Formulaire BE+ : la personne remplit une courte demande (date, heure, nombre de personnes, commande, projet, poste visé… selon le bouton) avec son nom et un téléphone ou un e-mail, et accepte la transmission de ses coordonnées. La demande arrive dans l'espace du partenaire, onglet **« Mes demandes »**, et une copie arrive dans la **Messagerie** de l'administrateur. L'administrateur les voit aussi toutes dans Espace partenaires › « Demandes des clients ».
- Les boutons font partie de la fiche : **relus par l'administrateur** avant publication ; modifier un bouton d'une fiche en ligne la renvoie « à valider ».
- **Bilan du mois** : les clics sur chaque bouton et les demandes reçues sont comptés (sans donnée personnelle) et affichés dans « Vos boutons d'action ».

### Une étape à faire une seule fois

Supabase › SQL Editor › New query › coller le contenu de `supabase/partenaires-actions.sql` › Run (après `espace-partenaires.sql` ; `bilans-partenaires.sql` conseillé avant). Aucune fonction à redéployer.
Tant que ce fichier n'est pas lancé : les fiches s'enregistrent sans leurs boutons (le partenaire est prévenu) et rien ne casse.

## Prévenir les abonnés quand une fiche est publiée

Quand vous cliquez « ✓ Publier » sur une fiche, le site prévient automatiquement les abonnés :

- **une notification** sur leur téléphone et leur ordinateur (s’ils ont activé les notifications) ;
- **une petite fenêtre** sur leur page d’accueil, affichée une seule fois par offre (bouton « Découvrir » ou « Plus tard »).

Juste au-dessus du bouton « Publier », la case « 🔔 À la publication, prévenir » propose :

1. **Les abonnés des clubs soutenus par ce partenaire** (choix par défaut) : les personnes qui suivent un de ses clubs, ou qui en ont fait un favori, et les membres validés du Vestiaire de ces clubs. Les clubs se cochent dans Contenus du site › Partenaires › Clubs accompagnés.
2. **Tous les abonnés**.
3. **Personne**.

Une fiche n’est annoncée qu’une seule fois, même si elle est retirée puis republiée. Pour une fiche déjà en ligne avant cette fonction, le bouton « Prévenir maintenant » apparaît sur sa carte.

### À faire une seule fois

1. Supabase › SQL Editor › New query : collez `supabase/annonces-partenaires.sql`, puis **Run**.
2. Redéployez la fonction **notifications** (Edge Functions › notifications › copier `supabase/functions/notifications/index.ts` › Deploy, « Verify JWT » toujours désactivé).

## Fiche de contact BE+ (Postuler, Prendre rendez-vous), QR code et lien

**Une étape à faire une seule fois** : lancez `supabase/fiche-contact.sql` (Supabase › SQL Editor › New query › coller › Run). Sans ce script, « Postuler » n'accepte une fiche que si le bouton est réglé sur « Formulaire BE+ ».

- **Postuler** ouvre toujours la fiche de contact BE+, même si le partenaire a mis un lien ou un e-mail sur ce bouton (son lien est proposé en bas de la fiche). **Prendre rendez-vous** l'ouvre quand le bouton est réglé sur « Formulaire BE+ ».
- La fiche rappelle le **partenaire** et le **partenariat** (titre de la fiche), puis demande : prénom, nom, téléphone portable, e-mail, commune, poste visé et lien du CV (Postuler), **jours et créneaux** pour être rappelé, **rendez-vous** en face à face ou à distance (visio ou téléphone) avec une date souhaitée.
- Elle arrive dans l'espace du partenaire, onglet **Mes demandes**. Vous la voyez aussi : **Espace partenaires › Demandes des clients** et une copie dans la **Messagerie**.
- **QR code et lien** : bouton sous chaque fiche en ligne (espace du partenaire et Espace admin › Espace partenaires). On y télécharge **l'affiche A4** à imprimer pour les panneaux en ville, le **QR code seul**, et on copie ou envoie le **lien** (WhatsApp, SMS, e-mail, Partager). Adresse : `/?contact=IDENTIFIANT&b=postuler`. La ligne « Arrivée par » de chaque demande dit si elle vient du QR code ou du lien.
- Le QR code pointe vers l'adresse du site ouvert au moment du téléchargement (aujourd'hui casabesports.pages.dev, qui restera valable après le branchement de casabesports.fr).
- **Lire la suite** sur une publication ouvre une liseuse : image en haut et texte en dessous quand le téléphone est droit, image à gauche et texte à droite quand il est couché (et sur ordinateur), boutons toujours visibles en bas.

## Notifications du partenaire (onglet « Notifications »)

Le partenaire écrit une notification (téléphone et ordinateur) aux clubs qu'il soutient et à leurs athlètes :

- **À qui** : un ou plusieurs clubs soutenus (champ *clubs* de sa fiche, Admin › Partenaires › Clubs accompagnés) : tout le club =
  membres validés du Vestiaire + appareils qui suivent le club ; et/ou des **athlètes choisis un par un** : seulement les adultes
  (joueurs de la section seniors du Vestiaire), affichés « Prénom N. ». Les jeunes ne sont jamais proposés un par un.
- **Message** : titre (70 signes), texte (200), et ce qui s'ouvre : sa fiche BE+ (`/?partenaire=<id>`), une de ses offres en ligne, ou son site.
- **Aperçu avant envoi** : la notification telle qu'elle apparaît, et « Voir les destinataires » donne le nombre d'appareils. L'envoi demande une confirmation.
- **Limites** : 3 envois par 24 heures et par partenaire. Chaque envoi apparaît dans l'historique d'Admin › Notifications (« Partenaire X → … »).

Côté serveur : fonction `notifications`, actions `partenaire-cibles` et `partenaire-message` (les clubs et les athlètes sont revérifiés
sur le serveur). **Aucun SQL en plus ; il faut seulement redéployer la fonction « notifications » (Verify JWT désactivé).**
