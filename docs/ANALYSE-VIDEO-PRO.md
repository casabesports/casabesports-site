# Analyse vidéo Pro (offre payante pour les clubs)

**Où ?** Uniquement dans la rubrique **Vidéos** (bloc « Analyse vidéo Pro », lien `#/videos/analyse`). Elle ne fait plus partie de Ma compo AR.
La page Casa PRO (`/pro`, bloc « Analyse vidéo Pro · Club »), la fiche de match et l'après-paiement renvoient vers ce bloc.

**Ce que fait l'outil** (fichier `js/analyse-video.js`, plein écran sur fond photo du Mont-Saint-Michel à marée haute (assets/analyse/fond-paysage.jpg et fond-portrait.jpg), thème BE+) : on choisit la discipline
(football, rugby, basket, handball, volley, water-polo, tennis, roller hockey, athlétisme : terrain aux vraies dimensions et
boutons d'actions adaptés), on dépose une vidéo de match ou d'entraînement, puis ralenti (×0,25 à ×2), image par image,
boucle A-B et séquences gardées (rejouées une à une ou à la suite), dessins sur l'image (flèche, course en pointillés,
joueur, projecteur, zone, trait libre, annuler), actions marquées avec équipe, numéro du joueur et position sur le terrain,
rapport (anneaux, duels, cartes cadrées sur la bonne moitié, tableau par joueur, chronologie ; chronos de passage en athlétisme),
fiche d'analyse imprimable (PDF), montage des temps forts, export tableur, captures, raccourcis clavier, et questions en français
(« combien de tirs pour nous ? », « quel a été notre temps fort ? »). Les réponses sont calculées à partir des actions marquées.
**La vidéo ne quitte jamais l'appareil.**

**Gratuit / payant** : sans abonnement, essai sur les 5 premières minutes de la vidéo (captures, montage et export verrouillés).
Avec l'abonnement « Analyse vidéo Pro · Club », tout est débloqué. L'administrateur a toujours l'accès complet.

## Changer le prix

Fichier `contenus/offres-pro.js` : `mois` et `an` (en euros). Le paiement relit ce fichier : le prix affiché est le prix payé.

## Après la fusion (une seule fois)

Les fonctions de paiement doivent connaître la nouvelle offre. Dans Supabase › Edge Functions, redéployer :
1. `paiement` (copier le contenu de `supabase/functions/paiement/index.ts`)
2. `stripe-webhook` (copier `supabase/functions/stripe-webhook/index.ts`)

Aucune nouvelle table, aucun nouveau secret. En mode test Stripe, payer avec la carte 4242 4242 4242 4242.

## IA sur l'appareil et BE+ Player Tracker (2026-12-17, étapes 1 et 2 du plan)

Plan complet (audit, coûts, 5 étapes) : Claude Doc « Analyse Vidéo Pro IA : audit et plan ».
Tout reste **gratuit et sur l'appareil** : la vidéo n'est envoyée nulle part, aucun service payant.

