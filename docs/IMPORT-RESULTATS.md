# Importer résultats, classements, calendriers et stats (capture, texte ou fichier)

Pour les disciplines sans mise à jour automatique (football, basket, rugby…), dans **Espace admin › Résultats** :

1. Choisissez (ou ajoutez) la compétition.
2. En bas, bloc **« 4. Importer »** : choisissez une ou plusieurs **captures d'écran** (classement, résultats, calendrier, stats d'un match), un **fichier** (PDF, Excel .xlsx/.xls/.ods, Word .docx/.odt, .csv, .txt, agenda .ics, page web .html) ou **collez le texte** copié d'une page. Sur ordinateur : glisser-déposer ou Ctrl+V d'une capture dans la zone de texte.
3. Le texte lu s'affiche : corrigez une faute de lecture si besoin, puis « Relire ».
4. Le site devine le type (matchs, classement ou stats) ; vous pouvez le changer dans le menu.
5. Aperçu modifiable : noms d'équipes (rapprochés des équipes déjà connues, « lu : … » indique ce qui a été lu), scores, colonnes du classement (menus au-dessus des colonnes), cases à cocher.
6. « Ajouter » met les données dans le brouillon. Vérifiez avec **Aperçu sur le site**, puis **Enregistrer et publier**.

## Comment c'est lu
- Captures et PDF scannés : Tesseract.js (français), directement dans le navigateur, gratuit, rien n'est envoyé ailleurs. Fichiers dans `js/vendor/tesseract-7.0.0/` (chargés seulement à la première capture, environ 5 Mo).
- PDF avec texte : pdf.js. Tableurs : SheetJS (`js/vendor/xlsx-0.18.5/`). Word/LibreOffice : lecteur intégré.
- Code : `js/import-resultats.js` (lecture des fichiers, classement, stats) et `js/import-calendrier.js` (matchs) ; écran dans `js/admin.js` (`spImport`).

## Règles
- Rien n'est inventé : une ligne illisible est signalée, jamais complétée. Une case illisible d'un classement est marquée « à vérifier ». La différence de buts n'est calculée que si BP et BC sont lus.
- « Remplacer tout le classement » (par défaut) ou « Mettre à jour seulement ces équipes ».
- Les stats d'un match s'ajoutent à un match existant de la compétition (première valeur = domicile).

## Lien d'une page (remplissage automatique)
- Collez l'adresse de la page dans le champ « Lien de la page » puis « Lire » (zone de texte vide). Le site en ligne lit la page (fonction Cloudflare `functions/api/lire-page.js`, adresse `/api/lire-page`, réservée à l'administrateur), en tire matchs / classement / stats (tableaux, données schema.org SportsEvent), puis montre l'aperçu habituel.
- Le lien est gardé sur la compétition : bouton « ↻ Mettre à jour depuis ce lien » pour les fois suivantes.
- La fonction respecte robots.txt et le refus du site (403…), se présente comme « CasaBesports-lecteur », ne lit que des pages publiques. **FFF, FFBB, FFR refusent la lecture automatique** et leurs pages s'affichent par JavaScript : le site le dit simplement et propose le copier-coller ou la capture. Handball et volley : déjà automatiques.
- Ne fonctionne que sur le site en ligne (pas sur une copie locale sans fonctions).

## Clubs créés d'office
- À l'ajout de matchs ou d'un classement, chaque équipe sans club sur le site (même discipline) crée un club dans `CASA_SPORT.clubs` (id, nom sans « 2 », « B », « U17 »…, discipline), relié par `teamClub`. Case à décocher dans l'aperçu. Publié avec « Enregistrer et publier » ; ville, logo et infos se complètent dans Contenus du site › Clubs. Aucune donnée de joueur.

## Dossier entier et fichiers JSON
- « ＋ Importer un dossier entier » : tous les fichiers lisibles du dossier sont lus d'un coup.
- Un fichier .json au format BE+ (comps, tables, matches) est ajouté directement au brouillon. Format et modèle : docs/MISE-A-JOUR-TERRAIN.md.
