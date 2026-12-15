/* ================================================================
   LES MARÉES D’OR — la soirée des trophées du sport local (page « Les trophées », adresse /trophees)
   Modifiable ici ou dans Espace admin › Contenus du site › Les Trophées BE+.
   Pour une apostrophe dans le texte, utilisez ’ (apostrophe typographique).

   - phase : l’étape en cours, affichée en haut de la page et qui ouvre ou ferme le vote
       preparation · propositions · vote · jury · ceremonie · palmares
   - public : false = rubrique grisée, visible par l’administrateur seul ; true = ouverte à tous
   - trophees : les 4 trophées (img = l’image, à remplacer dans l’admin si vous trouvez mieux ; partenaire = le sponsor)
   - prix : les 4 prix de la 1re édition (soirée de 1 h 30). Pour chacun :
       nommes : les nommé(e)s (3 par prix conseillé) → { nom, club, photo, pourquoi, jury, pairs }
         jury  = note du jury sur 100 (grille du barème), pairs = note des pairs sur 100 (prix « sportif »)
         Ne publiez un(e) nommé(e) qu’avec son accord (et celui des parents pour un(e) mineur(e)).
       remettant : le nom de la personne qui remet le trophée (laissé vide tant qu’elle n’a pas accepté)
       laureat : à remplir seulement le soir de la cérémonie (phase « palmares »)
   - baremes, trophees, deroule, jury : le règlement, les trophées et le déroulé de la soirée
   Les votes du public sont gardés par Supabase (supabase/trophees.sql) : un vote par prix et par compte.
   ================================================================ */
