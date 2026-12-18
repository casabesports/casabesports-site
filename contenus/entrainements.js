/*
 * BE+ Entraînements — les séances et les programmes au poids du corps de « Ma trajectoire » (onglet Entraînements).
 * Les exercices eux-mêmes (nom, consignes, dessin animé) sont décrits dans js/entrainements.js : ici on n'écrit que leur identifiant (« ex »).
 * Identifiants d'exercices : jacks, genoux, squat, squat-saute, fente, fente-laterale, chaise, pont, pont-1j, mollets, marche,
 *   pompe, pompe-genoux, pompe-inclinee, traction, planche, superman, creux, grimpeur, ours, burpee, sprint.
 *
 * SÉANCES (seances)
 *  id : ne change plus une fois publiée · nom · lieu : interieur ou exterieur · niveau : 1 débutant, 2 confirmé, 3 avancé
 *  duree : minutes environ · objectif : une phrase · tours : nombre de tours du circuit · repos : secondes entre deux exercices
 *  be : true = réservée aux abonnés BE+ (séances des programmes) · masque : true = retirée
 *  exos : la liste du circuit, chaque exercice avec « reps » (répétitions) OU « sec » (secondes)
 *
 * PROGRAMMES (programmes) — inclus dans l'abonnement BE+
 *  id · nom · pour : à qui il s'adresse · semaines · parSemaine : séances par semaine
 *  seances : identifiants des séances, dans l'ordre de la semaine · progression : volume de chaque semaine en % (80 = semaine allégée)
 *  perks : ce qu'apporte le programme · masque : true = retiré
 *
 * Modifiable depuis l'espace administrateur (Contenus du site › Entraînements BE+).
 * Ces séances sont des repères pour des personnes en bonne santé : elles ne remplacent ni un avis médical ni un éducateur diplômé.
 */
