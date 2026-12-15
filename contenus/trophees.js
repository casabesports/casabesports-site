/* ================================================================
   LES MARÉES D’OR — la soirée des trophées du sport local (page « Les trophées », adresse /trophees)
   Modifiable ici ou dans Espace admin › Contenus du site › Les Marées d’or.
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
  nom: 'Les Marées d’or',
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
    { id: 'ceremonie', titre: 'La soirée', quand: 'Fin juin', texte: '1 h 30 au théâtre à l’italienne : 4 trophées, vote en direct pour la Marée d’or.' },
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
      note: 'Pairs : chaque club du territoire remet un bulletin signé par son capitaine et son entraîneur (jamais pour son propre club). Le vote du public reste ouvert en direct pendant la soirée (QR code à l’écran).' }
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
    { id: 'maree', nom: 'La Marée d’or', pour: 'Sportive ou sportif de l’année, le trophée suprême', img: 'assets/trophees/maree-or.svg',
      partenaireType: 'La gare maritime', partenaire: '',
      forme: 'Une vague qui déferle, en bronze coulé à la cire perdue puis doré à la feuille', socle: 'Granit gris de Flamanville poli, plaque laiton gravée', hauteur: '38 cm', poids: 'environ 4,5 kg', nombre: 1,
      fabrication: 'Fonderie d’art : modèle sculpté, moule, coulée bronze, ciselure, dorure. Délai à demander (souvent 8 à 12 semaines).' },
    { id: 'boussole', nom: 'La Boussole', pour: 'Entraîneur(e) de l’année : celle ou celui qui donne le cap', img: 'assets/trophees/boussole-horloge.svg',
      partenaireType: 'Une maison d’horlogerie', partenaire: '',
      forme: 'Une boussole-horloge : boîtier laiton tourné, verre bombé, cadran rose des vents qui donne l’heure (mouvement fourni par l’horloger)', socle: 'Noyer massif huilé, plaque laiton gravée', hauteur: '22 cm', poids: 'environ 1,8 kg', nombre: 1,
      fabrication: 'Boîtier tourné par un atelier de mécanique ou de laiton, cadran imprimé ou gravé, mouvement et montage par la maison d’horlogerie partenaire.' },
    { id: 'phare', nom: 'Le Phare', pour: 'Bénévole ou dirigeant(e) de l’année : la lumière toujours allumée', img: 'assets/trophees/phare-lumiere.svg',
      partenaireType: 'Une concession automobile', partenaire: '',
      forme: 'Un phare en laiton tourné, bandes émaillées bleu rade, lanterne en verre dépoli qui s’allume (LED sur pile)', socle: 'Granit gris poli, plaque laiton gravée', hauteur: '32 cm', poids: 'environ 2,5 kg', nombre: 1,
      fabrication: 'Tournage laiton, émaillage à froid, lanterne en verre et petit module LED avec interrupteur sous le socle.' },
    { id: 'rade', nom: 'La Rade', pour: 'Équipe ou club de l’année : le port qui rassemble tout le monde', img: 'assets/trophees/rade-port.svg',
      partenaireType: 'Une industrie du territoire', partenaire: '',
      forme: 'Les deux bras de la rade en acier inoxydable brossé autour d’une voile en laiton, sur une mer de résine bleue', socle: 'Granit gris poli, plaque laiton gravée', hauteur: '26 cm', poids: 'environ 3 kg', nombre: 1,
      fabrication: 'Découpe laser et pliage de l’acier inox, voile en laiton découpé, coulée de résine teintée dans le socle. Réalisable dans un atelier de chaudronnerie ou par l’industrie partenaire.' }
  ],
  fabrication: 'Chaque trophée est pensé pour être fabriqué dans la région. Demandez au moins deux devis par pièce. Gravure de chaque plaque : nom du prix, nom du ou de la lauréat(e), « Les Marées d’or · 2027 », et le nom du partenaire. Les images se remplacent dans l’admin (champ « img » de chaque trophée).',
  deroule: [
    { heure: '19 h 00', quoi: 'Accueil, photocall bleu marée, installation en salle (15 min)' },
    { heure: '19 h 15', quoi: 'Ouverture : le mot de Casa Besports et le film de la saison (10 min)' },
    { heure: '19 h 25', quoi: 'La Rade, équipe ou club de l’année : portraits des 3 nommés, remise par l’industrie partenaire (12 min)' },
    { heure: '19 h 37', quoi: 'La Boussole, entraîneur(e) de l’année : portraits, remise par la maison d’horlogerie (12 min)' },
    { heure: '19 h 49', quoi: 'Le Phare, bénévole ou dirigeant(e) de l’année : portraits, remise par la concession automobile (12 min)' },
    { heure: '20 h 01', quoi: 'Les 3 nommé(e)s de la Marée d’or sur scène, dernier vote du public en direct (7 min)' },
    { heure: '20 h 08', quoi: 'La Marée d’or : remise par la gare maritime, discours du ou de la lauréat(e) (12 min)' },
    { heure: '20 h 20', quoi: 'Photo de famille avec les partenaires et mot de fin (10 min)' },
    { heure: '20 h 30', quoi: 'Fin de la soirée' }
  ],
  prix: [
    { id: 'rade', titre: 'Équipe ou club de l’année', discipline: 'Toutes disciplines', trophee: 'rade', bareme: 'collectif',
      criteres: 'Une équipe ou un club du territoire, jeunes ou seniors, toutes disciplines.',
      remisPar: 'Représentant(e) de l’industrie partenaire', remettant: '', nommes: [], laureat: '' },
    { id: 'boussole', titre: 'Entraîneur(e) de l’année', discipline: 'Toutes disciplines', trophee: 'boussole', bareme: 'engagement',
      criteres: 'Entraîneur(e) ou éducateur(trice), bénévole ou salarié(e), d’un club du territoire.',
      remisPar: 'Représentant(e) de la maison d’horlogerie partenaire', remettant: '', nommes: [], laureat: '' },
    { id: 'phare', titre: 'Bénévole ou dirigeant(e) de l’année', discipline: 'Toutes disciplines', trophee: 'phare', bareme: 'engagement',
      criteres: 'Bénévole ou membre du bureau d’un club du territoire, proposé(e) par son club avec un court dossier.',
      remisPar: 'Représentant(e) de la concession automobile partenaire', remettant: '', nommes: [], laureat: '' },
    { id: 'maree-or', titre: 'La Marée d’or · sportive ou sportif de l’année', discipline: 'Toutes disciplines', trophee: 'maree', bareme: 'maree',
      criteres: 'Licencié(e) dans un club du territoire cette saison, toutes disciplines, 16 ans et plus. Trois nommé(e)s.',
      remisPar: 'Représentant(e) de la gare maritime, avec le fondateur de Casa Besports', remettant: '', nommes: [], laureat: '' }
  ]
};
