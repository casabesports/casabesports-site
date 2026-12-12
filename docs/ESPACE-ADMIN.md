# Espace administrateur

Un espace visible **uniquement par vous** (l'administrateur du site) pour :

- **Contenus du site** : modifier toutes les sections (articles, Gazette, lieux, boutique, vidéos, culture, fonds de page, À propos, pages légales) et leurs images, sans passer par GitHub ;
- **Images** : envoyer vos photos (elles sont réduites automatiquement) ;
- **Messagerie** : lire toutes les demandes reçues par le site, y répondre, et recevoir les e-mails des adresses que vous ajoutez ;
- **Abonnés** : voir toutes les personnes inscrites (nom, e-mail, téléphone, abonnement, carte membre) et leur donner une étiquette de la rédaction ;
- **Équipe et accès** : décider qui a accès à l'espace rédaction, accepter ou refuser les demandes des abonnés.

## 1. Installation (une seule fois, 2 minutes)

1. Ouvrez [supabase.com](https://supabase.com) › votre projet › **SQL Editor** › **New query**.
2. Si ce n'est pas déjà fait, collez le contenu de `supabase/messages.sql`, puis **Run**.
3. Nouvelle requête : collez **tout** le contenu de `supabase/administration.sql`, puis **Run**. Le message « Success » doit s'afficher.

C'est tout. Votre adresse `kader.allou.pro@outlook.fr` y est déclarée administrateur.

## 2. Ouvrir l'espace

Connectez-vous sur le site avec cette adresse. Le bouton noir **Admin** apparaît dans l'en-tête (et « Plus › Espace administrateur », et un bloc dans Mon espace). L'adresse directe est `…/#/admin`.

Sur téléphone, le bouton de l'en-tête est masqué : passez par l'onglet **Mon espace** (bloc noir « Ouvrir l'espace administrateur ») ou par **Plus › Espace administrateur**. Ces accès n'apparaissent **que si vous êtes connecté avec l'adresse administrateur**. Sous « Bonjour … », Mon espace affiche « Connecté avec : … » : si l'adresse n'est pas la bonne, déconnectez-vous et reconnectez-vous avec la bonne. Si vous ouvrez `…/#/admin` sans être connecté, le site ouvre la fenêtre de connexion, puis l'espace administrateur s'ouvre tout seul une fois connecté.

Personne d'autre ne voit ce bouton. Et même si quelqu'un trouvait l'adresse, Supabase refuse toute lecture ou modification qui ne vient pas de votre compte (adresse e-mail confirmée).

## 3. Modifier le site

**Contenus du site** › choisissez la section › **Modifier**.

- Chaque élément (un article, un lieu, un produit…) se déplie en cliquant sur son titre. Boutons ↑ ↓ pour l'ordre, **Dupliquer**, **Supprimer**, **+ Ajouter**.
- Les champs image ont **Envoyer une photo** (depuis votre ordinateur ou téléphone), **Rogner** et **Bibliothèque** (vos photos déjà envoyées).
- **Rognage** : choisissez un format (16:9 pour les articles, 4:3, 3:2, carré, 4:5, 3:4, 9:16 ou format d'origine), faites glisser la photo, zoomez, pivotez si besoin. La photo rognée est enregistrée comme une nouvelle image : l'originale n'est jamais abîmée. Le rognage est proposé à chaque envoi de photo, et dans l'onglet **Images** (bouton « Rogner » sous chaque photo).

### Écrire un article

**Contenus du site › Articles › Modifier › + Rédiger un article**, puis choisissez un format : Article, Brève, Compte rendu de match, Portrait, Interview, Tribune / édito, Annonce / agenda ou Page blanche. Chaque format pré-remplit un plan à compléter. Vous pouvez aussi **reprendre un article de l'espace Rédaction**.

- **Publication** : *Brouillon* (invisible), *En ligne* dès l'enregistrement, ou *Programmer* une date et une heure de mise en ligne.
- **Texte** : boutons Intertitre, Citation, Liste, Paragraphe, **+ Photo dans le texte** (une ou plusieurs photos d'un coup), **Photo de la bibliothèque** et **↶ Annuler**. Sélectionnez des mots puis cliquez un bouton pour les transformer. La barre reste visible en haut pendant que vous écrivez, et la zone de texte s'agrandit toute seule.
- **Coller** : depuis Word, Google Docs ou une page web, les intertitres, citations, listes (même les puces de Word) et les photos de la page sont repris ; les photos d'une page web sont copiées sur le site quand c'est possible. Les photos de Word ne passent pas par le copier-coller : ajoutez-les avec « + Photo ». Depuis les notes du téléphone, chaque retour à la ligne devient un paragraphe. Une capture d'écran ou une photo copiée se colle directement dans le texte. Sur ordinateur, vous pouvez aussi glisser des photos dans le texte.
- **Photos dans le texte** : sous le texte, chaque photo a sa vignette, sa légende, « Plus haut / Plus bas » pour la déplacer, « Rogner », « Remplacer » et « Retirer ». Plus besoin de toucher aux adresses `![](…)`.
- **Reprendre un article de l'espace Rédaction** (« + Rédiger un article », en bas) : texte et photos sont repris. Les photos envoyées par les rédacteurs sont en ligne une fois `supabase/redaction-photos.sql` lancé.
- **Assistant** : proposer un chapeau, des titres, les points clés depuis le texte, relire.
- **Aperçu** : l'article tel qu'il apparaîtra. Version anglaise facultative en bas.
- Rien n'est en ligne avant **Enregistrer et publier**.
- **Enregistrer et publier** : c'est en ligne immédiatement, pour tous les visiteurs.
- **Version d'origine** : efface vos changements de cette section et rétablit le fichier du dépôt (`contenus/…`).

Bon à savoir :

- Ce que vous modifiez ici passe **avant** les fichiers `contenus/` du dépôt. Pour une section modifiée ici, continuez de la modifier ici.
- Exception utile : les nouveaux articles écrits par la tâche « Rédaction quotidienne » s'affichent quand même, en plus des vôtres.
- **Clubs**, **Joueurs**, **Partenaires**, **Abonnements** (prix et avantages), **Club House** (message de bienvenue, sondage de la semaine), **Règlements des sports** et **Stades** (réalité augmentée) se gèrent aussi ici (fichiers `contenus/clubs.js`, `joueurs.js`, `partenaires.js`, `abonnements.js`, `clubhouse.js`, `reglements.js`, `stades.js`).
- Les classements et résultats se saisissent dans l'onglet **Résultats**.
- **Lieux** : le champ « Photo réelle » remplace l'illustration dessinée par votre vraie photo.
- **Boutique : présentation** : le bandeau et les affiches de chaque collection (images de présentation).
- **Gazette** : « le numéro » (couverture) et « les pages » (une page par élément, champ « Modèle de page » : article, portrait, number, choc, humeur).

## 4. Accès à l'espace rédaction

L'espace rédaction n'est visible que par vous et les personnes que vous habilitez.

- Un abonné connecté voit dans **Mon espace** le bloc « Écrire pour Casa Besports » : il se présente et clique **Demander l'accès**.
- Vous recevez la demande dans **Équipe et accès** (le nombre de demandes s'affiche sur l'onglet) : **Accepter** ou **Refuser**.
- Vous pouvez aussi habiliter quelqu'un directement par son e-mail, ou lui **retirer l'accès**.
- L'accès s'applique à la prochaine connexion de la personne (ou en rechargeant la page).

## 4 bis. Abonnés et étiquettes de la rédaction

L'onglet **Abonnés** liste toutes les personnes inscrites sur le site : nom, e-mail, téléphone, date d'inscription, dernière visite, carte membre et abonnement payé (formule, statut, date de fin). Recherche par nom, e-mail, téléphone ou numéro de carte ; filtres « Abonnés payants », « Rédaction », « Demandes en attente ».

Sur chaque fiche, une rangée d'étiquettes décide de l'accès à l'espace rédaction :

| Étiquette | Ce que la personne peut faire |
|---|---|
| Aucun accès | Abonné simple, pas d'espace rédaction. |
| Rédacteur | Rédige ses articles et les soumet ; ne publie jamais seul. |
| Chef d'édition | Rédige, soumet, gère la une et La Gazette. |
| Correspondant de club | Rattaché à **un seul club** (à choisir dans la liste) : modèles guidés et fiche de son club, envoyés à la rédaction. |

L'étiquette s'applique à la prochaine connexion de la personne (ou quand elle recharge la page). Une personne inscrite **uniquement par téléphone** doit d'abord se connecter une fois avec une adresse e-mail confirmée.

### Installation (une seule fois, 1 minute)

1. Ouvrez [supabase.com](https://supabase.com) › votre projet Casa Besports › **SQL Editor** (menu de gauche) › **New query**.
2. Sur GitHub, ouvrez le fichier `supabase/abonnes.sql` du dépôt, cliquez l'icône **Copier** (deux carrés, en haut à droite du fichier).
3. Collez dans Supabase, puis cliquez **Run** (en bas à droite). Le message « Success. No rows returned » doit s'afficher.
4. Sur le site : **Admin** › onglet **Abonnés** › **Actualiser**.

Ce fichier se lance **après** `supabase/administration.sql` (déjà fait le 2026-11-11). Il peut être relancé sans risque.

### Données personnelles (RGPD)

- La liste n'est lisible **que par l'administrateur** : Supabase vérifie votre rôle à chaque lecture (fonction `liste_abonnes`). Un visiteur ou un rédacteur reçoit « Réservé à l'administrateur ».
- Le compte administrateur ne peut pas être modifié depuis le site.
- Utilisez ces coordonnées uniquement pour Casa Besports ; ne les exportez pas et ne les transmettez à personne.

## 4 quater. Outils réservés de la rédaction (Réseau, Certifications, CRM & agents, Exports)

Dans l'espace Rédaction, ces quatre outils ne sont visibles **que par vous**. Personne d'autre ne les voit, même un chef d'édition, tant que vous ne l'avez pas autorisé.

Pour autoriser quelqu'un :

1. Espace admin › **Abonnés**, retrouvez la personne.
2. Elle doit avoir l'étiquette **Rédacteur** ou **Chef d'édition**.
3. Sous « Outils réservés de la rédaction », touchez l'outil à lui ouvrir (Réseau, Certifications, CRM & agents ou Exports). Touchez-le à nouveau pour le retirer.
4. L'outil apparaît à sa prochaine ouverture du site.

Ce qui change selon l'outil :

- **Réseau** : mises en relation, annuaire des commerces et fiches clubs.
- **Certifications** : vérifier et certifier les CV. Supabase lui donne aussi le droit de lire et de décider les demandes (sinon, la liste resterait vide pour elle).
- **CRM & agents** et **Exports** : l'onglet apparaît dans sa rédaction.

### Installation (une seule fois, 1 minute)

Supabase › SQL Editor › New query, collez tout le fichier `supabase/outils-redaction.sql`, cliquez **Run**. À lancer après `administration.sql`, `abonnes.sql` et `badges.sql` (déjà faits). Tant que ce fichier n'est pas lancé, vous seul voyez ces outils et l'onglet Abonnés vous le rappelle.

## 4 ter. Rédaction : articles enregistrés en ligne et accès cloisonnés

Jusqu'ici, les articles écrits dans l'espace **Rédaction** restaient dans la page ouverte : ils disparaissaient en rechargeant. Désormais ils sont enregistrés dans Supabase, quelques secondes après chaque modification.

**Qui voit quoi** (vérifié par Supabase lui-même, pas seulement caché à l'écran) :

- **Vous (administrateur)** : vous voyez, modifiez, publiez et supprimez les articles de toute l'équipe.
- **Chef d'édition, rédacteur, correspondant de club** : chacun ne voit **que ses propres articles**. Il écrit, enregistre, envoie en relecture et supprime ses brouillons. Il ne peut **ni publier**, ni modifier un article en relecture ou publié, ni toucher à l'article d'un autre, même en bricolant la page.
- **Visiteurs** : ils lisent seulement la version en ligne des articles publiés (jamais les brouillons, notes de relecture ni l'historique).

**Supprimer** : dans **Rédaction › Articles**, bouton rouge **Supprimer** sur la ligne (ou **Supprimer ce brouillon** en bas de l'éditeur). Un premier clic demande confirmation, le second supprime. Un membre de l'équipe peut supprimer ses brouillons jamais publiés ; vous pouvez tout supprimer (un article publié est alors aussi retiré du site).

### Installation (une seule fois, 1 minute)

1. Ouvrez [supabase.com](https://supabase.com) › votre projet › **SQL Editor** › **New query**.
2. Sur GitHub, ouvrez le fichier `supabase/redaction.sql`, cliquez sur l'icône **Copier** (deux petits carrés, en haut à droite du fichier).
3. Collez dans Supabase, puis **Run**. Le message « Success. No rows returned » doit s'afficher.

Tant que ce n'est pas fait, l'espace Rédaction affiche un bandeau « Étape à faire ». Une fois lancé, il affiche « Articles enregistrés en ligne ».

## 5. Messagerie

Dès l'installation, toutes les demandes du site arrivent ici : contact, OlistO, newsletter, commandes, demandes d'accès. Filtres : Reçus, Non lus, Demandes du site, E-mails, Envoyés, Traités.

Les messages d'une même personne (même e-mail, sinon même téléphone ou même nom) sont **regroupés** en un seul fil avec vos réponses (choix « Par personne » ; « Un par un » remet la liste détaillée). Les **pièces jointes** du formulaire de contact s'ouvrent depuis le message, et « 📎 Joindre un fichier » ajoute des fichiers à vos e-mails. Mise en place : docs/DISCUSSIONS.md, partie « Nouveautés ».

**Répondre** : tant que l'envoi direct n'est pas activé, le site vous propose « ouvrir dans ma messagerie » (votre Outlook, avec le texte déjà rempli) et garde une trace de la réponse.

### Activer l'envoi direct depuis le site (gratuit, 15 minutes)

**A. Brevo (le service qui envoie les e-mails)**

1. Créez un compte gratuit sur [brevo.com](https://www.brevo.com) (300 e-mails par jour) et remplissez le profil demandé (nom de l'entreprise, adresse).
2. En haut à droite, votre nom › **Senders, Domains & Dedicated IPs** › onglet **Senders** › **Add sender**. Nom : `Casa Besports`, e-mail : `kader.allou.pro@outlook.fr`. Brevo envoie un code à 6 chiffres à cette adresse : recopiez-le.
   (Plus tard, quand le domaine sera à vous, on passera à `contact@casabesports.fr`, mieux reçu par les boîtes.)
3. Votre nom › **Security** › **Authorized IPs** : cliquez sur **Deactivate blocking**. Sinon Brevo refuse les envois venant de Supabase.
4. Votre nom › **SMTP & API** › onglet **API keys** › **Generate a new API key**, nom `site`. Copiez la clé (elle commence par `xkeysib-`). Ne l'envoyez à personne, ne la collez pas dans le site ni dans une conversation.

**B. Supabase (le serveur du site)**

5. [supabase.com/dashboard](https://supabase.com/dashboard/project/kexofvitykxrjknnlyvf/functions/secrets) › votre projet › **Edge Functions** › **Secrets**. Ajoutez :
   - `BREVO_API_KEY` = la clé copiée à l'étape 4
   - `EXPEDITEUR_EMAIL` = `kader.allou.pro@outlook.fr`
   - `EXPEDITEUR_NOM` = `Casa Besports`
   puis **Save**.
6. **Edge Functions** › **Deploy a new function** › **Via Editor**. Nom : `envoyer-email`. Effacez le code d'exemple, collez tout le contenu de [`supabase/functions/envoyer-email/index.ts`](https://github.com/casabesports/casabesports-site/blob/main/supabase/functions/envoyer-email/index.ts) (bouton « Copy raw file » sur GitHub), puis **Deploy**. Laissez « Verify JWT » activé.

**C. Essai**

7. Sur le site, Admin › Messagerie › Nouveau message, envoyez-vous un e-mail. « Message envoyé » = c'est bon.
   Si ça échoue, le site affiche maintenant la raison exacte (clé manquante, expéditeur non validé, adresse IP bloquée…).

Les mêmes secrets servent aussi aux e-mails de bienvenue des abonnés (Stripe, voir docs/PAIEMENTS.md).

### Recevoir les e-mails des adresses que vous ajoutez

Dans **Messagerie › Adresses suivies**, ajoutez les adresses (clubs, partenaires…) dont vous voulez recevoir les e-mails dans le site. Seuls leurs e-mails sont enregistrés ; les autres sont ignorés.

Cette réception a besoin d'une adresse e-mail du domaine `casabesports.fr` gérée par Brevo (par exemple `messages@reponses.casabesports.fr`), donc d'un réglage DNS chez Cloudflare, comme pour le branchement du domaine. Quand votre informaticien aura donné l'accès :

1. Enregistrements MX du sous-domaine `reponses.casabesports.fr` vers les serveurs de réception de Brevo (valeurs indiquées par Brevo, « Inbound parsing »).
2. Supabase › Secrets : `RECEPTION_CLE` = un long mot de passe inventé ; déployez la fonction `recevoir-email` (contenu de `supabase/functions/recevoir-email/index.ts`) en **désactivant « Verify JWT »**.
3. Brevo : webhook de réception vers `https://kexofvitykxrjknnlyvf.supabase.co/functions/v1/recevoir-email?cle=<RECEPTION_CLE>`.
4. Secret `REPONSE_EMAIL` = `messages@reponses.casabesports.fr` : les réponses à vos e-mails reviendront aussi dans la messagerie.

Claude peut faire ces étapes avec vous le moment venu.

## En cas de souci

- **« Une étape à faire une seule fois »** en haut de l'espace : le fichier `supabase/administration.sql` n'a pas été lancé.
- **« Votre compte n'est pas reconnu comme administrateur »** : votre adresse e-mail n'est pas confirmée, ou ce n'est pas celle déclarée dans `supabase/administration.sql`.
- Une modification ne s'affiche pas : rechargez la page (le site garde une copie pour s'afficher vite, puis se met à jour).

## Résultats et classements (onglet « Résultats »)

Les sites des fédérations (FFF, FFBB…) refusent la lecture automatique : la mise à jour automatique des scores ne peut donc presque rien récupérer. L'onglet **Résultats** de l'espace administrateur permet de tout saisir à la main :

1. **Compétitions** : choisissez la discipline, tapez le nom (ex. « Régional 2 · groupe B »), « Ajouter la compétition ».
2. **Classement** : une ligne par équipe (J, G, N, P, différence, points, forme sur 5 matchs : V, N, D). L'ordre se fait tout seul par points.
3. **Matchs** : date, heure, équipes, scores. Scores vides = match à venir ; remplis = résultat.
4. « Enregistrer et publier » : visible tout de suite dans « Le Terrain ».

Ce qui est publié ici remplace le fichier `contenus/sport.js` du dépôt (y compris ce que l'automatisation y écrit) tant que vous ne cliquez pas sur « Version d'origine ». Les équipes dont le nom correspond exactement à une fiche club sont reliées automatiquement à leur club.


## Ajouter une vidéo (page Vidéos)

Contenus du site › **Vidéos** › encadré « + Ajouter une vidéo » :

1. **Un fichier** : bouton « Envoyer un fichier vidéo » (depuis l'ordinateur ou le téléphone, .mp4, 50 Mo maximum). Il est stocké en ligne et se lit directement sur le site et dans l'application.
2. **Ou un lien** : collez un lien YouTube, Vimeo, Dailymotion (lecture directe sur le site, vignette YouTube prise automatiquement), ou Facebook, Instagram, TikTok (la vignette ouvre la vidéo dans un nouvel onglet), puis « Ajouter ce lien ».
3. La vidéo s'ajoute en tête de liste : vérifiez le titre (rempli tout seul pour YouTube et Vimeo quand c'est possible), ajoutez la rubrique si vous voulez, puis « **Enregistrer et publier** ».

Les fiches restées vides sont retirées automatiquement à la publication ; l'identifiant et la date se remplissent seuls. Vidéo plus lourde que 50 Mo : publiez-la sur YouTube (même « non répertoriée ») et collez le lien. Le stockage des fichiers vidéo utilise le même réglage que les vidéos en arrière-plan (`supabase/videos.sql`, déjà lancé).

## Mises à jour automatiques chez les visiteurs et dans l'application

Tout ce que vous publiez (retouches « ✎ Retoucher », articles, vidéos, n'importe quelle section de Contenus du site) arrive **tout seul** chez chaque visiteur et dans l'application installée des abonnés, sans qu'ils aient à recharger ou réinstaller :

- dès qu'ils reviennent sur le site ou l'appli (retour au premier plan, réseau retrouvé) ;
- sinon en moins d'une minute tant que la page est ouverte ;
- **en une seconde** pour les personnes connectées, après avoir lancé une fois `supabase/contenus-direct.sql` (Supabase › SQL Editor › New query › coller › Run).

La mise à jour attend poliment qu'une personne ait fini d'écrire dans un champ, et ne s'applique pas pendant que vous retouchez ou modifiez une section (vos changements non publiés ne sont jamais écrasés).

Une nouvelle version du site lui-même (après la fusion d'une PR) est vérifiée toutes les 5 minutes et au retour sur l'appli : elle s'installe seule au retour, ou après 2 minutes sans toucher l'écran ; sinon le bandeau « Nouvelle version disponible » propose « Mettre à jour ».

## Vidéos en arrière-plan

Sur le site, bouton « ✎ Retoucher », cliquez sur une grande image (par exemple en haut de l’accueil ou de la page Culture), puis « Envoyer une vidéo ». La vidéo remplace l’image à cet endroit : sans le son, en boucle, lancée toute seule, aussi sur iPhone. L’image reste visible le temps du chargement et pour les visiteurs qui ont demandé moins d’animations.

Conseils : fichier .mp4, moins de 15 secondes, 1080p au plus, 50 Mo maximum (idéalement moins de 10 Mo pour un chargement rapide).

À faire une seule fois avant le premier envoi : Supabase › SQL Editor › New query, collez le contenu de `supabase/videos.sql`, puis « Run ». Sans cette étape, le stockage refuse les vidéos. Vous pouvez aussi coller l’adresse d’une vidéo .mp4 déjà en ligne.

## Le podcast

Contenus du site › **Podcast** : un épisode = un titre, une phrase de présentation, le type (« Émission » pour le podcast de la rédaction, « Réaction » pour l'après-match), qui parle (Joueur, Coach, Staff ou Supporter), son nom, son club, la date (2026-11-16), la durée et le fichier audio (bouton « Envoyer un fichier audio », .mp3 ou .m4a, 50 Mo maximum). Le bouton « Écouter le podcast » de l'accueil ouvre la page « Le podcast » ; l'épisode joue dans un petit lecteur qui suit la navigation.

À faire une seule fois avant le premier envoi : Supabase › SQL Editor › New query, collez le contenu de `supabase/podcast.sql`, puis « Run ». Sans cette étape, le stockage refuse les fichiers audio. Publiez une réaction seulement avec l'accord de la personne enregistrée.

### Le livre audio de la semaine

Contenus du site › **Podcast · Livre audio de la semaine** (ou, sur la page « Le podcast », bouton administrateur « + Livre audio de la semaine »). Un livre = la semaine (le lundi, 2026-12-07), le titre, l'auteur, la voix, la durée, un résumé, « pourquoi BE+ le suggère », une image (facultatif : sinon le disque or), le fichier à écouter (.mp3), le lien de téléchargement gratuit (.zip ou page de la source), la source, la licence et la page de la source.

Droits : seulement des livres libres de droits. Domaine public (LibriVox, Littérature audio : vérifiez la licence affichée sur la page du livre) ou accord écrit de l'auteur ou de l'éditeur. Jamais un livre acheté (Audible…) ni un fichier trouvé sans licence. Cochez « Droits vérifiés » : sans cette case, le livre ne s'affiche pas.

Le livre de la semaine en cours s'affiche en grand sur la page « Le podcast » ; les anciens restent dans le filtre « Livres audio ». Un livre daté d'une semaine à venir n'apparaît qu'à partir de son lundi. Pour retirer un livre : décochez « Affiché sur le site » ou « Supprimer », puis « Enregistrer et publier ».

## Accueil épuré et couleurs des fonds

- **Mon essentiel** : un abonné connecté voit d'abord six raccourcis (mes clubs, le podcast, la Gazette, ma compo AR, mon quotidien, mon abonnement) ; la porte « passionné / pro » ne lui est plus montrée.
- **Accueil** : 5 blocs essentiels s'affichent pour tout le monde (grand bandeau à la une, résultats du week-end, portes « passionné » / « pro », Casa × Cherwood, Gazette du mois). Les autres rubriques (actus, vidéos, météo, Club House, culture…) sont proposées aux abonnés connectés dans **Personnaliser mon accueil** : sports et clubs favoris (ils passent en tête du bandeau, des résultats et des actus), rubriques à afficher et leur ordre, disposition, arrière-plan. Ces choix sont gardés dans le compte de l'abonné (Supabase, aucune table à créer) et le suivent sur tous ses appareils.
- **Couleurs des fonds** (Contenus du site › Fonds de page) : photos de fond en noir et blanc ou en couleur, couleur de fond pour tout le site, et couleur propre à une page. Chaque abonné peut aussi choisir sa couleur dans Personnaliser mon accueil ou Mon espace › Apparence. Par défaut : noir et blanc, sans teinte.

## Déplacer un élément (Retoucher)

Bouton « ✎ Retoucher », cliquez sur un texte ou une image : le volet commence par **Déplacer**.
- Choisissez ce qui bouge : l'élément lui-même, le cadre autour, un bloc plus grand ou la section (encadré en pointillés bleus).
- « Glisser sur la page » : faites glisser n'importe où, l'élément suit ; « Terminer le déplacement » quand c'est bien. Ou utilisez les flèches (1, 10 ou 40 px).
- Le réglage vaut pour l'écran utilisé (ordinateur ou téléphone) : l'autre ne change pas. Faites le réglage téléphone depuis un téléphone.
- « Remettre à sa place » annule. Rien n'est visible des visiteurs avant « Publier ». Liste et suppression : Contenus du site › Retouches des pages › Éléments déplacés.

## Changer la police (Retoucher)

Sous « Déplacer », le bloc **Police d'écriture** : police (League Spartan, Cormorant Garamond, Mulish, Barlow Condensed, Archivo Black, Source Serif, Cinzel, Caveat), graisse, italique, capitales et taille (50 à 200 %). Il s'applique à l'élément choisi dans « Déplacer » ; pour un titre ou un paragraphe, gardez « Cet élément ». Même réglage sur ordinateur et téléphone. « Police d'origine » annule. Liste : Contenus du site › Retouches des pages › Polices changées.

## Masquer, couleurs et liens (Retoucher)

- **Apparence** : « Masquer cet élément pour les visiteurs » (il reste visible en transparence, bordé de rouge, en mode retouche pour pouvoir le réafficher), couleur du texte, couleur du fond (doré, blanc, noir, gris, transparent ou toute autre couleur). « Où » : cette page ou toutes les pages (utile pour l'en-tête et le pied de page).
- **Lien du bouton** : apparaît quand on clique sur un bouton ou un lien. Choisir une page du site ou une autre adresse (site, mailto:, tel:) ; les sites extérieurs s'ouvrent dans un nouvel onglet. Pour l'essayer, passez en « Naviguer ».
- Tout se retrouve dans Contenus du site › Retouches des pages (« Polices, couleurs et éléments masqués », « Liens modifiés »).

## Carnet de contacts

Votre carnet personnel des personnes avec qui vous traitez directement : clubs, associations, entreprises, villes et collectivités, médias, partenaires et contacts utiles. **Vous seul le voyez** (vérifié par Supabase) ; les abonnés ne savent pas s'ils y figurent.

**À faire une seule fois** (2 minutes) :

1. Ouvrez supabase.com, connectez-vous et ouvrez le projet Casa Besports.
2. Menu de gauche : **SQL Editor**, puis **New query**.
3. Sur GitHub, ouvrez le fichier `supabase/carnet.sql`, cliquez l'icône **Copy raw file**, puis collez tout dans Supabase.
4. Cliquez **Run**. Le message « Success. No rows returned » s'affiche : c'est bon.
5. Revenez dans l'espace admin, onglet **Carnet de contacts**, et cliquez **Actualiser**.

**Utilisation** :

- Onglet **Abonnés** › fiche d'une personne › **＋ Ajouter aux contacts** : choisissez la catégorie, complétez structure, fonction, ville et notes, puis **Ajouter au carnet**. Ses coordonnées sont reprises de son compte. La fiche porte ensuite l'étiquette « contact » et le bouton devient **✓ Dans mes contacts** ; le filtre **Dans mon carnet** les regroupe.
- Onglet **Carnet de contacts** : filtre par catégorie, recherche (nom, structure, ville, note), contacts prioritaires (★ en tête), **Lui écrire**, **Appeler**, **Modifier**, **Retirer du carnet**, **Exporter (tableur)**.
- **＋ Nouveau contact** pour quelqu'un qui n'est pas inscrit sur le site.
- Retirer un contact du carnet ne touche pas à son compte abonné. Si un compte abonné est supprimé, sa fiche reste dans le carnet.

## Mise en forme automatique des textes

Quand vous tapez ou collez une information dans une fiche, puis passez au champ suivant, le site la remet en ordre tout seul (gratuit, rien n'est envoyé à l'extérieur, fichier `js/mise-en-forme.js`) :

- **Horaires** : collez-les tels quels (par exemple depuis Google). « Lun / 09:30 - 19:00 / … / Dim / Fermé » devient « Du lundi au samedi : 9h30 – 19h » et « Dimanche : fermé ».
- **Adresse** : « 189 RUE DES MARAIS 50460 QUERQUEVILLE » devient « 189 rue des Marais, 50460 Querqueville ».
- **Téléphone** : « 0258370030 » devient « 02 58 37 00 30 » (un numéro par ligne, le nom après un tiret).
- **E-mail** : espaces, majuscules et « mailto: » retirés. **Ville** : « Querqueville - Carentan-Les-Marais » devient « Querqueville, Carentan-les-Marais ». **Site** : « https:// » ajouté si besoin.
- **Textes** (description, avantage…) : espaces en trop, apostrophes, « ... » → « … », espace avant « : ; ! ? ».

Un encadré doré s'affiche sous le champ : « Garder mon texte d'origine » annule la mise en forme. Pour une fiche déjà enregistrée, une « Proposition de mise en forme » apparaît avec « Appliquer » ou « Ignorer ». Les fiches partenaires déjà en ligne s'affichent déjà remises en ordre sur le site, même sans les réenregistrer.
