/* ================================================================
   « À PROPOS » (visite du phare au défilement) ET PAGE « CULTURE » (titre et lieux de culture)
   Modifiable ici ou dans Espace admin › Contenus du site › Visites À propos et Culture.
   - modeApropos (présentation de l'À propos) : 'feuille' = « La feuille de match » (contenus/apropos-feuille.js, sans photo) ;
     'gravure' = « La Chronique » autour de la gravure de la cité face à la mer (page de livre,
     planches, loupe, trois tours du rempart) ; 'immersion' = plein écran bleu nuit et or (photos en duotone) ;
     'phare' = la visite sur le plan du phare (réglages ci-dessous).
   - gravureImage : l'image principale de l'À propos (ouverture de la Chronique et de l'Immersion).
     gravureLegende : la légende écrite sous la gravure ; gravureCredit : auteur, source ou licence (à compléter).
   - photos (À propos) : true = la photo de chaque étape est accrochée sur le plan (tableau, cadre suspendu, affiche) ;
     false = le plan seul, sans photo.
   - x, y : le point du plan où la caméra se pose, en pixels de l'image (941 de large, 1672 de haut ;
     x = 0 à gauche, y = 0 en haut). zoom : 1 = tout le plan, 3 = de près.
   - cadre : style de la photo (automatique, suspendue, tableau, affiche).
   - À propos : les textes restent dans contenus/apropos.js ; ici, seulement le nom et le cadrage des lieux.
     cle = repère technique du lieu, à ne pas changer.
   - Culture : pas de visite ni d'image en haut de page, seulement le titre (thème BE+ comme les autres pages),
     puis deux rubriques : Parcours sport & patrimoine (contenus/parcours.js) et Lieux de culture (ci-dessous).
     lieuxDeCulture : un lieu par fiche. billetterie = adresse de la billetterie officielle (vide = bouton
     « Trouver la billetterie » qui lance une recherche). gestionnaire = qui gère le lieu (ville, département…).
     cadeauCasaX : cochez seulement quand un accord est signé avec le gestionnaire : le t-shirt « Casa × gestionnaire »
     est alors proposé en plus du t-shirt BE+. Les demandes de cadeau arrivent dans Espace admin › Messagerie.
   ================================================================ */
