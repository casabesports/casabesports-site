# Statistiques BE+ dans les articles

Le bouton **📊 Statistiques** fabrique les cartes chiffrées des articles, sur fond blanc et interactives comme celles
des articles importés (valeurs au survol, Barres / Courbe / Chiffres, tableaux triables) à partir des informations données par le rédacteur. Les calculs se font dans le
site lui-même (`js/stats-be.js`), sans service extérieur et sans rien inventer.

## Où le trouver

- **Rédaction › article en relecture** : barre d'outils du texte, bouton « 📊 Statistiques » (l'administrateur peut
  modifier un article en relecture ; le rédacteur peut aussi préparer ses cartes sur son brouillon).
- **Admin › Articles › Modifier** : barre d'outils du texte, à côté de « Graphique ».

## Ce que fait BE+

1. Il lit le titre, le chapeau, le texte et les notes de l'article (modifiables dans la fenêtre : on peut y coller
   d'autres informations du rédacteur).
2. Il reconnaît les résultats, le classement, les buteurs et passeurs, les chiffres du match, le calendrier et les
   chiffres clés, trouve l'équipe suivie (club lié à l'article, sinon celle qui revient dans tous les résultats).
3. Il calcule : points cumulés (barème de la discipline : foot 3/1/0, hand 3/2/1, basket 2/1, rugby 4/2/0),
   victoires/nuls/défaites, buts pour et contre, différence, moyenne, meilleure série, matchs sans encaisser, série
   sans défaite en cours, part des points pris à domicile et à l'extérieur. Les matchs de coupe (note « Coupe… » entre
   parenthèses) comptent dans le bilan mais pas dans les points du championnat.
4. Il propose les cartes possibles : bilan en chiffres, trajectoire des points, frise des résultats, buts marqués et
   encaissés, domicile/extérieur, fiche du match ou match en chiffres, classement, buteurs, passeurs, prochains
   rendez-vous, chiffres clés. On coche celles qu'on garde et on peut changer leur titre.
5. « Insérer » envoie chaque carte (une image PNG blanche pour la Gazette et le partage, plus ses données pour la
   version interactive) et la place dans la partie de l'article qui en parle, après un paragraphe,
   jamais collée à une autre image. Sur grand écran, elle s'affiche dans la colonne de droite à hauteur de ce passage ;
   sur téléphone, dans le fil du texte (bouton Agrandir).

## Formats à demander aux rédacteurs

```
Résultats (une ligne par match, l'équipe qui reçoit en premier) :
J1 Dives-Cabourg 2-1 AS Cherbourg
J2 AS Cherbourg - Flers 3-1
12/10 Ifs 2-1 AS Cherbourg (Coupe de France)

Classement :
1. Avranches B 27 pts (11 j.)
2. AS Cherbourg 24 pts

Buteurs : Letan (5), Nyobé 3, Kimbembé (12e, 54e)
Passeurs : Wade 4, Natrang 2

Chiffres du match (équipe qui reçoit d'abord) :
Possession : 55 % - 45 %
Tirs : 12 - 8

Calendrier :
30/01 Flers (dom)
06/02 Grand-Quevilly (ext)

Chiffres clés :
Affluence : 450 spectateurs
```

Ces lignes peuvent être dans le texte, dans une note, ou collées dans la fenêtre au moment de la relecture.
Une carte n'apparaît que si les chiffres existent (au moins deux résultats, trois équipes au classement, etc.).
