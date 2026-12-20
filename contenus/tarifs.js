/*
 * Casa Besports — les tarifs affichés pour les professionnels (pages Partenaires et Casa PRO).
 * Ces prestations se règlent sur devis et facture (pas de paiement en ligne) : le bouton ouvre le formulaire de contact,
 * sujet déjà rempli. Les abonnements payables en ligne sont dans abonnements.js et offres-pro.js.
 * prix : texte affiché tel quel (« 120 € ») · unite : « HT », « TTC » ou vide · d : précision sous le titre.
 * Grille du 2026-11-22, calculée sur le temps de travail et le matériel (docs/OFFRES.md).
 * Modifiable depuis l’espace administrateur (Contenus du site › Tarifs pros). Une version modifiée en ligne passe avant ce fichier.
 *
 * Partenaires : tableau « côte à côte » de la page Partenaires (proposition validée le 2026-12-14).
 *  - niveaux[] : pourqui (phrase sous le nom), clubsMax (clubs affichés : 0 = sans limite), bilan (niveau du bilan mensuel), perks (résumé ailleurs).
 *  - remiseFondateur : pourcentage retiré au prix mensuel pour afficher « Fondateur : 27,30 € ».
 *  - comparatif[] : un groupe = { groupe, note, lignes }. Une ligne = { t, d, v: [Club, Or, Platinum] }.
 *    Dans v : "✓" = coche · "—" ou "" = rien · tout autre texte est écrit tel quel ; « | » ajoute une précision en petit dessous.
 *  - valeur : ligne « Si vous l’achetiez à la carte » (une valeur par niveau, "—" si rien).
 */
