/*
 * Casa Besports — « Devine le joueur » (rubrique Jeux, #/jeux) : les parcours des joueurs et les clubs sur la carte.
 *
 * Le jeu montre le parcours d'un joueur sur une carte : ses clubs, numérotés dans l'ordre (1 = premier club pro).
 * Il faut trouver le joueur. Après chaque erreur, un indice : nationalité, poste, années de carrière, initiales.
 *
 * Une ligne de CASA_DEVINE_JOUEURS = [ nom, nationalité, poste, [clubs dans l'ordre], années ]
 *   clubs : identifiants de CASA_DEVINE_CLUBS, dans l'ordre de la carrière en équipe première.
 *           Un club où il est revenu est écrit une deuxième fois (il porte alors deux numéros sur la carte).
 *           Les prêts de moins de 4 mois ne sont pas comptés.
 * Une ligne de CASA_DEVINE_CLUBS = id: [ nom affiché, sigle (3 ou 4 lettres, dans la pastille), ville, latitude, longitude ]
 *
 * Seulement des joueurs à la carrière terminée, pour que les parcours restent justes.
 * Les 55 parcours ont été vérifiés le 30 décembre 2026 sur l'encadré « Carrière senior » de leur fiche Wikipédia
 * (clubs, ordre, années, prêts). À vérifier de la même façon avant d'ajouter un joueur. Pour ajouter un joueur : une ligne de plus,
 * au même format (et ses clubs manquants dans CASA_DEVINE_CLUBS).
 */
