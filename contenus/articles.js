/*
 * Casa Besports — articles publiés en plus de ceux d'origine.
 * Le plus récent en premier. Ce fichier est mis à jour par l'automatisation « Rédaction quotidienne »
 * (voir docs/AUTOMATISATIONS.md) et peut aussi être modifié à la main.
 *
 * Modèle d'un article :
 * {
 *   id: 'mon-article-2026-11-12',          // unique, sans espaces ni accents
 *   sport: 'Football',                      // discipline
 *   tag: 'Régional 2',                      // rubrique / compétition
 *   date: '12 nov.',                        // date affichée
 *   read: '3 min',                          // temps de lecture
 *   premium: false,                         // true = réservé aux abonnés BE+
 *   img: 'assets/articles/mon-image.jpg',   // image principale
 *   alt: 'Description de l’image',
 *   title: 'Titre',
 *   dek: 'Chapeau (1 à 2 phrases)',
 *   clubs: ['fceh'],                        // identifiants de clubs liés (voir js/app.js, liste des clubs)
 *   points: ['À retenir 1', 'À retenir 2'], // 2 à 3 points clés
 *   author: 'Kader Allou',
 *   body: 'Texte complet.\n\n## Intertitre\n\nParagraphe…\n\n> Citation',
 *   // Facultatif, version anglaise (bouton EN du site) :
 *   titleEn: 'Title', dekEn: 'Standfirst', bodyEn: 'Full text…', tagEn: 'Regional 2'
 * }
 */
