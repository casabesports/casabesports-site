# Mise à jour du Terrain (espace réservé à l'équipe)

Un seul endroit pour tenir Le Terrain à jour dans toutes les disciplines, et le confier aux équipes BE+.

## Qui y a accès
- L'administrateur : Espace admin › **Mise à jour du Terrain**, **Résultats**, **Effectifs et staffs**.
- Une personne de l'équipe : dans Espace admin › Abonnés, donnez-lui l'étiquette Rédacteur ou Chef d'édition, puis **Outils réservés › Mise à jour du Terrain**. Elle voit alors un bouton **✎ Mettre à jour** sur Le Terrain, qui ouvre seulement ces trois onglets. Rien d'autre de l'administration.
- Côté serveur (à lancer **une fois**) : Supabase › SQL Editor › New query, collez `supabase/terrain-equipe.sql`, Run. Sans lui, la personne voit l'espace mais ne peut pas publier.

## La démarche (4 étapes)
1. Choisir la discipline (« Auto » = handball et volley, mis à jour seuls deux fois par jour).
2. Ouvrir la source officielle : chaque discipline a ses liens rangés en **Résultats, Agenda, Calendrier, Classement, Clubs**, avec ce qu'il faut faire sur la page.
3. Récupérer les données : copier toute la page, capture d'écran, PDF, tableur, .ics ou .json.
4. « Importer dans … » ouvre la compétition (onglet Résultats) : déposer les fichiers ou **un dossier entier**, vérifier l'aperçu, « Enregistrer et publier ».

Rythme conseillé : dimanche soir ou lundi matin (résultats et classements), jeudi (agenda du week-end), début de saison (calendriers complets, effectifs et staffs).

## Les liens
- Fichier `contenus/sources-terrain.js` (`CASA_SOURCES_TERRAIN`). Seulement des sites officiels, ou des sources de presse marquées comme telles.
- Bouton « Modifier les liens » : ajouter, corriger, déplacer un lien, ajouter une discipline. La version en ligne passe avant le fichier et est partagée avec toute l'équipe.

## Fichier JSON au format BE+ (résultats)
Ajouté directement au brouillon, sans relecture : `comps` (par discipline), `tables` (classement par compétition), `matches` (`comp`, `date` AAAA-MM-JJ, `time`, `home`, `away`, `hs`, `as` ; scores vides = match à venir). Un match déjà saisi reçoit seulement son score ; un match déjà lu automatiquement n'est pas doublé. Modèle à télécharger dans l'espace. Tout autre JSON est lu comme un tableau (aperçu habituel).

## Effectifs, staffs et direction
- Par club : **Direction** (bureau), **Staff** (avec l'équipe concernée), **Joueurs** (numéro, poste, équipe). Publiés dans `CASA_CLUBS[].equipeClub` (groupe Direction / Staff) et `CASA_JOUEURS` ; visibles sur la page du club (onglets Effectif, Staff et bureau).
- Import : tableur, .csv, texte collé, .json, ou dossier entier. Colonnes reconnues : club, type (joueur / staff / direction), prenom, nom, fonction_ou_poste, equipe, numero, mineur, accord. Sans colonne « type », la fonction suffit (Président → Direction, Entraîneur → Staff, sinon Joueur). Modèles .csv et .json dans l'onglet.
- Règles (RGPD) : un joueur n'est affiché que si **Accord** est coché (accord écrit du joueur, ou de ses parents s'il est mineur ; `accord: false` = caché). Un mineur est affiché « Prénom N. », sans photo. Équipe de jeunes (U17, cadets…) : « Mineur » est coché d'office. Une date de naissance importée sert seulement à cocher « Mineur » : elle n'est jamais gardée.

## Fichiers
`js/poste-terrain.js` (écrans), `js/admin.js` (onglets, mode réservé, import JSON et dossier), `contenus/sources-terrain.js`, `supabase/terrain-equipe.sql`, `functions/api/lire-page.js` (lecture d'un lien ouverte aux personnes autorisées).
