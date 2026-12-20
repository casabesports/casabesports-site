# Atelier patchwork (boutique)

Maillot « Couleurs de ma ville » composé par le client dans la boutique : 6 carreaux de couleur, 4 fanions au nom des villes du Cotentin, signature BE+, nom et numéro au dos en option (+8 €), taille.

- Code : `js/patchwork.js` (couleurs, villes, ambiances), bloc « Atelier patchwork » de la page Boutique dans `index.html`.
- Article vendu : `patchwork-ma-ville` dans `contenus/boutique.js` (prix, tailles et texte modifiables dans l'admin, Boutique). Le champ `patchwork: true` doit rester.
- Aucun logo ni nom de club : ce style se vend sans accord. Les styles « Fanions des clubs » (écussons) et « Seconde vie » (vieux maillots recousus) ne s'ajouteront qu'avec l'accord écrit de chaque club.

## Lire une commande

La composition arrive en clair avec la commande (Stripe, description de l'article), par exemple :
`Carreaux : 1 Blanc, 2 Rouge, 3 Bleu nuit, 4 Jaune, 5 Vert, 6 Ciel · Fanions : Cherbourg, Valognes, Barfleur, La Hague · Flocage CASA 7`

Carreaux : 1 et 2 = haut (épaules et manches, gauche puis droite quand on regarde le maillot de face), 3 et 4 = milieu, 5 et 6 = bas. Les fanions 1 à 4 sont posés sur les carreaux 3 à 6. Le dos est le reflet de la face.

Si la fonction `paiement` n'a pas été redéployée, un code court arrive à la place : `PW BLRONUJAVECI CHE/VAL/BAR/LAH` (deux lettres par carreau : NU bleu nuit, OR or, BL blanc, RO rouge, BO bordeaux, VE vert, CI ciel, MA marine, JA jaune, OA orange, NO noir, GA gris galet ; trois lettres par ville).

## Après fusion

Redéployer la fonction Supabase `paiement` (pour la composition en clair). Prix (59 €) et délai (3 semaines environ) à confirmer avec Cherwood.
