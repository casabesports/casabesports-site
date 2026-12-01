# Boîte de dépôt de la rédaction

Déposez ici ce que vous voulez transformer en article (ou en page de la Gazette). Chaque matin vers 6 h 45, l'automatisation
« Rédaction quotidienne » écrit un article complet par sujet déposé, **en brouillon** : vous le relisez et le publiez
dans Espace admin › Contenus du site › Articles. C'est la version gratuite de l'assistant IA (avec votre abonnement Claude).

Le plus simple : dans l'admin, « ✦ Rédiger avec l'IA », remplissez la fenêtre, puis « Télécharger mes consignes » (notes.txt)
et déposez ce fichier avec vos photos.

## Comment déposer un sujet (depuis github.com, même sur téléphone)

1. Ouvrez ce dossier `redaction/a-traiter` sur GitHub › **Add file › Upload files**.
2. Glissez **un dossier par sujet** (ex. `2026-11-15-fceh-agneaux`) contenant :
   - vos **photos** (.jpg, .png, .webp) : la première par ordre alphabétique sera l'image principale ;
   - un fichier **`notes.txt`** (ou notes.md) avec ce que vous savez : qui, quoi, où, quand, score,
     citations, contexte, angle souhaité, discipline, clubs concernés, « premium » si réservé aux abonnés.
   Pas de dossier ? Mettez simplement les fichiers avec le même début de nom (`fceh-1.jpg`, `fceh-2.jpg`, `fceh.txt`).
3. **Commit changes**. C'est tout.

## Ce qui se passe ensuite

- L'article est rédigé en français, dans le ton Casa Besports, uniquement à partir de vos notes
  (les faits manquants ne sont jamais inventés : ils sont signalés dans le compte rendu).
- Les photos sont redimensionnées, placées dans `assets/articles/` et intégrées dans l'article.
- L'article arrive dans l'admin en **Brouillon**, avec les sources, la liste « À vérifier » et une proposition de notification aux abonnés.
- Vous le relisez, choisissez qui prévenir, puis « En ligne dès l'enregistrement » et « Enregistrer et publier ».
- Le sujet traité est déplacé dans `redaction/traite/`.
- Le dimanche, l'automatisation compose aussi « Le magazine de la semaine » à partir des articles de la semaine.

Écrivez `publier` seul sur une ligne des notes pour publier directement, sans brouillon (déconseillé).
Pour une page de la Gazette : écrivez `gazette : Le visage` (ou Article, L'histoire, L'entretien) en première ligne.
