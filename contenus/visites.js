/* ================================================================
   « À PROPOS » (visite du phare au défilement) ET OUVERTURE DE « CULTURE » (la gare maritime en image)
   Modifiable ici ou dans Espace admin › Contenus du site › Visites À propos et Culture.
   - photos (À propos) : true = la photo de chaque étape est accrochée sur le plan (tableau, cadre suspendu, affiche) ;
     false = le plan seul, sans photo.
   - x, y : le point du plan où la caméra se pose, en pixels de l'image (941 de large, 1672 de haut ;
     x = 0 à gauche, y = 0 en haut). zoom : 1 = tout le plan, 3 = de près.
   - cadre : style de la photo (automatique, suspendue, tableau, affiche).
   - À propos : les textes restent dans contenus/apropos.js ; ici, seulement le nom et le cadrage des lieux.
     cle = repère technique du lieu, à ne pas changer.
   - Culture : pas de visite au défilement, seulement une grande image (la gare maritime) avec le titre de la page.
     image : l'image affichée (envoyez-en une autre dans l'admin pour la changer) ; textes : surtitre, titre, accroche, texte, bouton.
   ================================================================ */
window.CASA_VISITES = {
  apropos: {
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
    image: 'assets/culture/plan-gare.png',
    alt: 'Le hall de la gare maritime de Cherbourg, sa verrière et une locomotive à quai',
    surtitre: 'Culture — la salle BE+',
    titre: 'Le sport a aussi sa scène',
    chapo: 'L’exposition, les parcours, les lieux de culture de la Manche et le concours photo, réunis sous un même toit.',
    texte: '',
    bouton: 'Découvrir'
  }
};