window.CASA_VISITES = {
  apropos: {
    modeApropos: 'feuille',
    gravureImage: 'assets/apropos/gravure-cite.jpg',
    gravureLegende: 'La cité fortifiée face à la mer, gravure ancienne',
    gravureLegendeEn: 'The fortified town facing the sea, old engraving',
    gravureCredit: '',
    // Photos des chapitres (Immersion BE+ et planches de la Chronique). Ouverture = fond de l'Immersion (la gravure passe devant). Vide = la photo de l'À propos.
    // credit : auteur et licence de la photo, affichés en petit sur l'image (obligatoire pour une photo Wikimedia Commons).
    photosImmersion: [
      { chapitre: 'Ouverture', photo: 'assets/apropos/immersion/fort-rade.jpg', credit: '' },
      { chapitre: 'Avant 2024', photo: 'assets/apropos/immersion/cotis-capel.jpg', credit: '' },
      { chapitre: '2024', photo: 'assets/apropos/immersion/jetee-chantereyne.jpg', credit: '' },
      { chapitre: '2025', photo: 'assets/apropos/immersion/drheam-cup.jpg', credit: '' },
      { chapitre: '2026', photo: 'assets/apropos/immersion/tampon-media.jpg', credit: '' },
      { chapitre: 'Demain', photo: 'assets/apropos/immersion/seaorbiter.jpg', credit: '' }
    ],
    photos: false,
    lieux: [
      { cle: 'intro', nom: 'Le phare', nomEn: 'The lighthouse', x: 470, y: 836, zoom: 1, cadre: '' },
      { cle: 'tour', nom: 'La tour en granite', nomEn: 'The granite tower', x: 250, y: 650, zoom: 3, cadre: '' },
      { cle: 'porte', nom: 'La porte', nomEn: 'The door', x: 686, y: 1010, zoom: 3.4, cadre: '' },
      { cle: 'palier', nom: 'Le premier palier', nomEn: 'The first landing', x: 690, y: 860, zoom: 3.4, cadre: '' },
      { cle: 'escalier', nom: 'L’escalier', nomEn: 'The staircase', x: 690, y: 690, zoom: 3.4, cadre: '' },
      { cle: 'palier2', nom: 'Le dernier palier', nomEn: 'The last landing', x: 690, y: 520, zoom: 3.4, cadre: '' },
      { cle: 'veille', nom: 'La chambre de veille', nomEn: 'The watch room', x: 690, y: 300, zoom: 3.2, cadre: '' },
      { cle: 'lanterne', nom: 'La lanterne, le cap', nomEn: 'The lantern, our course', x: 240, y: 200, zoom: 3.4, cadre: '' },
      { cle: 'feu', nom: 'Le feu, la lumière', nomEn: 'The beam, the light', x: 740, y: 1330, zoom: 2.8, cadre: '' },
      { cle: 'plans', nom: 'Les plans du phare', nomEn: 'The plans', x: 300, y: 1390, zoom: 2.4, cadre: '' }
    ]
  },
  culture: {
    surtitre: 'Sport, nature et patrimoine du Cotentin',
    titre: 'Les Échappées',
    chapo: 'Courir, marcher, pédaler à travers le Cotentin : des parcours qui relient sport, nature et histoire, un carnet de bord à remplir, et les lieux à visiter de la Manche avec leur billetterie. BE+ vous offre un cadeau sur demande.',
    texte: '',
    cadeauTitre: 'Votre cadeau de réservation BE+',
    cadeauTexte: 'Vous avez réservé votre visite ou votre spectacle ? Envoyez-nous votre réservation : BE+ vous offre un t-shirt, sur demande et dans la limite des stocks. Une seule demande par réservation.',
    lieuxDeCulture: [
      { lieu: 'Cité de la Mer', genre: 'Musée', ville: 'Cherbourg-en-Cotentin', presentation: 'Installée dans l’ancienne gare maritime transatlantique, elle est consacrée à l’exploration des océans ; on y visite notamment le sous-marin Le Redoutable.', billetterie: 'https://www.citedelamer.com/', gestionnaire: '', cadeauCasaX: false, histoire: 'gare' },
      { lieu: 'Musée de la Libération', genre: 'Musée', ville: 'Cherbourg-en-Cotentin', presentation: 'Au sommet de la Montagne du Roule, dans le fort, il retrace la libération de Cherbourg et de la Normandie en 1944.', billetterie: '', gestionnaire: 'Ville de Cherbourg-en-Cotentin', cadeauCasaX: false, histoire: 'rade' },
      { lieu: 'Musée Thomas-Henry', genre: 'Musée', ville: 'Cherbourg-en-Cotentin', presentation: 'Le musée des beaux-arts de Cherbourg conserve notamment un ensemble d’œuvres de Jean-François Millet, enfant de la Hague.', billetterie: '', gestionnaire: 'Ville de Cherbourg-en-Cotentin', cadeauCasaX: false, histoire: '' },
      { lieu: 'Le Trident', genre: 'Spectacle', ville: 'Cherbourg-en-Cotentin', presentation: 'Scène nationale de Cherbourg-en-Cotentin : théâtre, danse, musique et cirque tout au long de la saison.', billetterie: '', gestionnaire: '', cadeauCasaX: false, histoire: '' },
      { lieu: 'Maison natale de Jean-François Millet', genre: 'Patrimoine', ville: 'Gréville-Hague', presentation: 'Au hameau de Gruchy, la maison où naquit en 1814 le peintre de L’Angélus et des Glaneuses.', billetterie: '', gestionnaire: 'Département de la Manche', cadeauCasaX: false, histoire: 'jobourg' },
      { lieu: 'Airborne Museum', genre: 'Musée', ville: 'Sainte-Mère-Église', presentation: 'Consacré aux parachutistes américains largués sur le Cotentin dans la nuit du 5 au 6 juin 1944.', billetterie: 'https://airborne-museum.org/', gestionnaire: '', cadeauCasaX: false, histoire: 'sme' },
      { lieu: 'Phare de Gatteville', genre: 'Patrimoine', ville: 'Gatteville-le-Phare', presentation: 'Le deuxième plus haut phare de France, 75 mètres face au raz de Barfleur.', billetterie: '', gestionnaire: '', cadeauCasaX: false, histoire: 'gatteville' },
      { lieu: 'Abbaye du Mont-Saint-Michel', genre: 'Patrimoine', ville: 'Le Mont-Saint-Michel', presentation: 'Chef-d’œuvre de l’architecture médiévale, inscrit au patrimoine mondial de l’Unesco depuis 1979.', billetterie: '', gestionnaire: 'Centre des monuments nationaux', cadeauCasaX: false, histoire: '' },
      { lieu: 'Scriptorial d’Avranches', genre: 'Musée', ville: 'Avranches', presentation: 'Il présente les manuscrits médiévaux de l’abbaye du Mont-Saint-Michel.', billetterie: 'https://www.scriptorial.fr/', gestionnaire: '', cadeauCasaX: false, histoire: '' }
    ]
  }
};