window.CASA_DEVINE_CLUBS = {
  // France
  om: ['OM', 'OM', 'Marseille', 43.27, 5.40], psg: ['Paris SG', 'PSG', 'Paris', 48.84, 2.25], monaco: ['Monaco', 'ASM', 'Monaco', 43.73, 7.42],
  bordeaux: ['Bordeaux', 'FCGB', 'Bordeaux', 44.84, -0.58], cannes: ['Cannes', 'ASC', 'Cannes', 43.55, 7.01], nantes: ['Nantes', 'FCN', 'Nantes', 47.26, -1.52],
  lyon: ['Lyon', 'OL', 'Lyon', 45.77, 4.98], lille: ['Lille', 'LOSC', 'Lille', 50.61, 3.13], lemans: ['Le Mans', 'MUC', 'Le Mans', 47.96, 0.22],
  guingamp: ['Guingamp', 'EAG', 'Guingamp', 48.56, -3.15], boulogne: ['Boulogne', 'USBCO', 'Boulogne-sur-Mer', 50.73, 1.61], ales: ['Alès', 'OAC', 'Alès', 44.13, 4.08],
  brest: ['Brest', 'SB29', 'Brest', 48.40, -4.46], metz: ['Metz', 'FCM', 'Metz', 49.11, 6.16], nice: ['Nice', 'OGCN', 'Nice', 43.71, 7.19],
  montpellier: ['Montpellier', 'MHSC', 'Montpellier', 43.62, 3.81], nimes: ['Nîmes', 'NO', 'Nîmes', 43.82, 4.36], saintetienne: ['Saint-Étienne', 'ASSE', 'Saint-Étienne', 45.46, 4.39],
  auxerre: ['Auxerre', 'AJA', 'Auxerre', 47.79, 3.59], grenoble: ['Grenoble', 'GF38', 'Grenoble', 45.19, 5.74], strasbourg: ['Strasbourg', 'RCSA', 'Strasbourg', 48.56, 7.75],
  valenciennes: ['Valenciennes', 'VAFC', 'Valenciennes', 50.35, 3.53], reims: ['Reims', 'SDR', 'Reims', 49.25, 4.03],
  saintpierroise: ['JS Saint-Pierroise', 'JSSP', 'Saint-Pierre (La Réunion)', -21.34, 55.48], legecapferret: ['Lège-Cap-Ferret', 'USLCF', 'Lège-Cap-Ferret', 44.79, -1.15], rennes: ['Rennes', 'SRFC', 'Rennes', 48.11, -1.71],
  // Angleterre
  arsenal: ['Arsenal', 'ARS', 'Londres', 51.55, -0.11], chelsea: ['Chelsea', 'CHE', 'Londres', 51.48, -0.19], westham: ['West Ham', 'WHU', 'Londres', 51.54, 0.02],
  tottenham: ['Tottenham', 'TOT', 'Londres', 51.60, -0.07], mancity: ['Man City', 'MCI', 'Manchester', 53.48, -2.20], manutd: ['Man United', 'MUN', 'Manchester', 53.46, -2.29],
  liverpool: ['Liverpool', 'LIV', 'Liverpool', 53.43, -2.96], everton: ['Everton', 'EVE', 'Liverpool', 53.44, -2.97], newcastle: ['Newcastle', 'NEW', 'Newcastle', 54.98, -1.62],
  stoke: ['Stoke', 'STK', 'Stoke-on-Trent', 52.99, -2.18], derby: ['Derby', 'DER', 'Derby', 52.92, -1.45], southampton: ['Southampton', 'SOU', 'Southampton', 50.91, -1.39],
  astonvilla: ['Aston Villa', 'AVL', 'Birmingham', 52.51, -1.88], bolton: ['Bolton', 'BOL', 'Bolton', 53.58, -2.54], blackburn: ['Blackburn', 'BLB', 'Blackburn', 53.73, -2.49],
  // Espagne
  real: ['Real Madrid', 'RMA', 'Madrid', 40.45, -3.69], atletico: ['Atlético', 'ATM', 'Madrid', 40.40, -3.72], barca: ['Barcelone', 'FCB', 'Barcelone', 41.38, 2.12],
  seville: ['Séville', 'SEV', 'Séville', 37.38, -5.97], celta: ['Celta Vigo', 'CEL', 'Vigo', 42.21, -8.74], malaga: ['Málaga', 'MAL', 'Málaga', 36.73, -4.43],
  villarreal: ['Villarreal', 'VIL', 'Villarreal', 39.94, -0.10], bilbao: ['Athletic Bilbao', 'ATH', 'Bilbao', 43.26, -2.95], valence: ['Valence', 'VAL', 'Valence', 39.47, -0.36],
  realsociedad: ['Real Sociedad', 'RSO', 'Saint-Sébastien', 43.30, -1.97], eibar: ['Eibar', 'EIB', 'Eibar', 43.18, -2.47], gijon: ['Sporting Gijón', 'SPG', 'Gijón', 43.54, -5.64],
  saragosse: ['Saragosse', 'ZAR', 'Saragosse', 41.64, -0.90],
  // Italie
  juve: ['Juventus', 'JUV', 'Turin', 45.11, 7.64], inter: ['Inter', 'INT', 'Milan', 45.48, 9.12], milan: ['AC Milan', 'ACM', 'Milan', 45.48, 9.12],
  roma: ['AS Roma', 'ROM', 'Rome', 41.93, 12.45], lazio: ['Lazio', 'LAZ', 'Rome', 41.93, 12.45], napoli: ['Naples', 'NAP', 'Naples', 40.83, 14.19],
  parme: ['Parme', 'PAR', 'Parme', 44.79, 10.34], fiorentina: ['Fiorentina', 'FIO', 'Florence', 43.78, 11.28], salernitana: ['Salernitana', 'SAL', 'Salerne', 40.65, 14.82],
  brescia: ['Brescia', 'BRE', 'Brescia', 45.57, 10.23], reggina: ['Reggina', 'REG', 'Reggio de Calabre', 38.11, 15.65], sampdoria: ['Sampdoria', 'SAM', 'Gênes', 44.42, 8.95],
  padoue: ['Padoue', 'PAD', 'Padoue', 45.39, 11.88], como: ['Côme', 'COM', 'Côme', 45.81, 9.07],
  // Allemagne
  bayern: ['Bayern', 'FCB', 'Munich', 48.22, 11.62], schalke: ['Schalke 04', 'S04', 'Gelsenkirchen', 51.55, 7.07], werder: ['Werder Brême', 'SVW', 'Brême', 53.07, 8.84],
  hambourg: ['Hambourg', 'HSV', 'Hambourg', 53.59, 9.90], kaiserslautern: ['Kaiserslautern', 'FCK', 'Kaiserslautern', 49.43, 7.78], leverkusen: ['Leverkusen', 'B04', 'Leverkusen', 51.04, 7.00],
  stuttgart: ['Stuttgart', 'VFB', 'Stuttgart', 48.79, 9.23], homburg: ['Homburg', 'FCH', 'Hombourg', 49.33, 7.33], chemnitz: ['Chemnitz', 'CFC', 'Chemnitz', 50.83, 12.92],
  // Pays-Bas, Belgique, Portugal
  ajax: ['Ajax', 'AJA', 'Amsterdam', 52.31, 4.94], psv: ['PSV', 'PSV', 'Eindhoven', 51.44, 5.47], feyenoord: ['Feyenoord', 'FEY', 'Rotterdam', 51.89, 4.52],
  groningue: ['Groningue', 'GRO', 'Groningue', 53.21, 6.56], denbosch: ['Den Bosch', 'DBO', 'Bois-le-Duc', 51.69, 5.30], heerenveen: ['Heerenveen', 'HEE', 'Heerenveen', 52.96, 5.94],
  anderlecht: ['Anderlecht', 'RSCA', 'Bruxelles', 50.83, 4.30], bruges: ['Club Bruges', 'CLB', 'Bruges', 51.19, 3.18], beveren: ['Beveren', 'BEV', 'Beveren', 51.21, 4.26],
  sporting: ['Sporting', 'SCP', 'Lisbonne', 38.76, -9.16], porto: ['FC Porto', 'FCP', 'Porto', 41.16, -8.58],
  // Reste de l'Europe
  malmo: ['Malmö', 'MFF', 'Malmö', 55.59, 12.99], galatasaray: ['Galatasaray', 'GS', 'Istanbul', 41.10, 28.99], fenerbahce: ['Fenerbahçe', 'FB', 'Istanbul', 40.99, 29.04],
  basaksehir: ['Başakşehir', 'IBFK', 'Istanbul', 41.08, 28.81], antalyaspor: ['Antalyaspor', 'ANT', 'Antalya', 36.89, 30.71], dynamokiev: ['Dynamo Kiev', 'DYN', 'Kiev', 50.45, 30.52],
  metalurh: ['Metalurh Donetsk', 'MET', 'Donetsk', 48.00, 37.80], olympiakos: ['Olympiakos', 'OLY', 'Le Pirée', 37.95, 23.66], sparta: ['Sparta Prague', 'SPA', 'Prague', 50.10, 14.42],
  blsany: ['Chmel Blšany', 'BLS', 'Blšany', 50.22, 13.47],
  // Amériques
  nyrb: ['New York Red Bulls', 'NYRB', 'New York', 40.74, -74.15], nycfc: ['New York City', 'NYC', 'New York', 40.83, -73.93], metrostars: ['MetroStars', 'MTS', 'New York', 40.81, -74.07],
  nycosmos: ['New York Cosmos', 'NYCO', 'New York', 40.72, -73.60], lagalaxy: ['LA Galaxy', 'LAG', 'Los Angeles', 33.86, -118.26], lafc: ['Los Angeles FC', 'LAFC', 'Los Angeles', 34.01, -118.28],
  dcunited: ['DC United', 'DCU', 'Washington', 38.87, -77.01], orlando: ['Orlando City', 'ORL', 'Orlando', 28.54, -81.39], montreal: ['Impact de Montréal', 'MTL', 'Montréal', 45.56, -73.55],
  phoenix: ['Phoenix Rising', 'PHX', 'Phoenix', 33.45, -112.07], chicago: ['Chicago Fire', 'CHI', 'Chicago', 41.76, -87.81], queretaro: ['Querétaro', 'QRO', 'Querétaro', 20.59, -100.39],
  gremio: ['Grêmio', 'GRE', 'Porto Alegre', -30.07, -51.23], flamengo: ['Flamengo', 'FLA', 'Rio de Janeiro', -22.91, -43.23], fluminense: ['Fluminense', 'FLU', 'Rio de Janeiro', -22.91, -43.23],
  botafogo: ['Botafogo', 'BOT', 'Rio de Janeiro', -22.89, -43.29], vasco: ['Vasco da Gama', 'VAS', 'Rio de Janeiro', -22.89, -43.23], atleticomg: ['Atlético Mineiro', 'CAM', 'Belo Horizonte', -19.87, -43.97],
  cruzeiro: ['Cruzeiro', 'CRU', 'Belo Horizonte', -19.87, -43.97], corinthians: ['Corinthians', 'COR', 'São Paulo', -23.55, -46.47], saopaulo: ['São Paulo', 'SPFC', 'São Paulo', -23.60, -46.72],
  sportrecife: ['Sport Recife', 'SPT', 'Recife', -8.06, -34.90], independiente: ['Independiente', 'CAI', 'Avellaneda', -34.67, -58.37], riverplate: ['River Plate', 'RIV', 'Buenos Aires', -34.55, -58.45],
  boca: ['Boca Juniors', 'BOC', 'Buenos Aires', -34.64, -58.36], newells: ['Newell’s Old Boys', 'NOB', 'Rosario', -32.96, -60.66], estudiantes: ['Estudiantes', 'EDLP', 'La Plata', -34.91, -57.99],
  // Asie, Océanie, Moyen-Orient
  alnassr: ['Al-Nassr', 'NAS', 'Riyad', 24.79, 46.84], algharafa: ['Al-Gharafa', 'GHA', 'Doha', 25.32, 51.45], alsadd: ['Al-Sadd', 'SAD', 'Doha', 25.27, 51.48],
  alarabi: ['Al-Arabi', 'ARA', 'Doha', 25.29, 51.49], qatarsc: ['Qatar SC', 'QSC', 'Doha', 25.29, 51.52], alahli: ['Al-Ahli Dubaï', 'AHL', 'Dubaï', 25.20, 55.31],
  emirates: ['Emirates Club', 'EMI', 'Ras el Khaïmah', 25.79, 55.95], shanghai: ['Shanghai Shenhua', 'SHE', 'Shanghai', 31.23, 121.47], qingdao: ['Qingdao Huanghai', 'QIN', 'Qingdao', 36.07, 120.38],
  hebei: ['Hebei China Fortune', 'HEB', 'Langfang', 39.52, 116.68], sagantosu: ['Sagan Tosu', 'SAG', 'Tosu', 33.37, 130.52], vissel: ['Vissel Kobe', 'VIS', 'Kobe', 34.66, 135.17],
  sydney: ['Sydney FC', 'SYD', 'Sydney', -33.89, 151.22], delhi: ['Delhi Dynamos', 'DEL', 'New Delhi', 28.61, 77.21], goa: ['FC Goa', 'GOA', 'Margao', 15.29, 73.96]
};

