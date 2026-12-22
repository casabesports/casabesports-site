# Espaces partenaires BE+ (A2I, CCCIBW, KINSEMY Agency, KINSEMI) : mise en service pas à pas

Chaque partenaire stratégique a sa page : `#/espace/a2i`, `#/espace/cccibw`, `#/espace/kinsemy`, `#/espace/kinsemi`.
La liste des espaces ouverts est à `#/espaces`.

**Rien ne devient public tout seul.** Une page suit l'état de son module (Espace admin › Écosystème BE+ › Modules).
En « Projet », vous seul la voyez.

## 1. Lancer le script (une seule fois, 2 minutes)

Il faut avoir lancé `supabase/ecosysteme.sql` avant.

1. Ouvrez [supabase.com](https://supabase.com), connectez-vous, ouvrez le projet Casa Besports.
2. Menu de gauche : **SQL Editor**, puis **New query**.
3. Sur GitHub, ouvrez `supabase/espaces-partenaires-eco.sql`, cliquez « Copy raw file », collez tout dans Supabase.
4. Cliquez **Run**. Le message « Success » s'affiche.

Le script peut être relancé sans risque. Il ne change pas l'état des modules.

## 2. Ouvrir et remplir un espace

1. Espace admin › **Écosystème BE+** › **Modules** › bouton **« Ouvrir et gérer l'espace A2I »** (ou CCCIBW…).
2. Sur la page, bouton **« Gérer l'espace »** :
   - **Présentation et réglages** : accroche, texte, site officiel, logo, contact. Saisissez seulement ce que le partenaire a validé.
     Tant que ce n'est pas rempli, le public ne voit aucun texte sur le partenaire (seulement la description du service).
   - **Organisation reliée** : choisissez l'organisation créée dans Écosystème BE+ › Organisations.
     Ses membres verront, selon leurs permissions : *Prospects* (demandes dont la personne a accepté le partage),
     *Projets* (proposer un contenu, publié seulement après votre validation), *Statistiques* (chiffres sans données personnelles).
   - **Contenus** : épisodes de série, fiches pratiques, webinaires, conférences, masterclass, événements, appels à projets,
     opportunités, portraits, interviews, offres partenaires, trophée. Un contenu reste en brouillon tant que vous ne cliquez pas « Publier ».
     Cochez « Contenu sponsorisé » pour afficher la mention « Partenariat ».
   - **Demandes et prospects** : filtres, sélection multiple, changement de statut, note interne, export CSV,
     **« Inscrire au registre »** (crée la ligne dans le registre des intermédiations), **« Purger les anciennes »** (plus de 3 ans).
   - **Annuaire** (CCCIBW) : publier ou refuser les fiches. Pour un correspondant, activez aussi son rôle
     « Correspondant international » dans Écosystème BE+ › Rôles et accès.
   - **Chiffres** : demandes par type, statut et origine (lien, QR code, notification).
3. Quand l'offre est validée (sondage) et le contrat signé : passez le module en « Expérimentation » (testeurs), puis « Disponible ».

## 3. Ce que contient chaque espace

| Espace | Rubriques |
| --- | --- |
| A2I | Série « Devenir propriétaire », Éducation financière, Webinaires, Simulateur indicatif, Mon projet (qualification + rendez-vous), Offres partenaires, Mes demandes |
| CCCIBW | Filtre par région, Le sport qui relie, Interviews et portraits, Annuaire, Opportunités internationales, Détection à distance (lien vers POTENTIEL), Relations clubs Europe–Afrique, Correspondants, Conférences et masterclass, Appels à projets, Trophée de l'initiative diaspora, Événements, Mobilités, Mes demandes |
| KINSEMY Agency, KINSEMI | Présentation, offres ou projets, contact, Mes demandes. Les prestations et le financement s'ajoutent par `CasaEspaces.ajouterRubrique()` |

**Ajouter une région** (Amérique, Asie…) : Supabase › Table editor › `be_regions` › Insert row (identifiant en minuscules, nom).
Elle apparaît tout de suite dans le filtre et les formulaires, sans toucher au code.

**Ajouter un partenaire** : une entrée dans `contenus/espaces-partenaires.js` + un module de famille « partenaire » avec le même identifiant.

## 4. Règles tenues par la base (pas seulement par le site)

- Rien n'est lisible du public tant que le module n'est pas ouvert.
- Un partenaire voit seulement les demandes de son espace, et seulement si la personne a coché le partage. Il ne change que le statut de suivi et sa note.
- Un partenaire ne publie rien lui-même : ses contenus restent en brouillon et sont toujours marqués « Partenariat ».
- Les demandes passent par une fonction contrôlée : accord de conservation obligatoire, e-mail ou téléphone sans compte, 10 demandes par heure au plus.
- Les demandes sont gardées 3 ans au plus (durée habituelle de la prospection), puis supprimées par « Purger les anciennes ».
- Un mineur ne peut pas se référencer dans l'annuaire : les jeunes passent par POTENTIEL avec accord parental.
- Les modifications et suppressions de demandes et de fiches sont inscrites dans le journal (Écosystème BE+ › Journal).
- Une mise en relation A2I inscrite au registre est marquée « réglementée » : aucune rémunération ne peut y être saisie sans la case « Validation juridique ».

## 5. Cadre réglementaire A2I : à faire valider par un juriste avant toute rémunération

Ce qui suit est une synthèse pour préparer le rendez-vous avec un juriste, pas un avis juridique.

**Trois activités à ne pas confondre**

| Activité | Ce que BE+ fait | Statut nécessaire |
| --- | --- | --- |
| Information et mise en relation simple | Publier des contenus, transmettre les coordonnées d'une personne qui l'a accepté | Aucun statut particulier si BE+ ne fait rien de plus |
| Intermédiation en crédit (IOBSP) | Présenter, proposer ou aider à conclure un crédit, préparer le dossier, à titre habituel et contre rémunération | Immatriculation ORIAS, capacité professionnelle, assurance (art. L. 519-1 et suivants du Code monétaire et financier) |
| Conseil réglementé et courtage, transaction immobilière | Conseiller sur un financement ou un placement, négocier une vente | Statut du partenaire (courtier, conseiller en investissements financiers, agent immobilier avec carte professionnelle, loi Hoguet) |

**Points relevés**

- L'« indicateur » (art. R. 519-2 du Code monétaire et financier) peut donner le nom d'un établissement ou d'un courtier et transmettre les coordonnées d'un client, et peut toucher une commission d'apport. Il ne peut pas toucher une part de la commission d'intermédiation. S'il fait plus (simulation personnalisée, aide au dossier, collecte de pièces), il devient intermédiaire et doit être immatriculé ([source](https://www.simonnetavocat.fr/apporteur-daffaires-indicateur-sous-traitant-en-credit-a-partir-de-quel-acte-faut-il-etre-inscrit-a-lorias/)). Ces règles ont été modifiées récemment : faites vérifier la version en vigueur.
- Le **simulateur** de l'espace A2I est pédagogique : la personne saisit son propre taux, rien n'est enregistré, aucun établissement n'est nommé. Faites quand même valider qu'il ne fait pas de BE+ un intermédiaire. Il peut être masqué en un clic (Gérer l'espace › Présentation et réglages).
- Une rémunération de BE+ liée à une **vente immobilière** relève de la loi Hoguet : à faire valider avant tout contrat.
- Une recherche « A2I » n'a rien donné de vérifiable : le statut réglementaire d'A2I (ORIAS, carte professionnelle) est à demander au partenaire et à noter dans Écosystème BE+ › Organisations.

**Modes de rémunération à étudier avec le juriste, du plus simple au plus encadré**

1. Forfait de visibilité ou de contenus sponsorisés (série, webinaires), sans lien avec les crédits signés.
2. Abonnement de l'organisation à l'espace (prospects, chiffres), sans lien avec les crédits signés.
3. Commission d'apport par contact transmis avec accord, dans les limites du statut d'indicateur.
4. Toute commission sur les crédits ou ventes conclus : seulement avec un statut adapté et après validation.

## 6. CCCIBW : à préciser avec le partenaire

- La page CCCIBW citée dans le cahier des charges n'existe pas dans le dépôt du site. Son adresse a été demandée.
  Dès qu'elle est connue, reprenez son texte validé dans « Présentation et réglages ».
- Les échanges entre recruteurs et sportifs passent par BE+ Détection et POTENTIEL (recruteurs habilités, accord parental pour les mineurs).
  Aucun transfert ni contrat sportif n'est organisé dans l'espace.
