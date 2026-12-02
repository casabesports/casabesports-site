/* ================================================================
   VISITES SUR UN PLAN : « À PROPOS » (le phare) ET « CULTURE » (la gare maritime)
   Modifiable ici ou dans Espace admin › Contenus du site › Visites À propos et Culture.
   - photos : true = la photo de chaque étape est accrochée sur le plan (tableau, cadre suspendu, affiche) ;
     false = le plan seul, sans photo.
   - x, y : le point du plan où la caméra se pose, en pixels de l'image (941 de large, 1672 de haut ;
     x = 0 à gauche, y = 0 en haut). zoom : 1 = tout le plan, 3 = de près.
   - cadre : style de la photo (automatique, suspendue, tableau, affiche).
   - À propos : les textes restent dans contenus/apropos.js ; ici, seulement le nom et le cadrage des lieux.
     cle = repère technique du lieu, à ne pas changer.
   - Culture : chaque arrêt de la visite (nom, cadrage, textes, bouton). Le premier arrêt est l'ouverture de la page.
     bouton : texte du bouton ; ouvre : ce que le bouton ouvre (expo, parcours, concours, oeuvre, lieux, ou vide).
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
    photos: false,
    arrets: [
      { nom: 'Le hall', x: 470, y: 836, zoom: 1, photo: '', alt: '', cadre: '',
        surtitre: 'Culture — la salle BE+', salle: '', titre: 'Le sport a aussi sa scène', titreBandeau: true,
        chapo: 'L’exposition, les parcours, les lieux de culture de la Manche et le concours photo, réunis sous un même toit.',
        texte: 'Faites défiler : on entre dans la gare maritime, on longe le quai, on lève les yeux vers la verrière, puis les portes s’ouvrent sur la ville.',
        bouton: '', ouvre: '' },
      { nom: 'La locomotive', x: 190, y: 1225, zoom: 3.2, photo: 'assets/lieu_rade.svg', alt: 'Illustration de la rade de Cherbourg', cadre: 'affiche',
        surtitre: 'Parcours sport & patrimoine', salle: '', titre: 'Les Escales du Cotentin', titreBandeau: false, chapo: '',
        texte: 'Le train est à quai, le voyage commence ici. Des parcours à faire à pied, en courant ou à vélo, d’escale en escale, entre sport et patrimoine. La carte suit votre position, chaque escale raconte une histoire, et votre carnet BE+ garde la trace de vos sorties.',
        bouton: 'Voir les parcours', ouvre: 'parcours' },
      { nom: 'Les grandes baies', x: 120, y: 800, zoom: 3, photo: 'assets/lieu_gatteville.svg', alt: 'Illustration du phare de Gatteville', cadre: 'tableau',
        surtitre: '', salle: 'Salle 2', titre: 'Lieux de légende', titreBandeau: false, chapo: '',
        texte: 'Les paysages du territoire, chacun lié à un moment d’histoire : la rade, la gare maritime, le phare de Gatteville, Jobourg, Sainte-Mère-Église.',
        bouton: 'Visiter l’exposition', ouvre: 'expo' },
      { nom: 'Le quai', x: 600, y: 1440, zoom: 3, photo: 'assets/gz_foule.jpg', alt: 'Le public d’un match dans les tribunes', cadre: 'suspendue',
        surtitre: 'Le concours photo', salle: '', titre: 'Regards sur le sport local', titreBandeau: false, chapo: '',
        texte: 'Sur le quai, c’est le public qui attend. Votez pour vos images préférées ou proposez la vôtre : les plus belles rejoignent l’exposition.',
        bouton: 'Voter ou participer', ouvre: 'concours' },
      { nom: 'Les baies vitrées', x: 850, y: 800, zoom: 3, photo: 'assets/a_photographe.jpg', alt: 'Un photographe au bord du terrain', cadre: 'tableau',
        surtitre: '', salle: 'Salle 3', titre: 'Photographie du terrain', titreBandeau: false, chapo: '',
        texte: 'Le sport amateur saisi au plus près, par la photothèque de la rédaction. Chaque baie, un regard sur un match, un club, une tribune.',
        bouton: 'Visiter l’exposition', ouvre: 'expo' },
      { nom: 'La verrière', x: 470, y: 300, zoom: 2.6, photo: '', alt: '', cadre: '',
        surtitre: 'Chaque jour', salle: '', titre: 'L’œuvre du jour', titreBandeau: true,
        chapo: 'Une œuvre de l’exposition passe sous la lumière de la verrière, une nouvelle chaque jour.', texte: '',
        bouton: 'Voir l’œuvre du jour', ouvre: 'oeuvre' },
      { nom: 'La grande baie', x: 470, y: 1110, zoom: 3.4, photo: 'assets/hero.jpg', alt: 'Partie de football sur les quais, devant des paquebots', cadre: 'tableau',
        surtitre: '', salle: 'Salle 1', titre: 'Le tableau : Le match du port', titreBandeau: false, chapo: '',
        texte: 'Une partie de football improvisée sur les pavés d’un quai, entre grues, caisses et cheminées de paquebots. L’œuvre qui a donné son visage à Casa Besports.\n\nVirtuoza · Collection Casa Besports · œuvre créée avec l’IA.',
        bouton: 'Visiter l’exposition', ouvre: 'expo' },
      { nom: 'Les portes du quai', x: 840, y: 1170, zoom: 3.2, photo: 'assets/lieu_gare.svg', alt: 'Illustration de la Cité de la Mer, ancienne gare maritime', cadre: 'affiche',
        surtitre: 'Sortie vers la ville', salle: '', titre: 'Les lieux de culture de la Manche', titreBandeau: false, chapo: '',
        texte: 'Le Trident, scène nationale de Cherbourg-en-Cotentin, la Cité de la Mer, le musée Thomas-Henry, le musée de la Libération, la maison natale de Jean-François Millet et d’autres lieux où sortir près de chez vous.',
        bouton: 'Voir les lieux', ouvre: 'lieux' },
      { nom: 'La charpente', x: 190, y: 470, zoom: 3, photo: 'assets/ph_kit_runes.jpg', alt: 'Un maillot de la collection Casa Besports', cadre: 'suspendue',
        surtitre: '', salle: 'Salle 4', titre: 'Design textile', titreBandeau: false, chapo: '',
        texte: 'Sous la charpente, où se croisent l’acier et le verre : quand l’identité visuelle devient vêtement, des maillots aux sweats de l’atelier.',
        bouton: 'Visiter l’exposition', ouvre: 'expo' }
    ]
  }
};
