# Les jeux de l'application (rubrique « Jeux »)

Adresse : `#/jeux` (menu ☰ › Au quotidien › Jeux, et page L'application).

**Présentation (décembre 2026)** : en-tête « Les jeux BE+ » avec la cagnotte de points à droite (toucher = Mes cartes), quatre onglets en tuiles avec picto (sur téléphone : picto + nom court, sur une ligne). Fond uni sous les jeux pour que tout reste lisible. Pendant une partie (quiz, chacun son téléphone, Grille à deux), la page passe en **mode concentré** : l'en-tête et les onglets se replient, une barre fine « ✕ Quitter » reste en haut. Sur téléphone, le bouton « C'est parti » reste collé au-dessus de la barre du bas, et une petite vibration confirme une bonne réponse (deux pour un raté). Animations légères, coupées si le téléphone demande moins d'animations.

## 1. Le quiz du bus

Culture sport internationale, pensée pour les trajets en bus entre coéquipiers.

- **Les sports** : football, basket (NBA, France et Europe), handball, volley-ball, hockey sur glace. Un sport, ou « Tous les sports ». Pour le foot, des thèmes : Coupe du monde, Euro, Ligue des champions, France, Angleterre, Espagne, Italie, Allemagne, Amérique du Sud, Afrique, reste de l'Europe, légendes et records.
- **Deux façons de jouer** :
  - **Un téléphone** : on ajoute les prénoms (jusqu'à 10) et on se passe le téléphone, chacun son tour (« Au tour de Lucas »). 3, 5 ou 10 questions par joueur. **Marche sans réseau** une fois l'appli ouverte une première fois.
  - **Chacun son téléphone** : une personne crée la partie (5, 10 ou 15 questions) et obtient un **code à 4 lettres**. Les autres tapent ce code. Tout le monde voit la même question en même temps ; la réponse s'affiche quand tout le monde a répondu ou que le chrono est fini. L'organisateur passe à la question suivante. Il faut un peu de réseau.
- **Les points** : 10 par bonne réponse, plus un bonus de rapidité avec le chrono de 20 secondes (jusqu'à 10). Classement final avec podium, partage des scores.
- Les questions déjà vues sur le téléphone repassent en dernier, pour varier d'un trajet à l'autre.
- **La discipline de chaque question s'affiche en grand** au-dessus de la question (⚽ Football, 🏀 Basket, 🤾 Handball, 🏐 Volley-ball, 🏒 Hockey), avec sa couleur. Pour vos propres questions (admin), remplissez le champ « sport » ; vide = « Culture sport ».

### Le jeu « chacun son téléphone » : comment ça marche

Il passe par les canaux temps réel de Supabase (déjà branché pour les comptes). **Aucun réglage ni SQL n'est nécessaire**, et rien n'est enregistré en ligne : les messages passent d'un téléphone à l'autre, puis disparaissent. Si Supabase a un jour l'option « Realtime › autoriser seulement les canaux privés » activée, il faudra la désactiver pour ce jeu.

### Ajouter des questions

- Le plus simple : **Admin › Contenus du site › Jeux : questions du quiz** (une bonne réponse, trois mauvaises, une explication). Elles forment le thème « Questions de la rédaction ».
- La banque principale est dans `contenus/quiz-sports.js` (une ligne par question, le thème donne le sport). N'ajoutez que des faits vérifiés et qui ne bougent plus (palmarès passés, records établis), pas des effectifs ou des entraîneurs actuels.

## 2. Devine le joueur (remplace La Grille BE+ depuis le 30 décembre 2026)

Le parcours d'un joueur sur une carte, aux couleurs BE+ (mer bleu nuit, pastilles or) :

- La carte montre **les clubs du joueur**, chacun dans une pastille avec son sigle, **numérotés dans l'ordre de sa carrière** (1 = premier club pro), reliés par un pointillé or. Un club où il est revenu porte deux numéros (ex. « 4·7 »).
- Deux clubs dans la même ville (Inter et Milan, Arsenal et Chelsea…) : les pastilles s'écartent, un trait blanc mène au vrai lieu.
- Carrière surtout en Europe avec un club lointain (États-Unis, Chine, Qatar…) : la carte reste sur l'Europe, le club lointain se pose au bord, dans sa direction, avec sa ville (« → Los Angeles »).
- Il faut trouver le joueur en **5 essais** (suggestions automatiques en tapant). Après chaque erreur, un indice : nationalité, poste, années de carrière, initiales. « Voir la réponse » arrête la partie sans points.
- Deux façons : **Le joueur du jour** (le même pour tout le monde, jamais le même deux jours de suite, série de jours trouvés) et **Partie libre** (un joueur au hasard, puis « Joueur suivant »).
- À la fin : le nom, la fiche, le parcours en toutes lettres, et **Partager mon résultat** (🟥🟨⬛).
- Les parcours sont dans `contenus/devine-joueurs.js` (55 joueurs à la carrière terminée, vérifiés sur Wikipédia le 30 décembre 2026). Une ligne par joueur : nom, nationalité, poste, clubs dans l'ordre, années. Un club manquant s'ajoute dans `CASA_DEVINE_CLUBS` (nom, sigle, ville, latitude, longitude). Les prêts de moins de 4 mois ne sont pas comptés. Revérifier chaque parcours sur la fiche Wikipédia du joueur avant de l'ajouter.
- Style « carte de nuit » (31 décembre 2026, demande de l'utilisateur, pour la cohérence visuelle BE+) : mer bleu nuit, terres bleu marine avec des courbes de niveau bleues le long des côtes et un relief léger, côtes en bleu clair, parcours en orange lumineux. Chaque club : le **logo du club** sur un disque clair cerclé d'orange (ou un disque bleu nuit avec le sigle en or si le logo manque), relié à un point lumineux sur sa ville ; numéro dans une étiquette orange, nom en capitales blanches. (Le même jour, un premier essai en style carte ancienne sépia a été remplacé.)
- Carte interactive : on la déplace en glissant (doigt ou souris) et on zoome au pincement, à la molette, au double-clic ou avec les boutons + / − ; ⟲ recentre. Un club joué plusieurs fois a un cercle par passage (ex. 6 et 10).
- Logos : `assets/jeux/logos/<club>.png`, liste dans `contenus/devine-logos.js`, modifiables dans **Admin › Contenus › « Jeux : logos des clubs (Devine le joueur) »** (club = identifiant de `CASA_DEVINE_CLUBS`, img = logo à fond transparent). Sources : dépôt public luukhopman/football-logos (clubs des 25 premiers championnats européens) et Wikimedia Commons / Wikipédia. Les logos sont des marques des clubs, utilisées pour illustrer le jeu.
- Le fond de carte (`contenus/carte-monde.js`, Natural Earth, domaine public) n'est chargé qu'à l'ouverture du jeu. Il se régénère avec `node outils/carte-monde.js 50m 0.05 0.02 contenus/carte-monde.js` (fichiers du paquet npm world-atlas).

## 3. Mes cartes : les points des jeux débloquent les cartes joueurs

Les points gagnés aux jeux vont dans une cagnotte, onglet **Mes cartes** :

- Quiz du bus : les points de la partie (10 à 20 par bonne réponse). En solo et « chacun son téléphone », c'est automatique. Sur un téléphone qu'on se passe, la personne à qui appartient le téléphone touche **« C'est moi »** à côté de son prénom en fin de partie (une fois par partie).
- Devine le joueur : 50 points au premier essai, puis 40, 30, 20 et 10 (joueur du jour et partie libre).
- **100 points = 1 carte**, au club de votre choix (les clubs suivis en premier). La carte d'un joueur pas encore collé est tirée au hasard et rejoint l'**album du club** (le même que la pochette du jour). L'album du club rappelle aussi qu'on peut gagner des cartes en jouant.
- Limite : 500 points par jour, et une partie ne rapporte qu'une fois.
- Les points et les cartes sont gardés sur le téléphone, pour le compte connecté (comme l'album). Aucun SQL.

Pour changer le prix d'une carte ou la limite du jour : `PRIX_CARTE` et `MAX_JOUR` dans `js/jeux.js` (points de Devine le joueur : `DV_PTS`).

## 4. Cadeaux BE+ : un cadeau au choix tous les 10 000 points

Onglet « Cadeaux BE+ ». Pour un compte connecté, les points des jeux sont aussi comptés en ligne (sur tous ses appareils). À 10 000 points, l'abonné choisit un cadeau : carte cadeau chez un partenaire, offre commerciale, bon chez un commerçant. Mise en place et gestion : **docs/CADEAUX-BE.md**.

## Où sont les fichiers

- `js/jeux.js` : les jeux.
- `contenus/quiz-sports.js` : la banque de questions, les sports et les thèmes.
- `contenus/devine-joueurs.js` : les parcours et les clubs de Devine le joueur.
- `contenus/carte-monde.js` : le fond de carte (généré par `outils/carte-monde.js`).
- `contenus/quiz.js` : vos questions (aussi modifiables dans l'admin).

Pour tester le jeu à plusieurs sur un seul ordinateur, sans Supabase : ouvrir `…/?jeux=local#/jeux` dans plusieurs onglets.
