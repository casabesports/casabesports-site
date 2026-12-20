# Consignes : Résultats et classements (pour Claude)

Mets à jour `contenus/sport.js` (objet `window.CASA_SPORT`, format décrit en tête du fichier) avec les **vraies** données
des équipes du Cotentin et de la Manche, à partir de sources publiques et gratuites. Dépôt : casabesports/casabesports-site.

## Sources (gratuites, publiques)
- Football : https://epreuves.fff.fr (Ligue de Football de Normandie : Régional 1, 2, 3 ; District de la Manche : D1, D2) et les pages clubs de fff.fr.
- Basketball : https://competitions.ffbb.com (Comité de la Manche, Ligue de Normandie : PNM, PNF, PRM).
- Handball : https://www.ffhandball.fr (compétitions Normandie / Manche).
- Rugby : https://competitions.ffr.fr (Ligue de Normandie).
- Volley-ball : https://www.ffvbbeach.org/ffvbapp/resu/ ; Water-polo / natation : https://ffn.extranat.fr.
- En secours : sites officiels des clubs. Pas de sites de paris, pas de données payantes, pas de contournement de connexion.

## Handball : import automatique (à lancer en premier)
- Lance `python3 outils/import_handball.py` (10 à 20 minutes, sources : pages publiques de ffhandball.fr).
  Il lit, dans cet ordre, la Manche, la Ligue de Normandie, le Calvados, l'Orne, l'Eure, la Seine-Maritime,
  puis les championnats nationaux où joue un club normand, et réécrit `contenus/sport-federations.js`
  (`window.CASA_SPORT_AUTO.Handball` : compétitions, classements complets, résultats et matchs à ±14 jours, clubs).
- Ne modifie pas ce fichier à la main et ne recopie pas le handball dans `contenus/sport.js`.
- S'il s'arrête avec un message d'erreur, le fichier n'est pas modifié : signale-le dans le compte rendu.
  **Passage du matin (vers 7 h)** : lance-le avec `--calendrier` (`python3 outils/import_handball.py --calendrier`). Il écrit
  en plus le calendrier complet de la saison de chaque compétition seniors dans `contenus/calendriers/<id>.json`
  (une journée déjà terminée n'est pas relue, une journée à venir est relue une fois par semaine : 10 à 30 minutes).
  Passage du soir : sans `--calendrier`.
- Puis lance `python3 outils/import_volley.py` (2 à 4 minutes, site de résultats FFVolley : comités de la Manche et du Calvados,
  puis Élite, Nationale 2 et Nationale 3 là où joue un club normand ; calendriers complets dans `contenus/calendriers/`).
- **Le lundi matin seulement** : lance aussi `python3 outils/import_joueurs_libres.py` (effectifs des clubs pros normands,
  Wikipédia/Wikidata, mis à jour après les transferts). S'il échoue, garde le fichier tel quel et signale-le.
- `node --check contenus/sport-federations.js` doit passer avant le commit, et chaque fichier de `contenus/calendriers/`
  doit être du JSON valide (`python3 -c "import json,glob;[json.load(open(f)) for f in glob.glob('contenus/calendriers/*.json')]"`).
- Ajoute `contenus/calendriers/` au commit (nouveaux fichiers compris).

## Football, basket, rugby : bloqués pour les robots
- FFF (epreuves.fff.fr, fff.fr, manche.fff.fr), FFBB (competitions.ffbb.com) et FFR refusent la lecture automatique
  (erreur 403 ou robots.txt). **Ne cherche pas à contourner** (pas de changement d'identité du navigateur, pas d'API cachée).
- Ces calendriers se saisissent dans Espace admin › Résultats › une compétition › « Importer un calendrier » :
  l'administrateur colle le texte de la page officielle ou un fichier .ics/.csv, voit l'aperçu et les doublons, puis publie.
- Ce qui est publié depuis l'admin reste prioritaire, mais tout match que tu ajoutes ensuite dans `contenus/sport.js`
  s'affiche quand même (et un score que tu trouves complète un match laissé « à venir » dans l'admin).

## Ce qu'il faut couvrir
- Toutes les compétitions où joue au moins une équipe première (seniors) d'un club listé dans `js/app.js` (`clubs`) ou dans `CASA_SPORT.clubs`.
- Pour chacune : classement complet (`tables[idComp]`), derniers résultats (14 jours) et prochains matchs (14 jours) dans `matches`.
- Ajoute la compétition dans `comps[Discipline]` avec un id court stable (ex. `r2-normandie-b`, `d1-manche`, `pnm-manche`) et un libellé lisible.
- Relie les équipes à leur fiche club via `teamClub` (nom affiché → id club). Nouveau club du Cotentin trouvé → ajoute-le dans `clubs`.
- Ids de match stables : `<idComp>-<AAAA-MM-JJ>-<dom>-<ext>` en minuscules sans accents.
- Meilleurs buteurs (`buteurs[idComp]` = `[{ joueur, team, buts }]`) : seulement quand une source publie les buteurs match par match (ex. comptes rendus « résultats et buteurs » de National 1). Additionne les buts des matchs lus, ajoute aux totaux déjà présents sans compter deux fois un même match, et ne touche pas aux lignes saisies par la rédaction. Pas de source → ne rien ajouter.
- Renseigne `source` (URL de la page lue) sur chaque match, `sources` (liste des URL utilisées) et `maj` (date ISO actuelle).

## Règles
- **Aucune donnée inventée ni estimée.** Une source inaccessible → garde les données existantes de cette compétition telles quelles.
- Retire les matchs « up » passés depuis plus de 2 jours sans score connu.
- `node --check contenus/sport.js` doit passer.
- Rien de changé → pas de commit. Sinon commit sur `main` « Résultats et classements : <date> » puis `git push origin main`.
- Compte rendu final court en français : compétitions mises à jour, nombre de calendriers complets, sources inaccessibles.
