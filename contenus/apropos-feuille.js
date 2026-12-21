/* ================================================================
   PAGE « À PROPOS » : PRÉSENTATION « LA FEUILLE DE MATCH » (proposition, décembre 2026)
   La page se lit comme la feuille de match d'une rencontre : le sport d'ici contre l'oubli.
   Aucune photo : l'utilisateur choisit ses images plus tard. Seulement du papier, de l'encre et un tampon BE+.
   Pour une apostrophe dans le texte, utilisez ’ (apostrophe typographique).
   - slogan : la grande phrase tamponnée en haut de la feuille
   - entete : les cases de la rencontre (intitulé à gauche, valeur à droite)
   - domicile / visiteur : les deux équipes de la rencontre
   - composition : ce que Casa Besports apporte (aux autres, à chacun, à soi, au sport)
   - capitaine : le parcours du fondateur, ligne par ligne (uniquement des faits vérifiés)
   - remplacants : la phrase de la case « Remplaçants »
   - observations : le rapport de l'arbitre (lignes manuscrites)
   - signatureImage : votre vraie signature en image (Espace admin › Contenus du site › À propos : la feuille de match)
   - signature : la case où le visiteur signe la feuille avec le doigt ou la souris
   ================================================================ */
window.CASA_FEUILLE = {
  numero: 'N° 2024-08',
  competition: 'Le sport d’ici',
  slogan: 'Il n’y a pas de petit match.',
  sousSlogan: 'Casa Besports raconte le sport de la Manche, du district au national, et toutes celles et ceux qui le font vivre.',

  entete: [
    { k: 'Compétition', v: 'Le sport d’ici' },
    { k: 'Terrain', v: 'Cherbourg-en-Cotentin, la Manche' },
    { k: 'Coup d’envoi', v: 'Août 2024' },
    { k: 'Score', v: 'Match en cours' }
  ],
  domicile: { role: 'Domicile', nom: 'Le sport d’ici', detail: 'Les joueurs, les bénévoles, les éducateurs, les supporters.' },
  visiteur: { role: 'Visiteur', nom: 'L’oubli', detail: 'Le match qu’on ne raconte pas, le nom qu’on ne retient pas.' },

  compositionTitre: 'La composition',
  compositionIntro: 'Quatre titulaires. Ce que Casa Besports apporte, et à qui.',
  composition: [
    { num: '1', poste: 'Aux autres', titre: 'On raconte ceux qu’on ne voit pas.',
      texte: 'Le bénévole qui ouvre le gymnase. L’éducateur du mercredi. La joueuse qui s’entraîne après le travail. Leur histoire mérite d’être lue.' },
    { num: '2', poste: 'À chacun', titre: 'Chaque club a sa place.',
      texte: 'Football, basket, handball, volley, roller hockey, sports individuels : tous les niveaux, toutes les disciplines. Pas de hiérarchie entre les terrains.' },
    { num: '3', poste: 'À soi', titre: 'Se voir raconté, c’est savoir qu’on compte.',
      texte: 'Un article, une photo, un résultat qui reste. Une trace de son parcours à montrer, à garder, à transmettre.' },
    { num: '4', poste: 'Au sport', titre: 'On garde la mémoire pour donner envie.',
      texte: 'Les récits d’aujourd’hui font les licenciés de demain. Raconter le sport d’ici, c’est le faire grandir.' }
  ],

  capitaineTitre: 'Le capitaine',
  capitaineNom: 'Kader Allou',
  capitaineRole: 'Fondateur de Casa Besports',
  capitaine: [
    { quand: 'Avant', quoi: 'La réserve du Paris Saint-Germain' },
    { quand: 'Avant', quoi: 'L’AS Cherbourg, en National 3' },
    { quand: 'Avant', quoi: 'Deux saisons en Géorgie' },
    { quand: 'Août 2024', quoi: 'Fonde Casa Besports à Cherbourg-en-Cotentin' },
    { quand: 'Avril 2026', quoi: 'Devient correspondant de La Manche Libre à Cherbourg' }
  ],
  capitaineMot: 'J’ai connu les vestiaires. Je sais ce que pèse un match que personne ne raconte.',

  remplacantsTitre: 'Remplaçants',
  remplacants: 'Aucun. Ici, tout le monde entre en jeu.',

  observationsTitre: 'Observations de l’arbitre',
  observations: [
    'Aucun carton. Beaucoup de cœur.',
    'Des histoires à n’en plus finir, sur tous les terrains de la Manche.',
    'En préparation : Inside vestiaire, Banc tactique, CASAFLIX, La petite histoire locale.'
  ],

  signatureTitre: 'Signatures',
  signatureCasa: 'Pour Casa Besports',
  signatureCasaNom: 'K. Allou',
  // Votre vraie signature : une image (photo ou scan sur papier blanc, PNG ou JPG). Vide = le nom écrit au stylo ci-dessus.
  signatureImage: '',
  signatureVous: 'Votre signature',
  signatureAide: 'Signez ici avec le doigt ou la souris',
  signatureMerci: 'Vous êtes sur la feuille. Racontez-nous votre histoire.',
  tampon: 'Bon pour le match'
};
