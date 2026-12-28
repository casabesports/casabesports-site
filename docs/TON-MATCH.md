# « Ton match » : la page de chaque match

Chaque match du Terrain a sa page, qui vit toute la semaine : **#/ton-match/<id du match>**.
On l'ouvre depuis la fiche d'un match (Le Terrain › un match › bouton « Ton match »).

## Ce que voient les visiteurs

| Temps | Contenu |
|---|---|
| **Avant** | Compo probable (versions datées, « officielle » et figée au coup d'envoi), mot du coach, « Qui sera là ? » (joueurs, supporters, incertains), covoiturage (proposer un trajet, réserver une place) |
| **Pendant** | Score et fil du match, chat du match en direct, photos des supporters (visibles après validation), « M'alerter » |
| **Après** | Vote pour le joueur du match (48 h après la fin, un vote par compte), résumé, visuel 4:5 à partager ou télécharger, offre du commerçant parrain |

Écrire dans le chat, voter, se dire présent, proposer un trajet ou envoyer une photo demande un compte BE+.

## Qui tient la page d'un match

- l'administrateur ;
- toute l'équipe BE+ (rédacteurs, collaborateurs, correspondants, Admin › Abonnés) ;
- les personnes ajoutées pour un match précis : page du match › Avant › « Réglages » › « Donner la main » (adresse e-mail du coach par exemple, réservé à l'administrateur).

Ces personnes voient en plus :
- **Avant** : « Publier / Modifier » la compo (une ligne par joueur, « (C) » pour le capitaine, système facultatif comme 4-3-3), « Rendre officielle », « Réglages » (mot du coach, commerçant parrain, offre d'après-match) ;
- **Pendant** : la régie (Coup d'envoi, Mi-temps, Reprise, Fin du match, score +1/−1, une action en un geste : but, cartons, changement, arrêt, autre), masquer un message du chat, valider ou refuser les photos ;
- **Après** : écrire le résumé.

La compo devient officielle d'elle-même au coup d'envoi et ne change plus (sauf pour l'administrateur).

## Alertes « M'alerter »

Les supporters qui touchent « M'alerter » reçoivent une notification quand la compo change, au coup d'envoi, à chaque but, à la mi-temps, à la fin et quand le résumé sort (case « Prévenir les supporters » au moment de publier). 40 alertes par match au plus.

## Ce qui est en place (2026-12-28)

- Base : `supabase/ton-match.sql` (tables `tm_*`, compartiment de photos `ton-match`) — lancé.
- Fonction : `supabase/functions/ton-match` (« Verify JWT » désactivé) — déployée.
- Page : `js/ton-match.js`, chargée à la demande.

Rien à faire de plus pour l'utiliser.

## Modération

- Chat : un message signalé trois fois est masqué tout seul ; l'équipe du match peut masquer ou remettre un message.
- Photos : elles n'apparaissent qu'après validation par l'équipe du match. Six photos par personne et par match au plus.

## Mettre « Ton match » dans La Gazette du Cotentin

Réservé à l'administrateur. Dans l'onglet **Après** d'un match, le bloc **Pour la Gazette** permet de choisir :

- les éléments : le score, la compo, le joueur du match (quand le vote est clos), le résumé, le mot du coach ;
- jusqu'à 4 photos de supporters validées. La première devient la grande photo, les autres une bande de photos sous l'article. Chaque photo est signée « Photo : Prénom, supporter ».

« Créer la page dans la Gazette » ouvre l'espace administrateur sur le chemin de fer. La page arrive **en brouillon** (rubrique « Ton match », section Le terrain) : vous la relisez, la déplacez si besoin, décochez « Brouillon », puis publiez.

La Gazette garde ses 31 pages : quand les 29 pages intérieures sont prises, on vous demande le numéro de la page à remplacer.

### L'accord des supporters

Au moment d'envoyer sa photo, le supporter coche (ou non) « BE+ peut aussi reprendre ma photo dans La Gazette du Cotentin, avec mon nom ». La case est décochée par défaut. Une photo sans cet accord reste sur la page du match mais ne peut pas être choisie pour la Gazette. Le supporter peut donner ou retirer son accord plus tard (« Mes photos » sous les tribunes). Seul l'auteur décide de son accord et de son nom : la base l'empêche pour tout le monde d'autre.

Base : `supabase/ton-match-gazette.sql` (à lancer une fois, après `supabase/ton-match.sql`).
