# BE+ Entraînements (Ma trajectoire › Entraînements)

Séances au poids du corps, en intérieur ou en extérieur, guidées pas à pas.

## Ce que voit l'athlète
- **4 questions pour commencer** : objectif, lieu (intérieur, extérieur, les deux), niveau, temps disponible.
- **Sa séance du jour**, choisie selon ses réglages et ses dernières séances (ou la prochaine séance de son programme).
- **Ma semaine** : séances, minutes, charge (durée × effort) et une barre par jour.
- **Les séances gratuites** (filtre Intérieur / Extérieur) et **la bibliothèque de 22 exercices** dessinés et animés, avec consignes, version plus facile et plus dure.
- **Les programmes BE+** (6 à 8 semaines) : inclus dans l'abonnement BE+, sans supplément. Les non-abonnés voient le bouton « Découvrir BE+ ».
- **Le parcours de récupération** (5 étapes après la séance) et l'annonce du **suivi par un coach** (en préparation).

## La séance guidée
Échauffement de 3 minutes, minuteur, repos, bips (coupables), écran gardé allumé. À la fin : effort ressenti (1 à 10) et « Trop facile / Bien / Trop dur ».
- La séance est ajoutée à **Forme et charge** (type « Poids du corps »).
- Programme : il avance d'une séance ; une semaine jugée trop dure est refaite ; une semaine trop facile conseille les versions plus dures.
- Hors programme : deux séances « trop faciles » de suite font monter d'un niveau, deux « trop dures » font descendre.

## Santé
Avant la première séance, 5 questions oui / non. Les réponses ne sont **pas** enregistrées (seulement la date). Un « oui » conseille l'avis d'un médecin.

## Modifier les séances et les programmes
Admin › Contenus du site › **Entraînements BE+** (fichier `contenus/entrainements.js`). Les exercices et leurs dessins sont dans `js/entrainements.js`.

## Données
Dans le suivi de Ma trajectoire (`entr`) : sur l'appareil, et copiées dans le compte si l'athlète est connecté (table `athlete_trajectoire` déjà existante). **Aucun SQL à lancer.**

## Étape suivante
Suivi par un coach (rôle « Coach BE+ » donné par l'admin, carte professionnelle d'éducateur sportif obligatoire pour un coach payé, partage choisi par l'athlète, échanges en discussion privée), payant à part.
