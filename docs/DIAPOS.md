# Les diapos BE+

Format publication Instagram 4:5 (1080 × 1350), thème Marée (bleu de rade, nuit, brume, soleil, herbe), polices BE+ (League Spartan, Barlow Condensed, Mulish).

## Ce qui existe
- **Présentation de l'application** (22 diapos) : bien démarrer (ouvrir, installer, créer son compte, code à 6 chiffres, Mon espace), faire le tour, puis l'utilité pour les clubs, associations, entreprises et athlètes, les chiffres réels et les offres.
- **FAQ BE+** (25 diapos) : découvrir, application, compte, abonnement, clubs, partenaires, participer, données.
- **Présentations adaptables** (privées, admin seulement) : créées par public, avec les chiffres du site, vos chiffres et vos rendez-vous.

## Fichiers
- `contenus/diapos.js` : textes de la présentation et de la FAQ (modifiables aussi dans Admin › Diapos, la version en ligne passe avant ce fichier, clé `CASA_DIAPOS`).
- `js/diapos.js` : dessin des diapos, lecteur plein écran, exports (PNG, ZIP, PDF, vidéo) et éditeur de l'admin.
- `assets/diapos/` : captures d'écran du site utilisées dans les diapos (les captures « Exemple » montrent des noms fictifs).
- `supabase/diapos.sql` : table privée `diapos_admin` des présentations adaptables (à lancer une fois).

## Où on les voit
- Page Application, bloc « Découvrir BE+ en diapos » ; page Contact ; bas de chaque page (« FAQ BE+ », « Découvrir BE+ en diapos ») ; Casa IA répond « FAQ ».
- Lien direct : `?diapos=faq` ou `?diapos=presentation`, avec `&n=3` pour ouvrir une diapo précise.

## Règles
- Aucun chiffre inventé : les chiffres « Auto » sont calculés à partir des données publiées (comme sur Casa PRO) ; vos chiffres à vous doivent être vérifiés et sourcés.
- Les prix viennent de `contenus/abonnements.js`, `offres-pro.js` et `tarifs.js` : si la grille change, mettez aussi à jour les diapos.
- Dans un texte, `{site}` est remplacé par l'adresse du site (celle où la diapo est affichée).