window.CASA_DEVINE_JOUEURS = [
  ['Samir Nasri', 'France', 'Milieu offensif', ['om', 'arsenal', 'mancity', 'seville', 'antalyaspor', 'westham', 'anderlecht'], '2004-2020'],
  ['Zinedine Zidane', 'France', 'Milieu', ['cannes', 'bordeaux', 'juve', 'real'], '1989-2006'],
  ['Thierry Henry', 'France', 'Attaquant', ['monaco', 'juve', 'arsenal', 'barca', 'nyrb'], '1994-2014'],
  ['Didier Drogba', 'Côte d’Ivoire', 'Attaquant', ['lemans', 'guingamp', 'om', 'chelsea', 'shanghai', 'galatasaray', 'chelsea', 'montreal', 'phoenix'], '1998-2018'],
  ['Franck Ribéry', 'France', 'Ailier', ['boulogne', 'ales', 'brest', 'metz', 'galatasaray', 'om', 'bayern', 'fiorentina', 'salernitana'], '2000-2022'],
  ['Patrick Vieira', 'France', 'Milieu', ['cannes', 'milan', 'arsenal', 'juve', 'inter', 'mancity'], '1993-2011'],
  ['Claude Makélélé', 'France', 'Milieu défensif', ['nantes', 'om', 'celta', 'real', 'chelsea', 'psg'], '1991-2011'],
  ['Robert Pirès', 'France', 'Ailier', ['reims', 'metz', 'om', 'arsenal', 'villarreal', 'astonvilla', 'goa'], '1991-2015'],
  ['Bixente Lizarazu', 'France', 'Défenseur', ['bordeaux', 'bilbao', 'bayern', 'om', 'bayern'], '1988-2006'],
  ['Lilian Thuram', 'France', 'Défenseur', ['monaco', 'parme', 'juve', 'barca'], '1991-2008'],
  ['Marcel Desailly', 'France', 'Défenseur', ['nantes', 'om', 'milan', 'chelsea', 'algharafa', 'qatarsc'], '1986-2006'],
  ['Laurent Blanc', 'France', 'Défenseur', ['montpellier', 'napoli', 'nimes', 'saintetienne', 'auxerre', 'barca', 'om', 'inter', 'manutd'], '1983-2003'],
  ['Youri Djorkaeff', 'France', 'Milieu offensif', ['grenoble', 'strasbourg', 'monaco', 'psg', 'inter', 'kaiserslautern', 'bolton', 'blackburn', 'metrostars'], '1984-2006'],
  ['Jean-Pierre Papin', 'France', 'Attaquant', ['valenciennes', 'bruges', 'om', 'milan', 'bayern', 'bordeaux', 'guingamp', 'saintpierroise', 'legecapferret'], '1984-2004'],
  ['Zlatan Ibrahimović', 'Suède', 'Attaquant', ['malmo', 'ajax', 'juve', 'inter', 'barca', 'milan', 'psg', 'manutd', 'lagalaxy', 'milan'], '1999-2023'],
  ['Ronaldo', 'Brésil', 'Attaquant', ['cruzeiro', 'psv', 'barca', 'inter', 'real', 'milan', 'corinthians'], '1993-2011'],
  ['Kaká', 'Brésil', 'Milieu offensif', ['saopaulo', 'milan', 'real', 'milan', 'orlando'], '2000-2017'],
  ['Juninho Pernambucano', 'Brésil', 'Milieu offensif', ['sportrecife', 'vasco', 'lyon', 'algharafa', 'vasco', 'nyrb', 'vasco'], '1993-2013'],
  ['Wesley Sneijder', 'Pays-Bas', 'Milieu offensif', ['ajax', 'real', 'inter', 'galatasaray', 'nice', 'algharafa'], '2002-2019'],
  ['Arjen Robben', 'Pays-Bas', 'Ailier', ['groningue', 'psv', 'chelsea', 'real', 'bayern', 'groningue'], '2000-2021'],
  ['Dennis Bergkamp', 'Pays-Bas', 'Attaquant', ['ajax', 'inter', 'arsenal'], '1986-2006'],
  ['Ruud van Nistelrooy', 'Pays-Bas', 'Attaquant', ['denbosch', 'heerenveen', 'psv', 'manutd', 'real', 'hambourg', 'malaga'], '1993-2012'],
  ['Clarence Seedorf', 'Pays-Bas', 'Milieu', ['ajax', 'sampdoria', 'real', 'inter', 'milan', 'botafogo'], '1992-2014'],
  ['Robin van Persie', 'Pays-Bas', 'Attaquant', ['feyenoord', 'arsenal', 'manutd', 'fenerbahce', 'feyenoord'], '2001-2019'],
  ['Andriy Shevchenko', 'Ukraine', 'Attaquant', ['dynamokiev', 'milan', 'chelsea', 'milan', 'dynamokiev'], '1993-2012'],
  ['Andrea Pirlo', 'Italie', 'Milieu', ['brescia', 'inter', 'reggina', 'inter', 'brescia', 'milan', 'juve', 'nycfc'], '1995-2017'],
  ['Gianluigi Buffon', 'Italie', 'Gardien', ['parme', 'juve', 'psg', 'juve', 'parme'], '1995-2023'],
  ['Fabio Cannavaro', 'Italie', 'Défenseur', ['napoli', 'parme', 'inter', 'juve', 'real', 'juve', 'alahli'], '1992-2011'],
  ['Alessandro Del Piero', 'Italie', 'Attaquant', ['padoue', 'juve', 'sydney', 'delhi'], '1991-2014'],
  ['Gabriel Batistuta', 'Argentine', 'Attaquant', ['newells', 'riverplate', 'boca', 'fiorentina', 'roma', 'inter', 'alarabi'], '1988-2005'],
  ['Carlos Tevez', 'Argentine', 'Attaquant', ['boca', 'corinthians', 'westham', 'manutd', 'mancity', 'juve', 'boca', 'shanghai', 'boca'], '2001-2021'],
  ['Javier Mascherano', 'Argentine', 'Milieu', ['riverplate', 'corinthians', 'westham', 'liverpool', 'barca', 'hebei', 'estudiantes'], '2003-2020'],
  ['Sergio Agüero', 'Argentine', 'Attaquant', ['independiente', 'atletico', 'mancity', 'barca'], '2003-2021'],
  ['Luís Figo', 'Portugal', 'Ailier', ['sporting', 'barca', 'real', 'inter'], '1989-2009'],
  ['Wayne Rooney', 'Angleterre', 'Attaquant', ['everton', 'manutd', 'everton', 'dcunited', 'derby'], '2002-2021'],
  ['Steven Gerrard', 'Angleterre', 'Milieu', ['liverpool', 'lagalaxy'], '1998-2016'],
  ['Frank Lampard', 'Angleterre', 'Milieu', ['westham', 'chelsea', 'mancity', 'nycfc'], '1995-2016'],
  ['Michael Owen', 'Angleterre', 'Attaquant', ['liverpool', 'real', 'newcastle', 'manutd', 'stoke'], '1996-2013'],
  ['Gareth Bale', 'Pays de Galles', 'Ailier', ['southampton', 'tottenham', 'real', 'tottenham', 'real', 'lafc'], '2006-2023'],
  ['Eden Hazard', 'Belgique', 'Ailier', ['lille', 'chelsea', 'real'], '2007-2023'],
  ['Mesut Özil', 'Allemagne', 'Milieu offensif', ['schalke', 'werder', 'real', 'arsenal', 'fenerbahce', 'basaksehir'], '2006-2023'],
  ['Michael Ballack', 'Allemagne', 'Milieu', ['chemnitz', 'kaiserslautern', 'leverkusen', 'bayern', 'chelsea', 'leverkusen'], '1995-2012'],
  ['Miroslav Klose', 'Allemagne', 'Attaquant', ['homburg', 'kaiserslautern', 'werder', 'bayern', 'lazio'], '1998-2016'],
  ['Bastian Schweinsteiger', 'Allemagne', 'Milieu', ['bayern', 'manutd', 'chicago'], '2002-2019'],
  ['Philipp Lahm', 'Allemagne', 'Défenseur', ['bayern', 'stuttgart', 'bayern'], '2002-2017'],
  ['Petr Čech', 'République tchèque', 'Gardien', ['blsany', 'sparta', 'rennes', 'chelsea', 'arsenal'], '1999-2019'],
  ['Iker Casillas', 'Espagne', 'Gardien', ['real', 'porto'], '1999-2020'],
  ['Gerard Piqué', 'Espagne', 'Défenseur', ['manutd', 'saragosse', 'manutd', 'barca'], '2004-2022'],
  ['Cesc Fàbregas', 'Espagne', 'Milieu', ['arsenal', 'barca', 'chelsea', 'monaco', 'como'], '2003-2023'],
  ['Xabi Alonso', 'Espagne', 'Milieu', ['realsociedad', 'eibar', 'realsociedad', 'liverpool', 'real', 'bayern'], '1999-2017'],
  ['Fernando Torres', 'Espagne', 'Attaquant', ['atletico', 'liverpool', 'chelsea', 'milan', 'atletico', 'sagantosu'], '2001-2019'],
  ['David Villa', 'Espagne', 'Attaquant', ['gijon', 'saragosse', 'valence', 'barca', 'atletico', 'nycfc', 'vissel'], '2000-2019'],
  ['Andrés Iniesta', 'Espagne', 'Milieu', ['barca', 'vissel', 'emirates'], '2002-2024'],
  ['Raúl', 'Espagne', 'Attaquant', ['real', 'schalke', 'alsadd', 'nycosmos'], '1994-2015'],
  ['Yaya Touré', 'Côte d’Ivoire', 'Milieu', ['beveren', 'metalurh', 'olympiakos', 'monaco', 'barca', 'mancity', 'olympiakos', 'qingdao'], '2001-2019']
];
