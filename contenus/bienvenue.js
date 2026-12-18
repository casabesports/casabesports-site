/*
 * Casa Besports — l'accueil de bienvenue (5 écrans qui présentent l'application à la première visite).
 * Modifiable depuis l'espace administrateur (Contenus du site › Accueil de bienvenue). Une version modifiée en ligne passe avant ce fichier.
 * - actif : false = l'accueil ne s'ouvre plus tout seul (il reste accessible par le lien « Bienvenue en 5 écrans » en bas de page).
 * - style : la présentation, au choix « plein » (photo plein écran), « vitrine » (téléphone et étiquettes) ou « clair » (photo + fiche claire).
 * - version : augmentez ce nombre (2, 3…) pour remontrer l'accueil une fois à tout le monde, par exemple après de grosses nouveautés.
 * - Chaque écran : surtitre (petite ligne en capitales), titre (les *mots entre astérisques* s'affichent en gras), texte (la phrase courte du style « plein »), points (3 ou 4 phrases courtes ; le début avant « : » s'affiche en gras),
 *   ou (où trouver la rubrique), page (la rubrique ouverte par le bouton : live, news, videos, clubs, vestiaire, clubhouse, account, jeux, offers, app…)
 *   bouton (texte du bouton ; vide = pas de bouton),
 *   photo (image de fond, styles « plein » et « clair ») et ecran (capture affichée dans le téléphone, style « vitrine »). Gardez 5 écrans : les dessins suivent l'ordre.
 */
window.CASA_BIENVENUE = {
  actif: true,
  style: 'plein',
  version: 1,
  slides: [
    {
      surtitre: 'Le Terrain',
      titre: 'Tout le *sport local*, dès le *coup de sifflet*.',
      texte: 'Résultats, classements et calendrier de toute la saison, la météo des terrains en direct et les clubs autour de vous.',
      points: [
        'Résultats et classements : football, basket, handball, volley… mis à jour matin et soir.',
        'Calendrier de la saison : les prochains matchs de vos équipes, tous niveaux.',
        'Météo en direct : quatre villes du Cotentin, pour savoir si ça joue.',
        'Autour de moi : les clubs, stades et rendez-vous près de chez vous.'
      ],
      ou: 'Barre du bas › Terrain',
      page: 'live',
      bouton: 'Ouvrir Le Terrain',
      photo: 'assets/gz_cover.jpg',
      ecran: 'assets/bienvenue/ecran-terrain.jpg'
    },
    {
      surtitre: 'Actus et Vidéos',
      titre: 'L’info *locale*, à lire, voir et *écouter*.',
      texte: 'Les articles de la rédaction, La Gazette du Cotentin chaque mois, les vidéos, Le Direct BE+ et le podcast.',
      points: [
        'Les articles : récits, interviews et coulisses écrits par la rédaction.',
        'La Gazette du Cotentin : le magazine du mois, 31 pages à feuilleter.',
        'Vidéos et Le Direct BE+ : les résumés et des matchs retransmis en direct.',
        'Le podcast : réactions de joueurs et de coachs, à écouter partout.'
      ],
      ou: 'Barre du bas › Actus et Vidéos',
      page: 'news',
      bouton: 'Lire les actus',
      photo: 'assets/a_bluesquad.jpg',
      ecran: 'assets/bienvenue/ecran-actus.jpg'
    },
    {
      surtitre: 'Clubs',
      titre: 'Suivez vos *clubs* de *près*.',
      texte: 'La fiche de chaque club, son actualité en premier, les cartes joueurs à collectionner, le handisport et le sport adapté.',
      points: [
        'La fiche de chaque club : niveau, stade, joueurs, résultats.',
        'Suivre un club : son actualité remonte en premier pour vous.',
        'Albums et cartes joueurs : collectionnez les effectifs de vos clubs.',
        'Handisport et sport adapté : les clubs qui accueillent tout le monde.'
      ],
      ou: 'Barre du bas › Clubs',
      page: 'clubs',
      bouton: 'Voir les clubs',
      photo: 'assets/img_fe51d409.jpg',
      ecran: 'assets/bienvenue/ecran-clubs.jpg'
    },
    {
      surtitre: 'Vestiaire et Club House',
      titre: 'La *vie d’équipe*, au même *endroit*.',
      texte: 'Planning, présences et covoiturage au Vestiaire, les causeries du coach avant le match et vos discussions entre amis.',
      points: [
        'Le Vestiaire : planning, présences et covoiturage des parents.',
        'Les causeries : la compo, les remplaçants et la tactique du coach avant le match.',
        'Les discussions : vos groupes entre amis, ouverts, à huis clos ou privés.',
        'La loupe : retrouvez un coéquipier ou un correspondant par son nom.'
      ],
      ou: 'Barre du bas › Vestiaire · Clubs › Club House',
      page: 'vestiaire',
      bouton: 'Entrer au Vestiaire',
      photo: 'assets/a_fceh.jpg',
      ecran: 'assets/bienvenue/ecran-vestiaire.jpg'
    },
    {
      surtitre: 'Mon espace et BE+',
      titre: 'Votre *appli*, à *votre façon*.',
      texte: 'Mon espace, Ma compo en réalité augmentée, les Jeux et leurs cadeaux, l’abonnement BE+ et ses avantages partenaires.',
      points: [
        'Mon espace : profil, Mon quotidien, Ma trajectoire et vos notifications.',
        'Le menu Plus : Ma compo en réalité augmentée, les Jeux et leurs cadeaux, le podcast.',
        'L’abonnement BE+ : contenus réservés, carte membre et avantages chez les partenaires.',
        'L’application : gratuite, sans store, sur téléphone et ordinateur.'
      ],
      ou: 'Pastille du compte › Mon espace · menu ☰ Plus',
      page: 'app',
      bouton: 'Installer l’application',
      photo: 'assets/gz_scarf.jpg',
      ecran: 'assets/bienvenue/ecran-espace.jpg'
    }
  ]
};
