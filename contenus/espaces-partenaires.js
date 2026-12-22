/*!
 * Casa Besports — Espaces partenaires de l'écosystème BE+ (js/espaces-partenaires.js).
 *
 * Ce fichier décrit la STRUCTURE de chaque espace (rubriques, formulaires, textes d'usage).
 * Les informations sur le partenaire lui-même (présentation, site, logo, contact) ne sont PAS écrites ici :
 * l'administrateur les saisit sur la page de l'espace (bouton « Gérer l'espace »), après validation par le partenaire.
 * Rien n'est inventé : tant qu'une présentation n'est pas saisie, le public ne voit pas de texte sur le partenaire.
 *
 * Ajouter un espace : une entrée ici + un module de famille « partenaire » dans Écosystème BE+ › Modules (même identifiant).
 */
window.CASA_ESPACES = {
  // Rubriques possibles : contenus (liste d'un type de contenu), outil (simulateur…), formulaire (demande), annuaire, extension (fil KINSEMY/KINSEMI…)
  a2i: {
    partenaire: 'A2I',
    accroche: 'Patrimoine et accession à la propriété',
    intro: 'Comprendre, préparer et réussir son projet immobilier quand on vit du sport ou autour du sport : épisodes, éducation financière, webinaires, simulateur indicatif et rendez-vous avec un professionnel partenaire.',
    // Avertissement affiché en haut de l'espace et sous chaque formulaire (cadre réglementaire : voir docs/ESPACES-PARTENAIRES-ECO.md)
    cadre: 'BE+ informe et met en relation. BE+ ne donne aucun conseil en financement, en investissement ou en patrimoine, n’est ni courtier, ni intermédiaire en crédit, ni agent immobilier. Les conseils sont donnés par le professionnel partenaire, sous sa responsabilité et selon son propre statut réglementé. Un crédit vous engage et doit être remboursé. Vérifiez vos capacités de remboursement avant de vous engager.',
    reglemente: true,   // les mises en relation inscrites au registre sont marquées « réglementée » (crédit, immobilier)
    rubriques: [
      { id: 'serie', titre: 'Série « Devenir propriétaire »', type: 'contenus', types: ['episode'], vide: 'Les épisodes de la série arrivent ici.' },
      { id: 'education', titre: 'Éducation financière', type: 'contenus', types: ['ressource'], vide: 'Les fiches pratiques arrivent ici : budget, épargne, apport, comprendre un prêt.' },
      { id: 'webinaires', titre: 'Webinaires', type: 'contenus', types: ['webinaire'], vide: 'Aucun webinaire programmé pour l’instant.' },
      { id: 'simulateur', titre: 'Simulateur indicatif', type: 'outil', outil: 'budget' },
      { id: 'projet', titre: 'Mon projet', type: 'formulaire', formulaire: 'qualification' },
      { id: 'offres', titre: 'Offres partenaires', type: 'contenus', types: ['offre'], vide: 'Aucune offre partenaire publiée.' },
      { id: 'suivi', titre: 'Mes demandes', type: 'suivi' }
    ]
  },
  cccibw: {
    partenaire: 'CCCIBW',
    accroche: 'Réseau institutionnel et international',
    intro: 'Relier les sportifs, les clubs, les entreprises et les institutions entre l’Europe et l’Afrique centrale : annuaire, opportunités, détection à distance, série « Le sport qui relie », conférences et accompagnement des mobilités.',
    cadre: 'Les opportunités et les fiches de l’annuaire sont publiées après vérification par BE+. Aucun transfert, contrat sportif ou placement n’est organisé par BE+ : les échanges avec un recruteur passent par des recruteurs habilités, avec l’accord du sportif (et de ses parents pour un mineur).',
    regions: true,      // filtre par région en haut de l'espace (liste extensible dans la table be_regions)
    rubriques: [
      { id: 'serie', titre: 'Le sport qui relie', type: 'contenus', types: ['episode'], vide: 'Les épisodes de la série arrivent ici.' },
      { id: 'portraits', titre: 'Interviews et portraits', type: 'contenus', types: ['portrait', 'interview'], vide: 'Les premiers portraits arrivent ici.' },
      { id: 'annuaire', titre: 'Annuaire institutionnel et professionnel', type: 'annuaire', types: ['institution', 'entreprise', 'club', 'association', 'professionnel'] },
      { id: 'opportunites', titre: 'Opportunités internationales', type: 'contenus', types: ['opportunite'], vide: 'Aucune opportunité publiée pour l’instant.' },
      { id: 'detection', titre: 'Détection internationale à distance', type: 'detection' },
      { id: 'clubs', titre: 'Relations entre clubs européens et africains', type: 'formulaire', formulaire: 'mise_en_relation', intro: 'Clubs, institutions et entreprises : créez un lien durable entre l’Europe et l’Afrique centrale (partenariats, stages, formation des éducateurs, équipements).', bouton: 'Proposer une mise en relation' },
      { id: 'correspondants', titre: 'Réseau de correspondants internationaux', type: 'annuaire', types: ['correspondant'], devenir: 'correspondant_international' },
      { id: 'conferences', titre: 'Conférences et masterclass', type: 'contenus', types: ['conference', 'masterclass'], vide: 'Aucune conférence programmée.' },
      { id: 'appels', titre: 'Appels à projets', type: 'contenus', types: ['appel_projets'], vide: 'Aucun appel à projets ouvert.' },
      { id: 'trophee', titre: 'Trophée de l’initiative diaspora', type: 'contenus', types: ['trophee'], vide: 'Le règlement du trophée sera publié ici.' },
      { id: 'evenements', titre: 'Événements internationaux', type: 'contenus', types: ['evenement'], vide: 'Aucun événement programmé.' },
      { id: 'mobilite', titre: 'Accompagnement des mobilités', type: 'formulaire', formulaire: 'mobilite', intro: 'Un projet sportif, d’études ou professionnel dans un autre pays : BE+ vous oriente vers les bons interlocuteurs du réseau.', bouton: 'Décrire mon projet de mobilité' },
      { id: 'suivi', titre: 'Mes demandes', type: 'suivi' }
    ]
  },
  // Les fonctions de prestations (KINSEMY Agency) et de financement (KINSEMI) s'ajoutent par CasaEspaces.ajouterRubrique(...)
  kinsemy: {
    partenaire: 'KINSEMY Agency',
    accroche: 'Image et carrière',
    intro: 'Construire et valoriser son image de sportif, de photographe, de rédacteur ou de créateur : shooting, portrait vidéo, highlights, dossier de sponsoring, accompagnement.',
    cadre: 'Les prestations sont réalisées par le partenaire, selon ses propres conditions. Les contenus marqués « Partenariat » sont sponsorisés.',
    rubriques: [
      { id: 'offres', titre: 'Offres partenaires', type: 'contenus', types: ['offre'], vide: 'Les offres arrivent ici.' },
      { id: 'portraits', titre: 'Portraits', type: 'contenus', types: ['portrait', 'interview'], vide: 'Les premiers portraits arrivent ici.' },
      { id: 'contact', titre: 'Être recontacté', type: 'formulaire', formulaire: 'contact', bouton: 'Être recontacté' },
      { id: 'suivi', titre: 'Mes demandes', type: 'suivi' }
    ]
  },
  kinsemi: {
    partenaire: 'KINSEMI',
    accroche: 'RSE et financement sportif',
    intro: 'Permettre aux entreprises de financer le développement des clubs et des sportifs : projets à financer, sponsoring, mécénat lorsqu’il est applicable, rapport d’impact.',
    cadre: 'Le mécénat ouvre droit à une réduction d’impôt seulement pour les organismes éligibles et selon les règles fiscales en vigueur : BE+ ne garantit aucun avantage fiscal. Les contenus marqués « Partenariat » sont sponsorisés.',
    rubriques: [
      { id: 'appels', titre: 'Projets et appels à projets', type: 'contenus', types: ['appel_projets'], vide: 'Les projets à financer arrivent ici.' },
      { id: 'evenements', titre: 'Événements', type: 'contenus', types: ['evenement', 'conference'], vide: 'Aucun événement programmé.' },
      { id: 'contact', titre: 'Être recontacté', type: 'formulaire', formulaire: 'contact', bouton: 'Être recontacté' },
      { id: 'suivi', titre: 'Mes demandes', type: 'suivi' }
    ]
  }
};
