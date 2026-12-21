# Atelier maillot de club (boutique)

Depuis le 21/12/2026, l'atelier de la boutique propose le **maillot de club personnalisé** : le client choisit son club parmi les clubs qui ont donné leur accord (ou « Sans club : COTENTIN »), un motif (Classique, Rayures, Diagonale), une couleur de fond et une couleur de détails, son nom et son numéro au dos (+8 €), puis sa taille. Le nom du club s'écrit sur la poitrine, sans écusson.

La première version (« Couleurs de ma ville » : 6 carreaux et 4 fanions de villes, PR #248) a été remplacée. L'identifiant de l'article reste `patchwork-ma-ville` pour les paniers et commandes déjà passés.

- Code : `js/patchwork.js`, bloc « Atelier » de la page Boutique dans `index.html`.
- Article : `patchwork-ma-ville` dans `contenus/boutique.js` (prix, tailles et texte modifiables dans l'admin, Boutique). Le champ `patchwork: true` doit rester.

## Lire une commande

La composition arrive en clair avec la commande (Stripe, description de l'article), par exemple :
`AS Exemple · Rayures · Fond Marine · Détails Blanc · Flocage CASA 7`

Si la fonction `paiement` n'a pas été redéployée depuis la PR #248, un code court arrive à la place : `CLUB MA/BL Rayures AS Exemple` (deux lettres par couleur : NU bleu nuit, OR or, BL blanc, RO rouge, BO bordeaux, VE vert, CI ciel, MA marine, JA jaune, OA orange, NO noir, GA gris galet).

## Accord des clubs (décision du 21/12/2026)

Seuls les clubs qui ont signé sont proposés. Dans **Admin › Clubs**, sur la fiche du club : cochez « Accord écrit pour le maillot BE+ » et notez la date. Décochez pour retirer le club : il disparaît aussitôt de l'atelier. Il n'y a plus de nom de club libre. Sans aucun club coché, l'atelier propose seulement le maillot « COTENTIN ».

Courrier type pour demander l'accord : demandes/accord-clubs-maillots-patchwork.md dans les fichiers du projet.
