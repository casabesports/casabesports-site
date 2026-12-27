/*
 * Casa Besports — résultats, calendriers et classements réels.
 * Mis à jour par l'automatisation « Résultats et classements » (voir docs/AUTOMATISATIONS.md).
 * Tant qu'une compétition n'a pas de données ici, le site affiche « aucune donnée » au lieu d'inventer.
 *
 * comps   : { Discipline: [{ id, label }] }                       compétitions affichées dans « Le Terrain »
 * tables  : { idCompetition: [{ team, j, g, n, p, diff, pts, form }] }   classement (form : 'VND…', 5 derniers)
 * matches : [{ id, sport, comp, date: 'AAAA-MM-JJ', time: 'HH:MM', home, away, hs, as, status: 'done'|'up', venue, source }]
 * stats   : facultatif, sur un match : { 'Général': { 'Possession (%)': [55, 45], 'Tirs': [12, 8] }, 'Défense': {…}, 'Milieu': {…}, 'Attaque': {…} }
 *           (domicile, extérieur) ; affiché dans la feuille de stats de la fiche match, seulement si la rédaction l'a saisi.
 * teamClub: { 'Nom d’équipe tel qu’affiché': 'idClub' }            relie une équipe à sa fiche club
 * clubs   : [{ id, name, sport, city }]                            clubs supplémentaires
 * buteurs : facultatif, { idCompetition: [{ joueur, team, buts }] }  meilleurs buteurs de la saison (onglet Classement du Terrain),
 *           seulement à partir d'une source réelle (feuilles de match, comptes rendus de presse) ; jamais inventé.
 */
