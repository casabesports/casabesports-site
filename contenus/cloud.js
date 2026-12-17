/*
 * BE+ Cloud — les offres de capacité de stockage (espace personnel rattaché à « Ma trajectoire »).
 * id : commence toujours par « cloud- » et ne change plus une fois vendu · go : capacité en Go
 * mois / an : prix TTC de l'abonnement (0 = pas d'abonnement) · achat : prix TTC d'un achat unique valable 1 an (0 = pas d'achat)
 * Le prix et la capacité sont relus par la fonction de paiement (Supabase « paiement ») : le navigateur ne fixe jamais le prix.
 * masque: true = offre retirée de la vente (les abonnés la gardent) · surDevis: true = pas de paiement en ligne (clubs pros).
 * Modifiable depuis l’espace administrateur (Contenus du site › BE+ Cloud : offres).
 * PRIX PROPOSÉS le 2026-12-17, à valider (coût de stockage Cloudflare R2 ≈ 0,0185 $ par Go et par mois, téléchargements gratuits).
 */
window.CASA_CLOUD_OFFRES = [
  { "id": "cloud-5", "name": "BE+ Cloud 5 Go", "go": 5, "mois": 1.49, "an": 14.9, "achat": 0, "perks": ["Environ 3 matchs filmés en HD", "Photos, PDF, CV et statistiques", "Partage avec votre entraîneur"] },
  { "id": "cloud-25", "name": "BE+ Cloud 25 Go", "go": 25, "mois": 2.99, "an": 29.9, "achat": 34.9, "perks": ["Environ 15 matchs filmés en HD", "Une saison complète de vidéos", "Partage, liens temporaires, profil public"] },
  { "id": "cloud-50", "name": "BE+ Cloud 50 Go", "go": 50, "mois": 4.49, "an": 44.9, "achat": 49.9, "perks": ["Environ 30 matchs filmés en HD", "Deux saisons de vidéos"] },
  { "id": "cloud-100", "name": "BE+ Cloud 100 Go", "go": 100, "mois": 6.99, "an": 69.9, "achat": 79.9, "perks": ["Environ 60 matchs filmés en HD", "Pour les joueurs qui filment tout"] },
  { "id": "cloud-250", "name": "BE+ Cloud 250 Go", "go": 250, "mois": 12.99, "an": 129, "achat": 0, "perks": ["Pour les entraîneurs et analystes", "Plusieurs équipes, plusieurs saisons"] },
  { "id": "cloud-500", "name": "BE+ Cloud 500 Go", "go": 500, "mois": 19.99, "an": 199, "achat": 0, "perks": ["Pour les staffs techniques"] },
  { "id": "cloud-1000", "name": "BE+ Cloud 1 To", "go": 1000, "mois": 34.99, "an": 349, "achat": 0, "perks": ["Pour les clubs et les centres de formation"] },
  { "id": "cloud-club", "name": "Pack club (places pour les joueurs)", "go": 0, "mois": 0, "an": 0, "achat": 0, "surDevis": true, "perks": ["Un espace pour chaque joueur du club", "Code à distribuer aux licenciés", "Capacité au choix, offre personnalisée pour les clubs professionnels"] }
];