window.CASA_TROPHEES = {
  public: false,
  nom: 'Les Trophées BE+',
  sousTitre: 'La soirée des trophées du sport local',
  edition: '1re édition',
  saison: 'Saison 2026-2027',
  date: '',
  dateTexte: 'Fin juin 2027, après les derniers matchs de la saison (date à fixer avec le théâtre)',
  heure: '19 h 00 à 20 h 30 (1 h 30)',
  lieu: 'Théâtre à l’italienne de Cherbourg',
  adresse: 'Place du Général-de-Gaulle, Cherbourg-en-Cotentin',
  lieuNote: 'Le théâtre est géré par le Trident, scène nationale : la salle se réserve auprès d’eux. Jauge, technique (son, lumière, écran) et accessibilité à confirmer lors de la visite.',
  territoire: 'du Cotentin',
  phase: 'preparation',
  phases: [
    { id: 'preparation', titre: 'Préparation', quand: 'Hiver', texte: 'Réservation du théâtre, composition du jury, choix des remettants, commande des trophées.' },
    { id: 'propositions', titre: 'Propositions', quand: 'Avril', texte: 'Les clubs, les comités et le public proposent des noms pour chaque prix (formulaire de contact).' },
    { id: 'vote', titre: 'Vote du public', quand: 'Mai à mi-juin', texte: 'Trois nommé(e)s par prix. Les abonnés votent en ligne : un vote par prix et par compte.' },
    { id: 'jury', titre: 'Délibération', quand: 'Mi-juin', texte: 'Le jury note chaque nommé(e) avec la grille du barème. Les résultats restent sous enveloppe.' },
    { id: 'ceremonie', titre: 'La soirée', quand: 'Fin juin', texte: '1 h 30 au théâtre à l’italienne : 7 trophées, vote en direct pour la Marée d’or.' },
    { id: 'palmares', titre: 'Palmarès', quand: 'Le lendemain', texte: 'Le palmarès complet, les photos et les discours publiés sur le site et dans La Gazette.' }
  ],
  baremes: [
    { id: 'engagement', titre: 'La Boussole et Le Phare (entraîneur, bénévole ou dirigeant)', jury: 70, public: 30, pairs: 0,
      grille: [{ critere: 'Actions menées pendant la saison', points: 35 }, { critere: 'Constance et ancienneté de l’engagement', points: 25 }, { critere: 'Impact humain (jeunes, club, quartier)', points: 25 }, { critere: 'Témoignages du club et des licenciés', points: 15 }],
      note: 'Un dossier court par candidat(e) : une page de présentation et deux témoignages.' },
    { id: 'collectif', titre: 'La Rade (équipe ou club)', jury: 60, public: 40, pairs: 0,
      grille: [{ critere: 'Résultats et parcours de la saison', points: 40 }, { critere: 'Formation, accueil et ouverture', points: 25 }, { critere: 'Esprit d’équipe et vie du club', points: 20 }, { critere: 'Rayonnement pour le territoire', points: 15 }],
      note: '' },
    { id: 'maree', titre: 'La Marée d’or (sportive ou sportif de l’année)', jury: 50, public: 30, pairs: 20,
      grille: [{ critere: 'Performances et résultats de la saison', points: 40 }, { critere: 'Progression et régularité', points: 20 }, { critere: 'Ce que cette personne représente pour le sport local', points: 20 }, { critere: 'Fair-play et exemplarité', points: 20 }],
      note: 'Pairs : chaque club du territoire remet un bulletin signé par son capitaine et son entraîneur (jamais pour son propre club). Le vote du public reste ouvert en direct pendant la soirée (QR code à l’écran).' },
    { id: 'fairplay', titre: 'Le Parapluie (fair-play et esprit sportif)', jury: 60, public: 40, pairs: 0,
      grille: [{ critere: 'Geste ou attitude de fair-play pendant la saison', points: 40 }, { critere: 'Respect des arbitres, adversaires et partenaires', points: 30 }, { critere: 'Exemple donné aux jeunes', points: 30 }],
      note: 'Le geste doit être raconté par le club ou un témoin (court texte ou vidéo).' },
    { id: 'revelation', titre: 'Le Trophée BE+ (révélation de l’année, moins de 21 ans)', jury: 50, public: 30, pairs: 20,
      grille: [{ critere: 'Progression pendant la saison', points: 40 }, { critere: 'Résultats et temps de jeu', points: 30 }, { critere: 'Potentiel et état d’esprit', points: 30 }],
      note: 'Accord des parents obligatoire pour un(e) nommé(e) mineur(e).' },
    { id: 'public', titre: 'Le Redoutable (l’exploit de l’année, prix du public)', jury: 0, public: 100, pairs: 0,
      grille: [{ critere: 'Vote du public uniquement', points: 100 }],
      note: 'Le jury choisit les 3 exploits nommés, puis seul le public vote.' }
  ],
  regles: [
    'Note finale sur 100 = part du jury + part du public + part des pairs, selon le barème du prix.',
    'Part du public : la part des votes obtenus parmi les nommé(e)s du prix (exemple : 50 % des votes → 50 points sur 100, puis multipliés par le poids du public).',
    'Trois nommé(e)s par prix, toutes disciplines confondues : le jury choisit parmi les propositions des clubs, des comités et du public.',
    'Un juré ne note pas un(e) nommé(e) de son propre club : sa note est remplacée par la moyenne des autres jurés.',
    'Les partenaires des trophées ne votent pas et ne siègent pas au jury.',
    'Égalité : le meilleur score du jury l’emporte, puis la voix du président ou de la présidente du jury.',
    'Vote du public : un vote par prix et par compte Casa Besports (gratuit), vote modifiable tant que le vote est ouvert.',
    'Résultats gardés sous enveloppe scellée par deux membres du jury jusqu’à la soirée.'
  ],
  jury: [
    { role: 'Président(e) du jury : la rédaction Casa Besports', nom: '' },
    { role: 'Un(e) journaliste sportif(ve) de la presse locale', nom: '' },
    { role: 'Une ancienne sportive de haut niveau du Cotentin', nom: '' },
    { role: 'Un ancien sportif de haut niveau du Cotentin', nom: '' },
    { role: 'Un(e) représentant(e) du service des sports de la ville', nom: '' },
    { role: 'Un(e) représentant(e) des comités départementaux', nom: '' },
    { role: 'Un(e) partenaire de Casa Besports', nom: '' }
  ],
  trophees: [
    { id: 'maree', nom: 'La Marée d’or', pour: 'Sportive ou sportif de l’année, le trophée suprême', img: 'assets/trophees/maree-yacht.svg',
      partenaireType: 'La gare maritime', partenaire: '', produit: 'Maquette d’un yacht de luxe CMN (Constructions mécaniques de Normandie)',
      forme: 'Maquette de yacht à l’échelle, coque blanche laquée, liseré bleu nuit et or, posée sur deux colonnes en laiton au-dessus d’une vague dorée', socle: 'Granit gris de Flamanville poli, plaque laiton gravée', hauteur: '40 cm', poids: 'environ 4 kg', nombre: 1,
      fabrication: 'Maquette réalisée par un maquettiste naval d’après les plans fournis par CMN, socle et colonnes par un marbrier et un tourneur. Accord de CMN nécessaire pour reproduire son yacht.' },
    { id: 'boussole', nom: 'La Boussole', pour: 'Entraîneur(e) de l’année : celle ou celui qui donne le cap', img: 'assets/trophees/boussole-montre.svg',
      partenaireType: 'MHP Horlogerie', partenaire: '', produit: 'Une montre de la maison MHP Horlogerie',
      forme: 'Une vraie montre offerte au lauréat, présentée sur un coussin de cuir dans un écrin en noyer', socle: 'Noyer massif huilé, plaque laiton gravée', hauteur: '20 cm', poids: 'environ 1,2 kg', nombre: 1,
      fabrication: 'Montre choisie avec MHP Horlogerie (gravure possible au dos du boîtier), coussin et écrin par un maroquinier ou un ébéniste.' },
    { id: 'phare', nom: 'Le Phare', pour: 'Bénévole ou dirigeant(e) de l’année : la lumière toujours allumée', img: 'assets/trophees/phare-auto.svg',
      partenaireType: 'BMW (concession automobile)', partenaire: '', produit: 'Un produit BMW (maquette de collection ou objet de la boutique de la marque)',
      forme: 'Maquette de collection d’une voiture BMW, phares allumés, sous une vitrine en verre cerclée de laiton', socle: 'Granit gris poli, plaque laiton gravée', hauteur: '24 cm', poids: 'environ 2,5 kg', nombre: 1,
      fabrication: 'Maquette de collection fournie par la concession BMW, vitrine et socle par un vitrier et un marbrier, petite LED sur pile pour les phares.' },
    { id: 'rade', nom: 'La Rade', pour: 'Équipe ou club de l’année : le port qui rassemble tout le monde', img: 'assets/trophees/rade-port.svg',
      partenaireType: 'Une industrie du territoire', partenaire: '', produit: 'Un produit de luxe fabriqué dans le Cotentin (à choisir)',
      forme: 'Les deux bras de la rade en acier inoxydable brossé autour d’une voile en laiton, sur une mer de résine bleue', socle: 'Granit gris poli, plaque laiton gravée', hauteur: '26 cm', poids: 'environ 3 kg', nombre: 1,
      fabrication: 'Découpe laser et pliage de l’acier inox, voile en laiton découpé, coulée de résine teintée dans le socle. À remplacer par le produit local choisi.' },
    { id: 'parapluie', nom: 'Le Parapluie', pour: 'Fair-play et esprit sportif : celle ou celui qui protège le jeu', img: 'assets/trophees/parapluie.svg',
      partenaireType: 'Les Parapluies de Cherbourg', partenaire: '', produit: 'Un parapluie des Parapluies de Cherbourg',
      forme: 'Un vrai parapluie de Cherbourg, ouvert, bleu nuit et or, poignée en bois courbée, posé sur un pied en laiton', socle: 'Granit gris poli, plaque laiton gravée', hauteur: 'environ 90 cm (parapluie ouvert)', poids: 'environ 3 kg', nombre: 1,
      fabrication: 'Parapluie fabriqué par les Parapluies de Cherbourg (couleurs et gravure de la poignée à voir avec eux), pied en laiton par un tourneur.' },
    { id: 'beplus', nom: 'Le Trophée BE+', pour: 'Révélation de l’année : la force du lion, le regard de l’aigle', img: 'assets/trophees/be-griffon.svg',
      partenaireType: 'BE+ (Casa Besports)', partenaire: 'BE+', produit: 'Œuvre originale BE+',
      forme: 'Une composition artistique mi-lion mi-aigle (un griffon) dessinée avec des fils d’or : corps de lion, tête et ailes d’aigle', socle: 'Granit noir ou laqué bleu nuit, plaque laiton gravée', hauteur: '34 cm', poids: 'environ 2 kg', nombre: 1,
      fabrication: 'Fil de laiton plié et soudé à la main puis doré (artisan ferronnier ou sculpteur sur fil), d’après le dessin BE+. Compter 4 à 8 semaines.' },
    { id: 'redoutable', nom: 'Le Redoutable', pour: 'L’exploit de l’année, choisi par le public', img: 'assets/trophees/redoutable.svg',
      partenaireType: 'La Cité de la Mer', partenaire: '', produit: 'Un produit de prestige de la Cité de la Mer (maquette du sous-marin Le Redoutable)',
      forme: 'Maquette du sous-marin Le Redoutable (S 611), visitable à la Cité de la Mer, posée sur deux berceaux en laiton', socle: 'Noyer massif huilé, plaque laiton gravée', hauteur: '22 cm (longueur 45 cm)', poids: 'environ 2,5 kg', nombre: 1,
      fabrication: 'Maquette de la boutique de la Cité de la Mer ou faite par un maquettiste naval, berceaux en laiton tourné, socle en noyer.' }
  ],
  fabrication: 'Chaque trophée est pensé pour être fabriqué dans la région. Demandez au moins deux devis par pièce. Gravure de chaque plaque : nom du prix, nom du ou de la lauréat(e), « Les Trophées BE+ · 2027 », et le nom du partenaire. Les images sont des dessins provisoires : remplacez-les dans l’admin (champ « img » de chaque trophée) par la photo officielle fournie par chaque partenaire, avec son accord.',
  deroule: [
    { heure: '19 h 00', quoi: 'Accueil, photocall bleu marée, installation en salle (10 min)' },
    { heure: '19 h 10', quoi: 'Ouverture : le mot de Casa Besports et le film de la saison (5 min)' },
    { heure: '19 h 15', quoi: 'Le Parapluie, fair-play : portraits des 3 nommés, remise par les Parapluies de Cherbourg (9 min)' },
    { heure: '19 h 24', quoi: 'La Rade, équipe ou club de l’année : remise par l’industrie partenaire (9 min)' },
    { heure: '19 h 33', quoi: 'Le Redoutable, l’exploit de l’année : remise par la Cité de la Mer (9 min)' },
    { heure: '19 h 42', quoi: 'Le Trophée BE+, révélation de l’année : remise par Casa Besports (9 min)' },
    { heure: '19 h 51', quoi: 'La Boussole, entraîneur(e) de l’année : remise par MHP Horlogerie (9 min)' },
    { heure: '20 h 00', quoi: 'Le Phare, bénévole ou dirigeant(e) de l’année : remise par la concession BMW (9 min)' },
    { heure: '20 h 09', quoi: 'Les 3 nommé(e)s de la Marée d’or sur scène, dernier vote du public en direct (5 min)' },
    { heure: '20 h 14', quoi: 'La Marée d’or : remise par la gare maritime, discours du ou de la lauréat(e) (9 min)' },
    { heure: '20 h 23', quoi: 'Photo de famille avec les partenaires et mot de fin (7 min)' },
    { heure: '20 h 30', quoi: 'Fin de la soirée' }
  ],
  prix: [
    { id: 'parapluie', titre: 'Fair-play et esprit sportif', discipline: 'Toutes disciplines', trophee: 'parapluie', bareme: 'fairplay',
      criteres: 'Sportif(ve), équipe, éducateur(trice) ou supporter d’un club du territoire, pour un geste de fair-play de la saison.',
      remisPar: 'Représentant(e) des Parapluies de Cherbourg', remettant: '', nommes: [], laureat: '' },
    { id: 'rade', titre: 'Équipe ou club de l’année', discipline: 'Toutes disciplines', trophee: 'rade', bareme: 'collectif',
      criteres: 'Une équipe ou un club du territoire, jeunes ou seniors, toutes disciplines.',
      remisPar: 'Représentant(e) de l’industrie partenaire', remettant: '', nommes: [], laureat: '' },
    { id: 'redoutable', titre: 'L’exploit de l’année (prix du public)', discipline: 'Toutes disciplines', trophee: 'redoutable', bareme: 'public',
      criteres: 'Un match, une performance ou un moment de la saison. Le jury retient 3 exploits, le public choisit.',
      remisPar: 'Représentant(e) de la Cité de la Mer', remettant: '', nommes: [], laureat: '' },
    { id: 'beplus', titre: 'Révélation de l’année', discipline: 'Toutes disciplines', trophee: 'beplus', bareme: 'revelation',
      criteres: 'Licencié(e) de moins de 21 ans dans un club du territoire, toutes disciplines.',
      remisPar: 'Casa Besports', remettant: '', nommes: [], laureat: '' },
    { id: 'boussole', titre: 'Entraîneur(e) de l’année', discipline: 'Toutes disciplines', trophee: 'boussole', bareme: 'engagement',
      criteres: 'Entraîneur(e) ou éducateur(trice), bénévole ou salarié(e), d’un club du territoire.',
      remisPar: 'Représentant(e) de MHP Horlogerie', remettant: '', nommes: [], laureat: '' },
    { id: 'phare', titre: 'Bénévole ou dirigeant(e) de l’année', discipline: 'Toutes disciplines', trophee: 'phare', bareme: 'engagement',
      criteres: 'Bénévole ou membre du bureau d’un club du territoire, proposé(e) par son club avec un court dossier.',
      remisPar: 'Représentant(e) de la concession BMW', remettant: '', nommes: [], laureat: '' },
    { id: 'maree-or', titre: 'La Marée d’or · sportive ou sportif de l’année', discipline: 'Toutes disciplines', trophee: 'maree', bareme: 'maree',
      criteres: 'Licencié(e) dans un club du territoire cette saison, toutes disciplines, 16 ans et plus. Trois nommé(e)s.',
      remisPar: 'Représentant(e) de la gare maritime, avec le fondateur de Casa Besports', remettant: '', nommes: [], laureat: '' }
  ]
};