window.CASA_SPORT = {
  maj: '2026-12-27T18:10:00+01:00',
  sources: [
    'https://us-avranches.fr/calendrier-resultats-2026-2027/',
    'https://footamateur.ouest-france.fr/national-1-les-resultats-et-buteurs-des-20-et-21-novembre-2026/',
    'https://footamateur.ouest-france.fr/national-1-les-resultats-et-buteurs-des-matchs-des-4-5-et-6-decembre/',
    'https://footamateur.ouest-france.fr/national-1-les-resultats-des-matchs-avances-du-11-decembre/',
    'https://footamateur.ouest-france.fr/national-1-les-resultats-et-buteurs-des-matchs-des-11-et-12-decembre/',
    'https://classementnational.fr/division/national-1-groupe-b/',
    'https://www.ski-nordique.net/?id=6752761'
  ],
  comps: {
    Football: [{ id: 'cdf', label: 'Coupe de France' }, { id: 'r2', label: 'Régional 2' }, { id: 'r1', label: 'Régional 1' }, { id: 'national-1', label: 'National 1' }],
    Basketball: [{ id: 'tic', label: 'Tournoi international' }],
    'Water-polo': [{ id: 'cdm', label: 'Coupe de la Manche' }],
    Rugby: [{ id: 'gala', label: 'Matchs de gala' }]
  },
  tables: {
    'national-1': [
      { team: 'Angoulême Charente FC', j: 12, g: 9, n: 2, p: 1, diff: 10, pts: 29, form: 'VVVVD' },
      { team: 'US Avranches MSM', j: 12, g: 8, n: 2, p: 2, diff: 14, pts: 26, form: 'VVDVV' },
      { team: 'Aviron Bayonnais FC', j: 12, g: 7, n: 3, p: 2, diff: 5, pts: 24, form: 'DNVVN' },
      { team: 'Vendée Les Herbiers Football', j: 12, g: 6, n: 3, p: 3, diff: 7, pts: 21, form: 'NVVVV' },
      { team: 'Dinan Léhon FC', j: 12, g: 5, n: 4, p: 3, diff: 0, pts: 19, form: 'NVNVD' },
      { team: 'Vendée Poiré Football', j: 12, g: 6, n: 1, p: 5, diff: 3, pts: 19, form: 'NDVVV' },
      { team: 'FC Lorient 2', j: 12, g: 6, n: 1, p: 5, diff: 9, pts: 19, form: 'NVDDV' },
      { team: 'Tarbes Pyrénées Football', j: 12, g: 4, n: 4, p: 4, diff: 1, pts: 16, form: 'VNDVD' },
      { team: 'US Granville', j: 12, g: 4, n: 3, p: 5, diff: -6, pts: 15, form: 'NDDDV' },
      { team: 'Saint-Colomban Locminé', j: 11, g: 4, n: 3, p: 4, diff: 1, pts: 15, form: 'VVNVD' },
      { team: 'US Saint-Malo', j: 12, g: 3, n: 3, p: 6, diff: -1, pts: 12, form: 'NDDDD' },
      { team: 'Stade Briochin', j: 12, g: 2, n: 6, p: 4, diff: -3, pts: 12, form: 'DDNDN' },
      { team: 'Voltigeurs Châteaubriant', j: 11, g: 2, n: 5, p: 4, diff: -6, pts: 11, form: 'NNVDV' },
      { team: 'Olympique Saumur FC', j: 12, g: 3, n: 1, p: 8, diff: -11, pts: 10, form: 'DDVDD' },
      { team: 'FC Chauray', j: 12, g: 1, n: 3, p: 8, diff: -12, pts: 6, form: 'DNVDN' },
      { team: 'GSI Pontivy', j: 12, g: 0, n: 6, p: 6, diff: -11, pts: 6, form: 'NDDDN' }
    ]
  },
  matches: [
    { id: 'national-1-2026-11-21-vendee-poire-football-us-avranches-msm', sport: 'Football', comp: 'national-1', date: '2026-11-21', time: '', home: 'Vendée Poiré Football', away: 'US Avranches MSM', hs: 2, as: 0, status: 'done', venue: 'Stade de l’Idonnière, Le Poiré-sur-Vie', source: 'https://footamateur.ouest-france.fr/national-1-les-resultats-et-buteurs-des-20-et-21-novembre-2026/' },
    { id: 'national-1-2026-12-04-us-avranches-msm-stade-briochin', sport: 'Football', comp: 'national-1', date: '2026-12-04', time: '', home: 'US Avranches MSM', away: 'Stade Briochin', hs: 3, as: 0, status: 'done', venue: 'Stade René Fenouillère, Avranches', source: 'https://footamateur.ouest-france.fr/national-1-les-resultats-et-buteurs-des-matchs-des-4-5-et-6-decembre/' },
    { id: 'national-1-2026-12-04-vendee-les-herbiers-football-us-granville', sport: 'Football', comp: 'national-1', date: '2026-12-04', time: '', home: 'Vendée Les Herbiers Football', away: 'US Granville', hs: 8, as: 2, status: 'done', venue: '', source: 'https://footamateur.ouest-france.fr/national-1-les-resultats-et-buteurs-des-matchs-des-4-5-et-6-decembre/' },
    { id: 'national-1-2026-12-11-us-saint-malo-us-avranches-msm', sport: 'Football', comp: 'national-1', date: '2026-12-11', time: '', home: 'US Saint-Malo', away: 'US Avranches MSM', hs: 2, as: 3, status: 'done', venue: 'Stade de Marville, Saint-Malo', source: 'https://footamateur.ouest-france.fr/national-1-les-resultats-des-matchs-avances-du-11-decembre/' },
    { id: 'national-1-2026-12-12-us-granville-dinan-lehon-fc', sport: 'Football', comp: 'national-1', date: '2026-12-12', time: '18:00', home: 'US Granville', away: 'Dinan Léhon FC', hs: 3, as: 1, status: 'done', venue: 'Granville', source: 'https://footamateur.ouest-france.fr/national-1-les-resultats-et-buteurs-des-matchs-des-11-et-12-decembre/' },
    { id: 'national-1-2027-01-09-us-avranches-msm-us-granville', sport: 'Football', comp: 'national-1', date: '2027-01-09', time: '', home: 'US Avranches MSM', away: 'US Granville', hs: null, as: null, status: 'up', venue: 'Stade René Fenouillère, Avranches', source: 'https://us-avranches.fr/calendrier-resultats-2026-2027/' }
  ],
  teamClub: { 'US Avranches MSM': 'us-avranches', 'US Granville': 'us-granville' },
  buteurs: {},
  clubs: [{ id: 'us-granville', name: 'US Granville', sport: 'Football', city: 'Granville' }]
};
