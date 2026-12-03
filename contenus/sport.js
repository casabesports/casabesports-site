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
 */
window.CASA_SPORT = {
  maj: '2026-11-29T18:10:00+01:00',
  sources: [
    'https://us-avranches.fr/calendrier-resultats-2026-2027/',
    'https://footamateur.ouest-france.fr/national-1-les-resultats-et-buteurs-des-20-et-21-novembre-2026/'
  ],
  comps: {
    Football: [{ id: 'cdf', label: 'Coupe de France' }, { id: 'r2', label: 'Régional 2' }, { id: 'r1', label: 'Régional 1' }, { id: 'national-1', label: 'National 1' }],
    Basketball: [{ id: 'tic', label: 'Tournoi international' }],
    'Water-polo': [{ id: 'cdm', label: 'Coupe de la Manche' }],
    Rugby: [{ id: 'gala', label: 'Matchs de gala' }]
  },
  tables: {},
  matches: [
    { id: 'national-1-2026-11-21-vendee-poire-football-us-avranches-msm', sport: 'Football', comp: 'national-1', date: '2026-11-21', time: '', home: 'Vendée Poiré Football', away: 'US Avranches MSM', hs: 2, as: 0, status: 'done', venue: 'Stade de l’Idonnière, Le Poiré-sur-Vie', source: 'https://footamateur.ouest-france.fr/national-1-les-resultats-et-buteurs-des-20-et-21-novembre-2026/' },
    { id: 'national-1-2026-12-05-us-avranches-msm-stade-briochin', sport: 'Football', comp: 'national-1', date: '2026-12-05', time: '', home: 'US Avranches MSM', away: 'Stade Briochin', hs: null, as: null, status: 'up', venue: 'Stade René Fenouillère, Avranches', source: 'https://us-avranches.fr/calendrier-resultats-2026-2027/' },
    { id: 'national-1-2026-12-12-us-saint-malo-us-avranches-msm', sport: 'Football', comp: 'national-1', date: '2026-12-12', time: '', home: 'US Saint-Malo', away: 'US Avranches MSM', hs: null, as: null, status: 'up', venue: 'Stade de Marville, Saint-Malo', source: 'https://us-avranches.fr/calendrier-resultats-2026-2027/' }
  ],
  teamClub: { 'US Avranches MSM': 'us-avranches' },
  clubs: []
};
