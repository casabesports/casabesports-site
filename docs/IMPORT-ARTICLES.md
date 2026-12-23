# Importer des articles complets dans Actualités

Espace admin › Contenus du site › **Articles** › **⇪ Importer des articles**, ou directement sur la page **Actualités** (barre réservée à l administrateur : « ⇪ Importer des articles », « Choisir des fichiers », « Gérer les articles »), comme « Importer » dans la boutique.

## Ce qu'on peut importer

| Source | Ce qui est repris |
|---|---|
| Word (.docx) | titre (style Titre ou Titre 1), chapeau (style Sous-titre), intertitres, citations, listes, photos à leur place, **graphiques Word** (redessinés aux couleurs du site), tableaux, liens YouTube/Vimeo/Dailymotion seuls sur leur ligne |
| PDF | titre (plus grandes lettres), intertitres, paragraphes, listes, photos à leur place avec leur légende ; en-têtes, pieds de page et commentaires retirés. Bouton « ＋ Capturer un graphique d'une page » pour un graphique ou un tableau dessiné |
| Page web (lien, fichier .html, ou collage) | titre, chapeau, date, photo de partage, texte, photos, tableaux, graphiques SVG, vidéos intégrées |
| Markdown / texte | `# titre`, `## intertitre`, `> citation`, `- liste`, `![légende](adresse)` |
| Tableur (.xlsx, .xls, .ods, .csv) | un graphique (1re colonne = libellés, colonnes de nombres = séries) et le tableau |
| Photos | ajoutées à l'article (au document s'il n'y en a qu'un, sinon un article à part) |
| Export JSON | plusieurs articles d'un coup, voir ci-dessous |

Chaque article se relit dans l'aperçu : titre, chapeau, discipline, rubrique, date, signature, accès (gratuit / abonnés BE+).
« Où le ranger » : nouvel article, ou **mise à jour** d'un article existant (proposé automatiquement quand le titre ou l'identifiant est le même ; l'adresse et la date de création sont gardées).
Ensuite : **brouillon** (rien n'est visible avant « Enregistrer et publier ») ou **publier tout de suite**.

Les photos sont copiées dans le stockage du site. Une photo d'un autre site qui refuse la copie reste hébergée là-bas : un message le signale.

## Supports interactifs

Graphiques et tableaux restent des images dans le texte (Gazette, partage, anciens navigateurs) ; sur la page de l'article, `js/articles-interactifs.js` les remplace par :

- **graphique** : valeurs au survol ou au toucher, légende cliquable pour masquer une série, options *Barres / Courbe / Chiffres* (ou *Anneau / Barres / Chiffres*) ;
- **tableau** : tri par colonne, recherche quand il dépasse 10 lignes ;
- **vidéo** : vignette, lecteur YouTube (sans cookie), Vimeo ou Dailymotion chargé seulement au clic.

Les données sont rangées dans l'adresse de l'image (`…png#graphique=…`, `…#tableau=…`, `…jpg#video=youtube:ID`). Case « Graphiques et tableaux interactifs » décochée : simples images.

Dans l'éditeur d'un article : bouton **Graphique** (chiffres collés depuis Excel ou Google Sheets, forme au choix) et bouton **Vidéo**.

## Format JSON

Boutons « Télécharger le modèle JSON » et « Exporter tous les articles » dans la fenêtre d'import.

```json
{
  "articles": [{
    "id": "mon-article",
    "title": "Titre", "dek": "Chapeau", "sport": "Football", "tag": "Régionale 1",
    "date": "23 déc.", "premium": false, "author": "La rédaction",
    "img": "https://…/photo.jpg", "alt": "Description",
    "body": ["Paragraphe.", "## Intertitre", "![Buts par journée](graphique:1)", "![Classement](tableau:1)", "https://www.youtube.com/watch?v=…"],
    "graphiques": [{ "type": "barres", "titre": "Buts par journée", "categories": ["J1", "J2"], "series": [{ "nom": "Pour", "valeurs": [2, 1] }] }],
    "tableaux": [{ "titre": "Classement", "lignes": [["Équipe", "Pts"], ["FC Cherbourg", "28"]] }]
  }]
}
```

- `body` : un texte (lignes vides entre paragraphes) ou une liste de blocs.
- `type` d'un graphique : `barres`, `barresH` (horizontales), `courbe`, `anneau`. Ou bien `"donnees": [["", "Pour"], ["J1", 2]]` comme un tableur.
- Un article sans `brouillon` arrive en brouillon (sauf choix « Publier tout de suite »).
- Même `id` ou même titre qu'un article existant : mise à jour.

### Autres formats JSON (fichiers préparés ailleurs)

Un article décrit autrement est aussi repris, par exemple :

- une liste de **blocs** (`blocks` : `heading`, `paragraph`, `image`, `table`, `quote`, `list`, `video`, `chart`) ;
- ou un **contenu HTML ou Markdown** (`content`, `html`, `markdown`).

Les photos intégrées dans le fichier (`data:image/...;base64`) sont envoyées dans le stockage du site, avec la photo de une (`heroImage`) et les images rangées dans `media`. Les champs reconnus sont `excerpt` pour le chapeau, `discipline` pour le sport, `badge` ou `competition` pour la rubrique, `club` (relié à la fiche du club), `readingTime`, `slug` et `premium`. Les notes de rédaction (`editorialNotes`) et les `sources` sont affichées sur la carte de relecture, mais elles ne sont pas publiées.

Si un tableau n'a pas de ligne d'en-tête, des en-têtes sont ajoutés selon le contenu des colonnes (Date, Adversaire, Score, Équipe, Matchs, Points…). Vérifiez-les dans l'aperçu.

## Lien d'une page

Lu par la fonction `/api/lire-page` (site en ligne seulement, administrateur seul, respecte le robots.txt et le refus des sites). Une page affichée par JavaScript ne peut pas être lue : l'imprimer en PDF (Ctrl+P › Enregistrer en PDF) et importer le PDF.

Fichiers : `js/import-articles.js` (lecture et mise en page), `js/articles-interactifs.js` (supports interactifs), `js/admin.js` (fenêtre d'import, boutons Graphique et Vidéo).
