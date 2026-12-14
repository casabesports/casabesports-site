# Les emplacements publicitaires vendus

Ce guide décrit les quatre emplacements de pub du site, ce que vous remplissez dans l'admin et ce que voit le lecteur. Les prix sont dans `contenus/tarifs.js` (Admin › Contenus du site › Tarifs pros).

## 1. Page de publicité dans La Gazette (pleine page 150 €, demi-page 90 €)
Admin › Contenus du site › La Gazette du Cotentin › Les cartons › **La publicité**.
- **Format** : pleine page (une affiche) ou demi-page (une ou deux affiches).
- **Annonces** : pour chacune, choisissez le **partenaire** (son nom, son logo, son site et son avantage sont repris tout seuls). Ensuite :
  - **Affiche** : l'image fournie par l'annonceur. Si vous la laissez vide, BE+ compose une annonce bleu nuit et or avec son logo.
  - **Lien** : vide = site du partenaire, marqué « vient de Casa Besports ».
- Si une demi-page n'a qu'une annonce, la place libre affiche « Votre marque ici › Réserver cet espace » (vers Casa PRO).
- Chaque page porte la mention « Publicité ». Pour un annonceur de crédit, la mention légale obligatoire s'ajoute toute seule.
- La page compte dans les 31 pages du numéro.

## 2. Page « Les partenaires » de la Gazette
Carton **Les partenaires**. Elle reprend maintenant vos vrais partenaires (section Partenaires). Le premier partenaire Platinum est en grand, les autres en cartes avec leur logo et leur avantage. Il n'y a plus rien d'écrit en dur.

## 3. Encarts dans les articles (niveau Or et au-delà)
Admin › Contenus du site › **Encarts sponsors**. Pour chaque encart :
- **Partenaire** : remplit nom, logo, site et phrase quand ces champs sont vides.
- **Où afficher** : dans les articles, le « Présenté par » des résultats, ou les deux.
- **Sport** : un sport précis, ou tous les sports. L'encart d'un sport passe avant un encart « tous sports ».
- Dans les articles, l'encart apparaît **après le 3e paragraphe**, sur téléphone et sur ordinateur. Il apparaît aussi dans les marges des articles en décor « Gazette d'époque ». Quand il y a plusieurs encarts, ils tournent d'un article à l'autre.

## 4. « Présenté par » sur les résultats (120 € par sport et par mois)
Même section **Encarts sponsors**, avec « Où afficher » sur « Présenté par » ou « Les deux », et le sport choisi. Le Terrain affiche alors un bandeau « Les résultats Football sont présentés par … » sous les onglets du sport.

## 5. Le Direct BE+
Régie › Partenaires, pour chaque match (voir `docs/DIRECT.md`). Pour l'utiliser, il faut avoir lancé `supabase/direct.sql`.

Aucun fichier SQL n'est nécessaire pour les points 1 à 4.
