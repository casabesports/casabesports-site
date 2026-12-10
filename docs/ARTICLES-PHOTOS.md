# Articles : écrire, coller, ajouter des photos

## Espace rédaction (rédacteurs, chefs d'édition, correspondants)

- **📷 Envoyer ma photo de une** : choisit une photo sur l'ordinateur ou le téléphone (galerie ou appareil photo). Elle est réduite automatiquement.
- **📷 Photo dans le texte** : la photo est insérée à l'endroit du curseur, avec sa légende.
- On peut aussi **coller** une photo (capture d'écran, photo copiée) ou la **glisser** dans le texte.
- **Intertitre, Citation, Liste, Gras** : sélectionnez un mot puis cliquez, il est transformé à cet endroit (avant, l'ajout se faisait toujours en fin de texte).
- **Coller depuis Word, Google Docs, une page web ou un e-mail** : intertitres, citations, listes, gras et photos en ligne sont gardés.
- **✨ Nettoyer le texte** : recolle les lignes coupées (copie depuis un PDF), enlève les espaces doubles, met les guillemets « » et les apostrophes ’.
- L'**aperçu** montre maintenant les photos du texte.

### Une étape à faire une seule fois

Pour que les photos des rédacteurs partent en ligne, lancez `supabase/partenaires-redaction.sql` (Supabase › SQL Editor › New query › Run).
Tant que ce n'est pas fait, la photo est gardée dans l'article en version légère : elle s'affiche quand même.

## Espace admin › Contenus du site › Articles

- Le **collage depuis Word ou une page web** est réparé (il pouvait écrire « [object Object] » à la place du texte).
- Coller ou glisser une photo dans le texte : elle est recadrée, envoyée et insérée au curseur.
- **✨ Nettoyer le texte** et **⧉ Copier le texte** ajoutés à la barre d'outils.
- « Reprendre un article de l'espace Rédaction » liste les articles en ligne de toute la rédaction, avec leurs photos.