window.CASA_TARIFS = {
  "partenaires": {
    "titre": "Devenir partenaire",
    "intro": "Votre commerce au cœur du sport local : sur le site, dans l’application, dans La Gazette et sur nos réseaux. Engagement d’un an, paiement au mois ou à l’année (2 mois offerts). Chaque mois, vous recevez votre bilan.",
    "fondateur": "Tarif fondateur : −30 % la première année pour les 10 premiers partenaires.",
    "remiseFondateur": 30,
    "etapes": ["Choisissez un pack", "Cochez les clubs que vous soutenez", "Recevez votre bilan chaque mois"],
    "niveaux": [
      {
        "id": "Club",
        "nom": "Partenaire Club",
        "pourqui": "Être vu des sportifs du coin",
        "clubsMax": 1,
        "bilan": "L’essentiel",
        "mois": "39 €",
        "an": "390 €",
        "unite": "HT",
        "perks": [
          "Fiche complète : adresse, horaires, téléphone, liens",
          "Votre logo sur la page Partenaires",
          "Liens suivis vers votre site et votre application",
          "Votre avantage affiché aux abonnés BE+",
          "Une mention par mois dans La Gazette"
        ]
      },
      {
        "id": "Or",
        "nom": "Partenaire Or",
        "pourqui": "Devenir la marque d’un sport",
        "clubsMax": 3,
        "bilan": "Complet",
        "mois": "99 €",
        "an": "990 €",
        "unite": "HT",
        "recommande": true,
        "perks": [
          "Tout le niveau Club",
          "« Présenté par » sur les résultats d’un sport",
          "Encart dans les articles de ce sport",
          "Une demi-page dans La Gazette chaque trimestre",
          "Une publication Instagram par mois"
        ]
      },
      {
        "id": "Platinum",
        "nom": "Partenaire Platinum",
        "pourqui": "Être LA marque du sport local",
        "clubsMax": 0,
        "bilan": "Complet + point trimestriel",
        "mois": "249 €",
        "an": "2 490 €",
        "unite": "HT",
        "perks": [
          "Tout le niveau Or, sur tous les sports",
          "Seul partenaire de votre secteur",
          "Une page pleine dans La Gazette chaque mois",
          "Une vidéo de marque d’une minute par an",
          "Un trophée des Trophées BE+ à votre nom"
        ]
      }
    ],
    "comparatif": [
      { "groupe": "Sur le site et l’application", "note": "", "lignes": [
        { "t": "Fiche complète", "d": "adresse, horaires, téléphone, liens", "v": ["✓", "✓", "✓"] },
        { "t": "Logo sur le tableau des partenaires", "d": "", "v": ["Standard", "Plus grand", "Le plus grand|en tête du tableau"] },
        { "t": "Liens suivis vers votre site et votre appli", "d": "", "v": ["✓", "✓", "✓"] },
        { "t": "Votre avantage affiché aux abonnés BE+", "d": "", "v": ["✓", "✓", "✓"] },
        { "t": "« Présenté par » sur les résultats", "d": "", "v": ["—", "1 sport", "Tous les sports"] },
        { "t": "Encart dans les articles", "d": "", "v": ["—", "Articles de ce sport", "Tous les articles"] }
      ] },
      { "groupe": "Dans La Gazette", "note": "par an", "lignes": [
        { "t": "Mention du partenaire", "d": "", "v": ["12", "12", "12"] },
        { "t": "Demi-page", "d": "", "v": ["—", "4|1 par trimestre", "—"] },
        { "t": "Page pleine", "d": "", "v": ["—", "—", "12|1 par mois"] }
      ] },
      { "groupe": "Réseaux et vidéo", "note": "par an", "lignes": [
        { "t": "Publication Instagram", "d": "", "v": ["—", "12", "12"] },
        { "t": "Vidéo de marque d’une minute", "d": "", "v": ["—", "—", "1"] }
      ] },
      { "groupe": "Les clubs que vous soutenez", "note": "", "lignes": [
        { "t": "Votre logo sur la page du club", "d": "bandeau « Ils soutiennent le club »", "v": ["1 club", "3 clubs", "Sans limite|+ partenaire principal"] }
      ] },
      { "groupe": "Exclusivité et événements", "note": "", "lignes": [
        { "t": "Seul partenaire de votre secteur", "d": "", "v": ["—", "—", "✓"] },
        { "t": "Un trophée des Trophées BE+ à votre nom", "d": "", "v": ["—", "—", "✓"] }
      ] },
      { "groupe": "Votre bilan chaque mois", "note": "", "lignes": [
        { "t": "Vues, clics, appels, clubs soutenus", "d": "dans votre espace partenaire et par e-mail", "v": ["L’essentiel", "Complet", "Complet|+ point avec nous chaque trimestre"] }
      ] }
    ],
    "valeur": { "t": "Si vous l’achetiez à la carte", "d": "Gazette, « Présenté par », Instagram, vidéo", "v": ["—", "2 520 € / an", "plus de 4 400 € / an"] },
    "carte": [
      { "t": "Page pleine dans La Gazette", "d": "Un numéro, 31 pages, liseuse et papier", "prix": "150 €", "unite": "HT" },
      { "t": "Demi-page dans La Gazette", "d": "", "prix": "90 €", "unite": "HT" },
      { "t": "« Présenté par » les résultats du week-end", "d": "Un sport, pendant un mois", "prix": "120 €", "unite": "HT" },
      { "t": "Publication Instagram sponsorisée", "d": "Post ou story dans la charte BE+", "prix": "60 €", "unite": "HT" },
      { "t": "Création de votre visuel publicitaire", "d": "Encart Gazette ou bannière du site", "prix": "60 €", "unite": "HT" },
      { "t": "Vidéo promotionnelle d’une minute", "d": "Une demi-journée de tournage et le montage", "prix": "450 €", "unite": "HT" },
      { "t": "Soirée match dans votre établissement", "d": "Le Direct BE+ sur votre écran avec l’habillage BE+, annonce sur le site et nos réseaux, votre adresse dans « Regarder ensemble »", "prix": "90 €", "unite": "HT la soirée" },
      { "t": "Saison de soirées match", "d": "10 soirées au choix dans la saison, affiche de la saison offerte", "prix": "690 €", "unite": "HT" }
    ]
  },
  "clubs": {
    "titre": "Couverture média du club",
    "intro": "Des contenus prêts à partager à vos licenciés et à vos sponsors.",
    "lignes": [
      { "t": "Reportage d’un match", "d": "Article et 15 photos, publiés sur le site et cédés au club", "prix": "120 €", "unite": "TTC" },
      { "t": "Résumé vidéo de 2 à 3 minutes", "d": "Tournage du match et montage", "prix": "220 €", "unite": "TTC" },
      { "t": "Portrait vidéo d’une minute trente", "d": "Club, joueur, bénévole : pour les réseaux et les sponsors", "prix": "290 €", "unite": "TTC" },
      { "t": "Pack saison", "d": "4 reportages, 1 résumé vidéo et 1 portrait (au lieu de 990 €)", "prix": "690 €", "unite": "TTC" },
      { "t": "Interview express", "d": "Un joueur ou le coach au bord du terrain, 1 minute 30 sous-titrée", "prix": "80 €", "unite": "TTC" },
      { "t": "Grand entretien « Masterclass »", "d": "20 minutes filmées avec un joueur, un coach ou un dirigeant, et l’article qui l’accompagne", "prix": "350 €", "unite": "TTC" },
      { "t": "Épisode « Inside vestiaire »", "d": "Avant-match, causerie, coulisses et vie du club, tourné avec l’accord du club et des joueurs", "prix": "350 €", "unite": "TTC" },
      { "t": "Communication du club au mois", "d": "8 visuels (résultats, affiches, annonces), 1 reportage et 1 vidéo courte pour vos réseaux", "prix": "390 €", "unite": "TTC par mois" },
      { "t": "Recherche de sponsors", "d": "Nous trouvons et présentons des entreprises au club, et suivons le contrat. Rien à payer si rien n’est signé", "prix": "15 %", "unite": "du contrat signé" }
    ],
    "astuce": "Un commerce partenaire peut offrir Club PRO ou le pack saison à « son » club : son logo apparaît alors dans la vitrine du club."
  },
  "collectivites": {
    "titre": "Couverture d’événements",
    "intro": "Communes, Agglo, offices des sports, comités, organisateurs de courses et de tournois.",
    "lignes": [
      { "t": "Demi-journée", "d": "Article, galerie photo, 20 photos HD cédées", "prix": "350 €", "unite": "HT" },
      { "t": "Journée", "d": "Tout la demi-journée, et un résumé vidéo de 2 minutes", "prix": "650 €", "unite": "HT" },
      { "t": "Convention de saison", "d": "Agenda, 6 reportages, une page Gazette par mois, résultats de la commune", "prix": "dès 2 400 €", "unite": "HT par an" },
      { "t": "Organisation d’un événement sportif", "d": "Conception, recherche de partenaires, communication et couverture vidéo, sur devis", "prix": "dès 1 500 €", "unite": "HT" }
    ]
  },
  "marees": {
    "titre": "Les Trophées BE+",
    "intro": "La soirée des trophées du sport du Cotentin.",
    "lignes": [
      { "t": "Parrain d’un trophée", "d": "Le trophée porte votre nom, vous le remettez sur scène, 2 places", "prix": "300 €", "unite": "HT" },
      { "t": "Partenaire principal de la soirée", "d": "Votre nom sur l’affiche, la page des trophées et la vidéo, 10 places", "prix": "1 500 €", "unite": "HT" },
      { "t": "Entrée du public", "d": "Gratuite pour les abonnés BE+ à l’année, selon la place dans la salle", "prix": "8 €", "unite": "TTC" }
    ]
  },
  "sportifs": {
    "titre": "Pour les sportifs",
    "intro": "Votre parcours, mis en forme.",
    "lignes": [
      { "t": "Profil joueur", "d": "Fiche reliée à votre club, avec votre accord (et celui d’un parent pour les mineurs)", "prix": "Gratuit", "unite": "" },
      { "t": "CV Casa certifié", "d": "Votre CV dans la charte du média, relu et certifié par l’équipe", "prix": "19 €", "unite": "TTC" },
      { "t": "Vidéo de recrutement", "d": "2 minutes de vos meilleures actions, montées à partir de vos vidéos de match", "prix": "79 €", "unite": "TTC" },
      { "t": "Suivi médiatique au mois", "d": "Vos temps forts en vidéo, 2 contenus pour vos réseaux et votre profil tenu à jour", "prix": "129 €", "unite": "TTC par mois" },
      { "t": "Suivi médiatique de la saison", "d": "Le suivi au mois pendant 10 mois, et le portrait vidéo de fin de saison", "prix": "890 €", "unite": "TTC" }
    ]
  }
};