**Onglet « IA »** (fichier `js/analyse-ia.js`, chargé avec l'analyse) :
1. *Analyser un passage* (20 s, 1 min, 3 min ou la boucle A-B) : l'IA repère joueurs et ballon image par image
   (5 à 10 images/s ; modèle « Précis » sur ordinateur, « Rapide » sur téléphone).
2. *Équipes* : séparées par la couleur des maillots (2 équipes + « autres » : arbitres, gardiens). Bouton pour inverser Nous / Adversaire.
3. *Calibrer le terrain* : on choisit un rectangle connu (surface de réparation, raquette, moitié de terrain…) et on touche ses 4 coins.
   Des lignes bleues se superposent au terrain pour vérifier. Valable seulement si la caméra ne bouge pas.
4. *BE+ Player Tracker* : on touche un joueur ; il garde un identifiant et est suivi, même après une courte disparition
   (« reprise auto · à vérifier » s'affiche alors). Corrections : « C'est lui » (toucher le bon joueur), « Ce n'est plus lui à partir d'ici ».
   Jusqu'à 4 joueurs (tableau de comparaison). Affichages : cercle lumineux, traceur, nom flottant, projecteur, masquer les autres,
   caméra virtuelle (zoom qui suit le joueur), ballon, tous les joueurs.
5. *Mesures estimées* (seulement si calibré) : distance, vitesse moyenne et max, distance à haute intensité, sprints, heatmap.
   « Sa compilation » et « Ses sprints » rejouent ses passages. « Proposer ses sprints comme actions » les envoie dans Actions, à valider.
6. *Posture* : 33 points du corps sur l'image affichée, angles genou / hanche / coude (estimés, aucun diagnostic médical).

Modèles : Google MediaPipe (Apache 2.0), copiés dans `js/vendor/mediapipe-0.10.21/` (EfficientDet Lite0 et Lite2, Pose Landmarker Lite).
Les détections sont gardées dans le navigateur (IndexedDB), pas dans le compte.

## Actions fiables : origine, confiance, validation

Chaque action porte son origine (coach ou IA), un score de confiance (IA) et un statut : *à valider*, *validé*, *corrigé*.
Les propositions de l'IA apparaissent en pointillés sur la ligne du temps et en tête de l'onglet Actions (✓ valider, ✕ rejeter, ✎ corriger).
**Une proposition ne compte dans aucune statistique tant qu'elle n'est pas validée.** Les statistiques se recalculent seules.
Sous la vidéo, le bandeau « À 12:34 » affiche les chiffres **exactement au moment de la vidéo** (score, tirs, possession, joueur suivi).

## Statistiques avancées et méthodes de calcul

Nouvelles actions : football « Tir cadré arrêté », « Passe décisive » ; basket « Panier à 3 pts », « Tir à 3 pts manqué »,
« Lancer franc manqué », « Rebond offensif / défensif », « Passe décisive », « Contre » (les anciennes analyses restent lisibles).

- Basket : Points = 2 × paniers à 2 pts + 3 × paniers à 3 pts + lancers francs réussis ; FG % = tirs réussis / tirs tentés ;
  eFG % = (tirs réussis + 0,5 × paniers à 3 pts) / tirs tentés ; TS % = points / (2 × (tirs tentés + 0,44 × lancers francs tentés)). Feuille par numéro.
- Football : Tirs = buts + tirs manqués + tirs cadrés arrêtés ; tirs cadrés = buts + tirs cadrés arrêtés ; conversion = buts / tirs ;
  passes réussies = réussies / (réussies + manquées). xG, xA, xT, PPDA : pas encore calculés (demandent la position précise de chaque tir et passe).
- Distances (IA) : position des pieds projetée sur le terrain (homographie à 4 points), lissée sur 1 s ; sauts > 40 km/h écartés comme erreurs de suivi.
  Seuils football : haute intensité ≥ 19,8 km/h, sprint ≥ 25,2 km/h pendant au moins 1 s (basket 14,4 et 18 km/h).

Une valeur impossible à calculer s'affiche « — » ou « indisponible » : jamais de chiffre inventé.
Ce sont des statistiques BE+, pas des données d'un fournisseur officiel.

## Exports et copie dans le compte

- Tableur CSV (s'ouvre dans Excel) avec origine, confiance et statut ; données complètes en JSON.
- Copie dans le compte (actions, séquences, dessins, notes, résumé IA ; **jamais la vidéo**) : lancer une fois
  `supabase/analyses-video.sql` (Supabase › SQL Editor › coller › Run). Sans ce script, tout reste sur l'appareil comme avant.
  En rouvrant la même vidéo (même nom et taille) sur un autre appareil connecté au même compte, l'analyse revient.

## Option future : assistant IA en langage libre sur serveur (pas activée)

Une IA (par exemple Claude d'Anthropic) pourrait regarder la vidéo et répondre à des questions libres (placement, pressing…).
Il faut alors envoyer des images de la vidéo à un service payant. Ordre de grandeur (tarifs novembre 2026) :
un match de 90 minutes = environ 540 images (une toutes les 10 secondes), réduites en 640 × 360,
soit environ 170 000 « jetons » → **environ 0,02 € avec le modèle léger, 0,35 € avec le modèle intermédiaire** par analyse complète,
plus une clé API Anthropic et une fonction serveur. Le visionnage reste sur l'appareil tant que cette option n'est pas branchée.

## Enregistrement dans BE+ Cloud

Dans le rapport, « ☁ Enregistrer dans BE+ Cloud » enregistre l analyse (fichier JSON `be-plus-analyse-video` v1 : actions, séquences, possession, dessins, objectif, à retenir) et, si on le souhaite, la vidéo, dans la catégorie « Analyse vidéo ». Point d accroche pour les futures analyses automatiques : `CasaCloud.enregistrer(blob, meta)` (voir `js/cloud.js`). Mise en service : `docs/BE-PLUS-CLOUD.md`.
