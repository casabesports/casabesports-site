# BE+ Détection : mise en service pas à pas

BE+ Détection sert à organiser une détection (sur place, à distance ou les deux), à observer les candidats
avec des recruteurs et scouts vérifiés, puis à suivre les joueurs retenus. Il s'appuie sur le socle
de l'écosystème (`docs/ECOSYSTEME.md`) : modules, rôles vérifiés, organisations, POTENTIEL.

**Rien ne devient public tout seul.** Le module « detection » démarre à l'état « Projet » : vous seul le voyez.
Aucun paiement, aucun e-mail, aucun SMS : les seuls avis envoyés sont les notifications de l'appli,
et seulement aux personnes concernées.

## 1. Lancer le script (une seule fois, 2 minutes)

Il faut avoir déjà lancé `supabase/administration.sql`, `supabase/ecosysteme.sql` et `supabase/discussions.sql`.

1. Ouvrez [supabase.com](https://supabase.com), projet Casa Besports.
2. Menu de gauche : **SQL Editor**, puis **New query**.
3. Sur GitHub, ouvrez `supabase/detection.sql`, cliquez « Copy raw file », collez tout dans Supabase.
4. Cliquez **Run**. Le message « Success » s'affiche.

Le script peut être relancé sans risque.

## 2. Redéployer la fonction « notifications » (avis sur téléphone, avec image)

1. Supabase › **Edge Functions** › **notifications**.
2. Onglet **Code** : remplacez tout le contenu par celui de `supabase/functions/notifications/index.ts` du dépôt.
3. Cliquez **Deploy**. Gardez « Verify JWT » désactivé comme avant.

Sans cette étape, les avis restent visibles dans l'onglet « Avis » de BE+ Détection, mais sans notification push.

## 3. Où le trouver

| Pour qui | Où |
| --- | --- |
| Vous (admin) | Espace admin › Écosystème BE+ › Modules › carte « Détection » › **Ouvrir l'espace Détection** |
| Sportifs (quand le module sera ouvert) | Ma trajectoire › POTENTIEL › bloc « Détections et essais » |
| Lien direct | `#/detection` (liste) ou `#/detection/<identifiant>` (une détection, pour une invitation) |

## 4. Essayer en privé (conseillé avant toute ouverture)

1. Écosystème BE+ › Rôles et accès : donnez le rôle « Testeur » à 2 ou 3 personnes de confiance,
   et vérifiez le rôle « Recruteur » ou « Scout » des professionnels invités.
2. Passez le module « Détection » en **Expérimentation**.
3. Créez une détection d'essai, ouvrez les inscriptions, ajoutez le staff par e-mail.

## 5. Le déroulé

- **Avant** : créer la détection (critères, catégories, postes, niveaux, places, âge), ouvrir les inscriptions,
  présélectionner, faire les groupes et numéros, composer sur le tableau tactique, horaires et rotations,
  causerie (texte, lien audio ou vidéo), puis **Convoquer** : chaque joueur reçoit sa convocation.
- **Pendant** : vidéo en direct ou en différé (lien), identification par numéro, notes privées, évaluations 1 à 5,
  annotations au temps de la vidéo, statistiques, rapport intermédiaire ; **Comparer** les évaluations partagées.
- **Après** : retenus, liste d'attente, non retenus, puis **Publier les décisions** (message respectueux, jamais les notes).
  Les recruteurs gardent leurs listes privées (retenus, surveillance), envoient une demande (infos, entretien,
  essai, discussion) et éditent un rapport de recrutement (PDF).

## 6. Règles tenues par la base (pas seulement par le site)

- Seuls les recruteurs, scouts et agents **vérifiés** par vous peuvent faire partie du staff. Un compte non vérifié
  ajouté par vous devient « observateur » (lecture seule).
- Les observations, notes et évaluations ne sont **jamais** visibles du joueur, même non retenu.
- **Mineurs** : le parent indiqué reçoit un avis et donne son accord depuis son propre compte BE+.
  Sans accord : pas de convocation, pas d'évaluation, pas de demande. Lui seul peut accepter une demande de recruteur,
  et il est toujours dans la discussion privée.
- Le joueur peut bloquer ou signaler un recruteur ; limite de 20 demandes par jour et par recruteur.
- Le consentement aux données est obligatoire ; l'accord d'image est facultatif.
- Chaque action sensible est inscrite au journal de l'écosystème.
- Les données sont effacées au plus tard 24 mois après la détection : onglet **Supervision** › Purger.
- Le tarif affiché est indicatif : **aucun paiement** n'est encaissé par BE+ Détection.

## 7. Avant d'ouvrir au public

À faire valider : mentions d'information RGPD et durée de conservation, formulaire d'accord parental,
règles de droit à l'image, vérification des recruteurs et agents (licence FFF / agent sportif),
et rappel que les notes sont des appréciations humaines, pas une évaluation automatique.