window.CASA_ENTRAINEMENTS = {
  "seances": [
    { "id": "reveil", "nom": "Réveil musculaire", "lieu": "interieur", "niveau": 1, "duree": 15, "objectif": "Remettre tout le corps en route, sans saut, dans 2 m².", "tours": 3, "repos": 20,
      "exos": [{ "ex": "jacks", "sec": 30 }, { "ex": "squat", "reps": 12 }, { "ex": "pompe-genoux", "reps": 8 }, { "ex": "planche", "sec": 20 }, { "ex": "pont", "reps": 12 }] },
    { "id": "gainage", "nom": "Gainage solide", "lieu": "interieur", "niveau": 1, "duree": 15, "objectif": "Un tronc solide protège le dos et rend chaque geste plus efficace.", "tours": 3, "repos": 20,
      "exos": [{ "ex": "planche", "sec": 25 }, { "ex": "superman", "reps": 10 }, { "ex": "pont", "reps": 12 }, { "ex": "creux", "sec": 15 }, { "ex": "chaise", "sec": 25 }] },
    { "id": "salon", "nom": "Full body au salon", "lieu": "interieur", "niveau": 2, "duree": 25, "objectif": "Tout le corps travaille : jambes, bras, gainage et cardio.", "tours": 4, "repos": 20,
      "exos": [{ "ex": "squat", "reps": 15 }, { "ex": "pompe", "reps": 10 }, { "ex": "fente", "reps": 16 }, { "ex": "grimpeur", "sec": 30 }, { "ex": "planche", "sec": 40 }, { "ex": "jacks", "sec": 40 }] },
    { "id": "cardio", "nom": "Cardio express", "lieu": "interieur", "niveau": 2, "duree": 20, "objectif": "Faire monter le cœur et le souffle en peu de temps.", "tours": 4, "repos": 20,
      "exos": [{ "ex": "jacks", "sec": 40 }, { "ex": "genoux", "sec": 30 }, { "ex": "squat-saute", "reps": 10 }, { "ex": "grimpeur", "sec": 30 }, { "ex": "burpee", "reps": 6 }] },
    { "id": "force-maison", "nom": "Force maison", "lieu": "interieur", "niveau": 3, "duree": 35, "objectif": "Un circuit dense pour les athlètes habitués.", "tours": 4, "repos": 25,
      "exos": [{ "ex": "pompe", "reps": 15 }, { "ex": "fente-laterale", "reps": 12 }, { "ex": "squat-saute", "reps": 12 }, { "ex": "creux", "sec": 30 }, { "ex": "burpee", "reps": 10 }, { "ex": "chaise", "sec": 45 }] },
    { "id": "parc", "nom": "Parc découverte", "lieu": "exterieur", "niveau": 1, "duree": 20, "objectif": "Un banc ou une marche suffit : on prend l'air et on se renforce.", "tours": 3, "repos": 25,
      "exos": [{ "ex": "marche", "reps": 20 }, { "ex": "pompe-inclinee", "reps": 10 }, { "ex": "squat", "reps": 15 }, { "ex": "planche", "sec": 25 }, { "ex": "genoux", "sec": 30 }] },
    { "id": "banc-barre", "nom": "Banc et barre", "lieu": "exterieur", "niveau": 2, "duree": 30, "objectif": "Le parcours sportif ou l'aire de street workout : tirer, pousser, monter.", "tours": 4, "repos": 30,
      "exos": [{ "ex": "traction", "reps": 5 }, { "ex": "pompe-inclinee", "reps": 15 }, { "ex": "marche", "reps": 24 }, { "ex": "fente", "reps": 20 }, { "ex": "grimpeur", "sec": 40 }] },
    { "id": "sprints", "nom": "Sprints et appuis", "lieu": "exterieur", "niveau": 3, "duree": 30, "objectif": "Vitesse, changements d'appuis et explosivité, sur herbe ou sur piste.", "tours": 5, "repos": 30,
      "exos": [{ "ex": "sprint", "sec": 15 }, { "ex": "squat-saute", "reps": 10 }, { "ex": "fente-laterale", "reps": 12 }, { "ex": "burpee", "reps": 8 }, { "ex": "ours", "sec": 30 }] },
    { "id": "explosivite", "nom": "Explosivité", "lieu": "interieur", "niveau": 2, "duree": 25, "objectif": "Démarrer plus vite, sauter plus haut : la base des sports collectifs.", "tours": 4, "repos": 30, "be": true,
      "exos": [{ "ex": "squat-saute", "reps": 10 }, { "ex": "fente-laterale", "reps": 12 }, { "ex": "genoux", "sec": 20 }, { "ex": "burpee", "reps": 8 }, { "ex": "mollets", "reps": 20 }] },
    { "id": "prevention", "nom": "Prévention des blessures", "lieu": "interieur", "niveau": 1, "duree": 20, "objectif": "Chevilles, genoux, ischios et dos : moins de pépins dans la saison.", "tours": 3, "repos": 20, "be": true,
      "exos": [{ "ex": "pont-1j", "reps": 16 }, { "ex": "fente-laterale", "reps": 10 }, { "ex": "planche", "sec": 30 }, { "ex": "superman", "reps": 12 }, { "ex": "mollets", "reps": 20 }, { "ex": "chaise", "sec": 30 }] },
    { "id": "force-haut", "nom": "Force du haut du corps", "lieu": "interieur", "niveau": 2, "duree": 25, "objectif": "Pousser, tirer et gainer pour les contacts et les duels.", "tours": 4, "repos": 30, "be": true,
      "exos": [{ "ex": "pompe", "reps": 12 }, { "ex": "pompe-inclinee", "reps": 15 }, { "ex": "ours", "sec": 30 }, { "ex": "creux", "sec": 25 }, { "ex": "superman", "reps": 12 }] },
    { "id": "intervalles", "nom": "Endurance par intervalles", "lieu": "interieur", "niveau": 2, "duree": 25, "objectif": "30 secondes d'effort, de courtes pauses : le souffle des fins de match.", "tours": 5, "repos": 15, "be": true,
      "exos": [{ "ex": "jacks", "sec": 30 }, { "ex": "genoux", "sec": 30 }, { "ex": "grimpeur", "sec": 30 }, { "ex": "squat-saute", "sec": 30 }, { "ex": "burpee", "sec": 30 }] }
  ],
  "programmes": [
    { "id": "prepa-collectifs", "nom": "Prépa physique sports collectifs", "pour": "Football, handball, basket, rugby, volley", "semaines": 8, "parSemaine": 3,
      "seances": ["explosivite", "prevention", "salon"], "progression": "100,110,120,80,115,125,135,85",
      "perks": ["Explosivité, appuis et souffle", "Une séance de prévention chaque semaine", "Une semaine allégée toutes les 4 semaines"] },
    { "id": "force", "nom": "Force au poids du corps", "pour": "Prendre de la force sans matériel", "semaines": 8, "parSemaine": 3,
      "seances": ["force-haut", "force-maison", "prevention"], "progression": "100,110,120,80,115,125,135,85",
      "perks": ["Pompes, gainage et jambes", "Charge qui monte chaque semaine", "Variantes plus dures quand c'est trop facile"] },
    { "id": "cardio-affutage", "nom": "Cardio et affûtage", "pour": "Retrouver du souffle et s'affûter", "semaines": 6, "parSemaine": 3,
      "seances": ["intervalles", "cardio", "sprints"], "progression": "100,110,120,85,120,130",
      "perks": ["Intervalles courts", "Une séance dehors par semaine", "Idéal avant une reprise de saison"] },
    { "id": "reprise", "nom": "Reprise en douceur", "pour": "Après une coupure, ou pour débuter", "semaines": 6, "parSemaine": 2,
      "seances": ["reveil", "gainage"], "progression": "90,100,105,90,110,115",
      "perks": ["Sans saut au départ", "Deux séances courtes par semaine", "Pour reprendre confiance"] },
    { "id": "plein-air", "nom": "Plein air", "pour": "Parc, plage, stade ou parcours sportif", "semaines": 8, "parSemaine": 3,
      "seances": ["parc", "banc-barre", "sprints"], "progression": "100,110,120,80,115,125,135,85",
      "perks": ["Un banc et une barre suffisent", "Vitesse et force", "Pour profiter du Cotentin"] }
  ]
};
