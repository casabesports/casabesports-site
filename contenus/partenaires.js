/*
 * Casa Besports — les partenaires (page Partenaires).
 * site / app : liens vers le site et l’application du partenaire ; le site y ajoute automatiquement la marque
 *   « vient de Casa Besports » (utm_source=casabesports, utm_campaign=partenaire-<id>, ref=casabesports)
 * tier : Platinum, Or ou Club · color : couleur du logo (#xxxxxx) · mono : lettre du logo (si pas d’image) · logo : image du logo (assets/partenaires/…)
 * perk : avantage offert (vide = pas d’encadré) · real : true pour un vrai partenaire
 * logoFond : couleur derrière le logo, pour qu’il remplisse son cadre (#ffffff blanc par défaut, #000000 noir…)
 * adresse · telephone : un numéro par ligne, avec le nom après un tiret (« 07 00 00 00 00 - Prénom Nom ») · horaires : une ligne par jour (« Lundi : fermé »)
 * clubs : identifiants des clubs que le partenaire accompagne (section Clubs), ex. ["as-cherbourg"] · principal : ceux dont il est le partenaire principal
 *   (cochés dans l’admin › Partenaires › Clubs accompagnés ; affichés dans le filtre « Voir par club » et dans le bandeau « Ils soutiennent le club » de chaque club)
 * diffusion : facultatif, le partenaire diffuse les matchs du Direct BE+ (ex. « Matchs du week-end sur grand écran ») ; affiché dans « Regarder ensemble » du Direct. Seulement avec son accord.
 * rdv : lien de prise de rendez-vous en ligne (Calendly, Outlook Bookings, Google Agenda…), facultatif. Vide = prise de rendez-vous intégrée (OlistO)
 * rdvCreneaux / rdvDuree : horaires proposés (ex. « 09:00, 10:00, 14:00 ») et durée du rendez-vous en minutes, pour la prise de rendez-vous intégrée
 * email : adresse de contact du partenaire (affichée sur sa fiche ; pour OlistO, les demandes du formulaire lui sont aussi transmises)
 * Modifiable depuis l’espace administrateur (Contenus du site). Une version modifiée en ligne passe avant ce fichier.
 */
window.CASA_PARTENAIRES = [
  {
    "id": "olisto",
    "name": "OlistO",
    "mono": "O",
    "logo": "assets/partenaires/olisto.png",
    "sector": "Crédit immobilier · regroupement de crédits · assurance emprunteur",
    "city": "Réseau de courtage",
    "tier": "Platinum",
    "color": "#163a5f",
    "since": 2026,
    "perk": "Étude de votre projet offerte",
    "telephone": "06 05 60 91 42 - Kader Allou",
    "email": "k.allou@olisto.fr",
    "site": "https://olisto.fr/",
    "app": "",
    "rdv": "",
    "rdvCreneaux": "09:00, 10:00, 11:00, 14:00, 15:00, 16:00, 17:00, 18:00",
    "rdvDuree": 45,
    "desc": "Réseau de courtage en crédit immobilier, regroupement de crédits, assurance emprunteur, prêt professionnel et immobilier neuf. Partenaire Casa Besports.",
    "real": true
  },
  {
    "id": "le-narval",
    "name": "Le Narval",
    "mono": "N",
    "logo": "assets/partenaires/le-narval.png",
    "sector": "Bar · tabac",
    "city": "Cherbourg-en-Cotentin",
    "tier": "Club",
    "color": "#5b7190",
    "since": 2026,
    "perk": "",
    "adresse": "38 quai de Caligny, 50100 Cherbourg-en-Cotentin",
    "telephone": "07 67 98 25 66 - Axel Le Moing\n07 69 64 39 05 - Mahé Le Moing",
    "horaires": "Lundi : 10h – 23h\nMardi : 10h – 23h\nMercredi : 10h – 23h\nJeudi : 10h – minuit\nVendredi : 10h – minuit\nSamedi : 10h – minuit\nDimanche : 10h – 23h",
    "site": "https://www.facebook.com/103204388895005",
    "app": "",
    "desc": "Bar-tabac du quai de Caligny, à Cherbourg-en-Cotentin. Partenaire Casa Besports.",
    "real": true
  },
  {
    "id": "driver50",
    "name": "Driver50",
    "mono": "D",
    "logo": "assets/partenaires/driver50.png",
    "logoFond": "#000000",
    "sector": "VTC · chauffeur privé",
    "city": "Cherbourg-en-Cotentin",
    "tier": "Club",
    "color": "#111111",
    "since": 2026,
    "perk": "",
    "adresse": "",
    "telephone": "07 81 07 24 71",
    "horaires": "",
    "site": "",
    "app": "",
    "desc": "VTC à Cherbourg, avec Boris Rachine. Partenaire Casa Besports.",
    "real": true
  },
  {
    "id": "rocher",
    "name": "Rocher",
    "mono": "R",
    "logo": "assets/partenaires/rocher.png",
    "sector": "",
    "city": "",
    "tier": "Club",
    "color": "#0a0c0e",
    "since": 2026,
    "perk": "",
    "telephone": "",
    "email": "",
    "site": "https://rocher.kader-allou-pro.workers.dev/",
    "app": "https://rocher.kader-allou-pro.workers.dev/app/",
    "desc": "",
    "real": true
  }
];
