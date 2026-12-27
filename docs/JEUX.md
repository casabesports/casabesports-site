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

## 2. La Grille BE+ (remplace « Devine le joueur » depuis décembre 2026)

Le format de jeu de sport le plus partagé en ligne (grille du jour façon « Immaculate Grid ») :

- Chaque jour, une grille 3 × 3, **la même pour tout le monde**. En ligne : 3 clubs. En colonne : des clubs, des pays ou un palmarès (champion du monde, Ligue des champions, Ballon d'or).
- Pour chaque case, il faut un joueur qui coche **les deux** critères (ex. Real Madrid × Champion du monde → Zidane). On touche la case, on tape le nom (suggestions automatiques), on valide.
- **9 essais** en tout, un joueur ne sert qu'une fois. « J'arrête ici » termine la grille.
- À la fin : d'autres bonnes réponses s'affichent sous chaque case, et on peut **partager** sa grille (🟨⬛).
- Une case n'est tirée que si au moins 2 joueurs de la liste y répondent.
- Les joueurs et les critères sont dans `contenus/grille-joueurs.js` (176 joueurs, faits stables vérifiés : clubs en équipe première, pays, palmarès). Pour en ajouter, une ligne de plus au même format. N'écrivez pour un joueur que les clubs de la liste où il a joué.

### La Grille BE+ à deux (décembre 2026)

En haut de l'onglet, trois choix : **Seul** (la grille du jour), **À deux · un téléphone**, **À deux · chacun le sien**.

- Une **grille neuve** à chaque partie (la grille du jour n'est pas dévoilée).
- Chacun son tour : on touche une case libre et on donne un joueur. Bonne réponse : la case prend sa couleur (bleu pour le joueur 1, or pour le joueur 2). Raté, « Passer mon tour » ou fin du chrono de 30 secondes (facultatif) : la main passe. Un joueur ne sert qu'une fois dans la partie.
- **Trois cases alignées** (ligne, colonne ou diagonale) : gagné. Grille pleine ou « Terminer la partie » : celui qui a le plus de cases gagne.
- Points : 15 par case prise, 30 de bonus pour le gagnant. Sur un seul téléphone, « C'est moi » en fin de partie ; sur deux téléphones, chacun reçoit ses points.
- « Chacun le sien » : même fonctionnement que le quiz (code à 4 caractères, canaux temps réel de Supabase, aucun SQL). L'organisateur lance la partie et la revanche.

## 3. Mes cartes : les points des jeux débloquent les cartes joueurs

Les points gagnés aux jeux vont dans une cagnotte, onglet **Mes cartes** :

- Quiz du bus : les points de la partie (10 à 20 par bonne réponse). En solo et « chacun son téléphone », c'est automatique. Sur un téléphone qu'on se passe, la personne à qui appartient le téléphone touche **« C'est moi »** à côté de son prénom en fin de partie (une fois par partie).
- La Grille BE+ : 15 points par case trouvée, plus 15 de bonus pour une grille parfaite (150 au maximum).
- **100 points = 1 carte**, au club de votre choix (les clubs suivis en premier). La carte d'un joueur pas encore collé est tirée au hasard et rejoint l'**album du club** (le même que la pochette du jour). L'album du club rappelle aussi qu'on peut gagner des cartes en jouant.
- Limite : 500 points par jour, et une partie ne rapporte qu'une fois.
- Les points et les cartes sont gardés sur le téléphone, pour le compte connecté (comme l'album). Aucun SQL.

Pour changer le prix d'une carte ou la limite du jour : `PRIX_CARTE` et `MAX_JOUR` dans `js/jeux.js` (points de la grille : `POINTS_CASE` et `BONUS_GRILLE`).

## 4. Cadeaux BE+ : un cadeau au choix tous les 10 000 points

Onglet « Cadeaux BE+ ». Pour un compte connecté, les points des jeux sont aussi comptés en ligne (sur tous ses appareils). À 10 000 points, l'abonné choisit un cadeau : carte cadeau chez un partenaire, offre commerciale, bon chez un commerçant. Mise en place et gestion : **docs/CADEAUX-BE.md**.

## Où sont les fichiers

- `js/jeux.js` : les jeux.
- `contenus/quiz-sports.js` : la banque de questions, les sports et les thèmes.
- `contenus/grille-joueurs.js` : les joueurs et les critères de La Grille BE+.
- `contenus/quiz.js` : vos questions (aussi modifiables dans l'admin).

Pour tester le jeu à plusieurs sur un seul ordinateur, sans Supabase : ouvrir `…/?jeux=local#/jeux` dans plusieurs onglets.