window.CASA_ARTICLES = [
{
  "id": "magazine-2026-12-20",
  "sport": "Multisport",
  "tag": "Le magazine",
  "tagEn": "The magazine",
  "date": "20 déc.",
  "creeLe": "2026-12-20",
  "read": "1 min",
  "premium": false,
  "brouillon": true,
  "format": "article",
  "img": "assets/articles/esph-verson-2026/57.jpg",
  "alt": "Les joueurs de l’ES Pointe Hague après leur victoire 3-1 face à l’AS Verson en Coupe de Normandie.",
  "title": "Le magazine de la semaine : Pointe Hague passe en Coupe de Normandie",
  "titleEn": "The weekly magazine: Pointe Hague go through in the Coupe de Normandie",
  "dek": "Une semaine, une histoire. Dimanche 20 décembre, l’ES Pointe Hague a renversé l’AS Verson (1-3) au 4e tour de la Coupe de Normandie. Retour sur le match de la semaine.",
  "dekEn": "One week, one story. On Sunday 20 December, ES Pointe Hague came from behind to beat AS Verson (1-3) in the fourth round of the Coupe de Normandie.",
  "clubs": [
    "esph"
  ],
  "points": [
    "Menés 1-0, les Haguais ont renversé Verson grâce à un doublé de Thierno Diallo et un but de Calvyn Collet."
  ],
  "author": "La rédaction",
  "credit": "Casa Besports",
  "body": "Cette semaine, le sport du Cotentin a pris la route du Calvados. Voici ce qu’il fallait retenir.\n\n## Coupe de Normandie : Pointe Hague renverse Verson\n\n![Les joueurs de l’ES Pointe Hague après leur victoire à Verson](assets/articles/esph-verson-2026/57.jpg)\n\nMenée sur le terrain de l’AS Verson (R3), l’ES Pointe Hague (R2) a renversé la rencontre grâce à deux buts coup sur coup de Thierno Diallo avant la pause. Calvyn Collet a scellé la qualification des Haguais (1-3), dimanche 20 décembre.\n\nÀ lire : Thierno Diallo renverse Verson et envoie Pointe Hague au tour suivant.\n\nRendez-vous dimanche prochain pour un nouveau magazine.",
  "bodyEn": "This week, Cotentin sport headed to Calvados. Here is what you need to know.\n\n## Coupe de Normandie: Pointe Hague turn it around at Verson\n\n![ES Pointe Hague players after their win at Verson](assets/articles/esph-verson-2026/57.jpg)\n\nTrailing at AS Verson (R3), ES Pointe Hague (R2) turned the match around with two quick goals from Thierno Diallo before the break. Calvyn Collet sealed the Hague side’s place in the next round (1-3) on Sunday 20 December.\n\nRead: Thierno Diallo renverse Verson et envoie Pointe Hague au tour suivant.\n\nSee you next Sunday for a new magazine.",
  "ia": {
    "le": "2026-12-20",
    "sources": [],
    "aVerifier": [
      "Une seule publication cette semaine : le magazine reprend uniquement le match Verson - Pointe Hague. À garder, compléter ou supprimer."
    ],
    "titreCourt": "Le magazine de la semaine"
  },
  "notif": {
    "envoyer": true,
    "public": "tous",
    "titre": "Le magazine de la semaine",
    "texte": "Pointe Hague renverse Verson en Coupe de Normandie : le récap de la semaine."
  }
},
{
  "id": "pointe-hague-verson-coupe-normandie-2026",
  "sport": "Football",
  "tag": "Coupe de Normandie · 4e tour",
  "date": "20 déc.",
  "publierLe": "2026-12-20",
  "creeLe": "2026-12-20",
  "read": "3 min",
  "premium": false,
  "brouillon": false,
  "format": "compte-rendu",
  "img": "assets/articles/esph-verson-2026/57.jpg",
  "alt": "L’ES Pointe Hague après sa victoire 3-1 face à l’AS Verson en Coupe de Normandie.",
  "title": "Thierno Diallo renverse Verson et envoie Pointe Hague au tour suivant",
  "dek": "Menée sur le terrain de l’AS Verson (R3), l’ES Pointe Hague (R2) a renversé la rencontre grâce à deux buts coup sur coup de Thierno Diallo avant la pause. Calvyn Collet a scellé la qualification des Haguais (1-3), dimanche 20 décembre.",
  "clubs": [
    "esph"
  ],
  "points": [
    "Verson a ouvert le score, mais les Haguais menaient 2-1 à la pause.",
    "Pointe Hague rejoint notamment l’US Côte des Isles au prochain tour. Les deux clubs se retrouveront en championnat le 30 janvier."
  ],
  "author": "La rédaction",
  "credit": "",
  "body": "À la mi-temps, c’est Verson qui devait trouver le moyen de revenir au score. Un peu plus tôt, le problème se posait aux Haguais. Entre les deux, Thierno Diallo avait frappé deux fois.\n\n## Verson marque, Pointe Hague garde la main\n\nL’ouverture du score des Calvadosiens (1-0) avait de quoi alerter les hommes d’Antonio Tavares. Cet automne, Verson avait déjà fait tomber deux équipes de Régional 1 en Coupe de France. Et voilà que les joueurs de Régional 3 prenaient l’avantage sur une équipe de Pointe Hague qui maîtrisait pourtant la rencontre.\n\nLes Haguais ont continué à mener le jeu. Leur attaquant Thierno Diallo les a d’abord ramenés à hauteur (1-1). À peine les Versonnais avaient-ils concédé l’égalisation que Diallo a de nouveau trouvé la faille. Pour la première fois de l’après-midi, Pointe Hague menait (1-2).\n\n## Collet met les Haguais à l’abri\n\nÀ la reprise, un but suffisait encore à Verson pour tout relancer. Mais la défense haguaise n’a plus cédé. C’est Calvyn Collet qui a creusé l’écart en inscrivant le troisième but manchois (1-3).\n\nAntonio Tavares devait composer sans plusieurs titulaires habituels, en défense comme en attaque. Difficile de s’en apercevoir au vu de la maîtrise affichée par son équipe, y compris lorsqu’elle était menée.\n\n## La parenthèse enchantée de Verson en Coupe de France\n\nVerson attendait depuis vingt-six ans de rejouer un septième tour de Coupe de France. Cet automne, les Calvadosiens y sont parvenus en enchaînant six victoires. Ils ont notamment écarté Argentan (3-2), puis deux pensionnaires de R1, Bayeux (1-0) et La Ferté-Bagnoles (4-0).\n\nLe 15 novembre, c’est à Mondeville que leur aventure s’est achevée face au RC Calais (1-5). Cinq semaines plus tard, Verson quitte aussi la Coupe de Normandie. Il lui reste un championnat de R3 dans lequel il vient de gagner deux fois à l’extérieur, chez le FC Terre et Mer (0-2) puis à Bréhal (0-1).\n\n## Bérigny-Cerisy passe, Terre et Mer aussi\n\nLe FC Terre et Mer a justement décroché sa qualification ce dimanche sur le terrain de l’ES Portaise (2-3). Dans la Manche, l’AS Bérigny-Cerisy a battu le FC Thaon-Bretteville (2-1), prochain adversaire de Verson en championnat. Dans l’Orne, l’US d’Andaine a dominé le FC Flérien sur le même score.\n\nPointe Hague rejoint aussi deux autres qualifiés du Cotentin. Le week-end précédent, l’AS Pointe Cotentin avait eu besoin des tirs au but pour écarter l’US Mêloise (2-2, 5-4 aux tirs au but). L’US Côte des Isles s’était imposée sur le terrain du CA Pontois (1-4).\n\n## La suite en championnat\n\nAvant de retrouver l’US Côte des Isles à domicile le samedi 30 janvier à 18 h 30, les Haguais se déplaceront chez le FC des Étangs le dimanche 24 janvier à 14 h 30, en Régional 2.\n\nVerson jouera deux samedis de suite à domicile en Régional 3. Les Calvadosiens recevront le FC Thaon-Bretteville le 16 janvier, puis l’ES Carpiquet le 23 janvier. Les deux coups d’envoi sont prévus à 18 h 30.\n\n## La fiche du match\n\n- Coupe de Normandie seniors · 4e tour · Dimanche 20 décembre 2026\n- AS Verson 1 – 3 ES Pointe Hague (mi-temps 1-2)\n- Buteurs haguais · Thierno Diallo (2), Calvyn Collet\n\n## En images\n\n![Antonio Tavares, entraîneur de l’ES Pointe Hague.](assets/articles/esph-verson-2026/47.jpg)\n\n![Stéphane Soullard, membre du staff, aux côtés d’Antonio Tavares.](assets/articles/esph-verson-2026/46.jpg)\n\n![Malo, au premier plan.](assets/articles/esph-verson-2026/50.jpg)\n\n![Aurélien Le Brun, gardien de l’ES Pointe Hague.](assets/articles/esph-verson-2026/43.jpg)\n\n![Mohamed Camara, ES Pointe Hague.](assets/articles/esph-verson-2026/41.jpg)"
},
{
  "id": "la-rentree-est-bien-lancee-a-l-athletisme-261005-d0eccc2f",
  "sport": "Athlétisme",
  "tag": "Athlétisme",
  "date": "7 oct.",
  "publierLe": "2026-10-07",
  "creeLe": "2026-10-05",
  "read": "2 min",
  "premium": false,
  "img": "assets/articles/athle-rentree-une.jpg",
  "alt": "Opérations nationales de rentrée de la FFA, du 6 septembre au 5 octobre 2025 : Kinder Joy of Moving Athletics Day, Run2K Challenge, Journée nationale de la marche nordique",
  "credit": "",
  "title": "L'athlétisme a fait sa rentrée",
  "dek": "La rentrée de l'athlétisme dans le Cotentin.",
  "clubs": [],
  "points": [],
  "author": "La rédaction",
  "body": "La rentrée est bien lancée depuis un mois dans le monde de l'athlétisme. Pour accompagner l'engouement de la rentrée scolaire, la Fédération Française d'Athlétisme lance depuis plusieurs années 3 opérations principales entre septembre et octobre pour petits et grands ;\n\n- Le Kinder Joy of Moving Athlétics Day\n- La journée nationale de la marche nordique\n- Le Run2K Challenge\n\n## Le Kinder Joy of Moving Athletics Day\n\nCommençons par les plus petits. Grâce à cette journée du Kinder Joy instaurée par le groupe Ferrero, c'est plus de 3,5 millions d'enfants autour du monde qui découvrent le sport. Le but étant d'éveiller les plus jeunes à travers des événements sportifs pluridisciplinaires. Du saut à la course, en passant par le lancer, les enfants expérimentent les différentes disciplines tout en apprenant à se sociabiliser sous couvert des valeurs du sport. Chaque année, l'athlétisme est présenté de manière ludique et amusante pour rendre l'activité physique attractive dès le plus jeune âge.\n\n![Kinder Day au stade de Querqueville](assets/articles/athle-rentree-kinder.jpg)\n\n## La journée nationale de la marche nordique\n\nConsidérée comme une des disciplines les plus complètes en combinant l'endurance et le développement musculaire, la marche nordique consiste en une marche accélérée avec des bâtons. Initiée par la FFA en 2015, cette opération annuelle vise à promouvoir le sport en extérieur. Encadrée par des entraîneurs formés proposant plusieurs ateliers divers comme des sorties en plein air et ateliers collectifs, cette expérience permet aux futurs adeptes d'apprendre les bons gestes.\n\n![Journée nationale de la marche nordique](assets/articles/athle-rentree-marche-nordique.jpg)\n\n## Le Run2k Challenge\n\nUne course de 2km sur piste tant pour les sportifs amateurs que les compétiteurs, pour les grands comme les petits, une course rapide ou en footing, seul ou à plusieurs, pour chercher le meilleur chrono ou simplement pour s'amuser. Chaque club partenaire propose ce défi à relever.\n\n![Run2k Challenge au stade Postaire de Cherbourg](assets/articles/athle-rentree-run2k.jpg)\n\n## Objectifs de la FFA\n\nCes 3 rendez-vous annuels permettent la découverte des différentes disciplines de ce sport qu'est l'athlétisme. Ces opérations locales et gratuites ouvertes à tous visent à mettre en avant le bien-être favorisé par le sport. Aujourd'hui, c'est plus de 900 clubs partenaires en France qui accueillent chaque année des nouveaux participants et comptent de plus en plus d'adeptes.\n\n## Opérations de rentrée à Cherbourg-en-Cotentin\n\nParmi les clubs partenaires de ces opérations de rentrée, la FFA peut compter sur ceux du Cotentin pour animer la piste et donner le goût du sport à ceux qui souhaitent se lancer. Comptant ceux de Tourlaville, Cherbourg et Querqueville depuis plusieurs années, pourquoi ne pas vous y voir sur un stade à la prochaine rentrée ?"
}
];
